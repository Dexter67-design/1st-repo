const fs = require('fs');
const path = require('path');
const pool = require('../config/db');

const deleteUploadedFile = (photoPath) => {
  if (!photoPath) return;
  const fullPath = path.join(__dirname, '..', photoPath);
  if (fs.existsSync(fullPath)) {
    fs.unlink(fullPath, () => {});
  }
};

const generateReferenceNo = async (connection) => {
  const year = new Date().getFullYear();
  const prefix = `CPR-${year}-`;
  const [rows] = await connection.execute(
    'SELECT reference_no FROM reports WHERE reference_no LIKE ? ORDER BY id DESC LIMIT 1 FOR UPDATE',
    [`${prefix}%`]
  );

  let nextNumber = 1;
  if (rows.length > 0) {
    const parts = rows[0].reference_no.split('-');
    const lastSeq = parseInt(parts[2], 10);
    if (!Number.isNaN(lastSeq)) {
      nextNumber = lastSeq + 1;
    }
  }

  return `${prefix}${String(nextNumber).padStart(4, '0')}`;
};

const getReports = async (req, res, next) => {
  try {
    const {
      search,
      status,
      room_id,
      issue_type_id,
      priority,
      date_from,
      date_to,
      sort_by = 'created_at',
      sort_order = 'DESC',
      page = 1,
      limit = 10
    } = req.query;

    const conditions = [];
    const params = [];

    // Role isolation: students and teachers only see their own reports
    if (req.user.role === 'student' || req.user.role === 'teacher') {
      conditions.push('r.reporter_id = ?');
      params.push(req.user.id);
    }

    if (search) {
      conditions.push('(r.reference_no LIKE ? OR r.title LIKE ? OR r.description LIKE ? OR rm.room_code LIKE ?)');
      const term = `%${search.trim()}%`;
      params.push(term, term, term, term);
    }

    if (status) {
      conditions.push('r.status = ?');
      params.push(status);
    }

    if (room_id) {
      conditions.push('r.room_id = ?');
      params.push(Number(room_id));
    }

    if (issue_type_id) {
      conditions.push('r.issue_type_id = ?');
      params.push(Number(issue_type_id));
    }

    if (priority) {
      conditions.push('r.priority = ?');
      params.push(priority);
    }

    if (date_from) {
      conditions.push('DATE(r.created_at) >= ?');
      params.push(date_from);
    }

    if (date_to) {
      conditions.push('DATE(r.created_at) <= ?');
      params.push(date_to);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const allowedSortColumns = {
      created_at: 'r.created_at',
      updated_at: 'r.updated_at',
      priority: "FIELD(r.priority, 'Low', 'Medium', 'High')",
      status: "FIELD(r.status, 'Reported', 'Ongoing', 'Resolved')",
      reference_no: 'r.reference_no'
    };
    const sortColumn = allowedSortColumns[sort_by] || 'r.created_at';
    const orderDirection = sort_order.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 10));
    const offset = (pageNum - 1) * limitNum;

    const countSql = `
      SELECT COUNT(*) AS total
      FROM reports r
      INNER JOIN rooms rm ON r.room_id = rm.id
      ${whereClause}
    `;
    const [countRows] = await pool.execute(countSql, params);
    const total = countRows[0].total;

    const dataSql = `
      SELECT
        r.id,
        r.reference_no,
        r.title,
        r.description,
        r.photo_path,
        r.priority,
        r.status,
        r.created_at,
        r.updated_at,
        r.resolved_at,
        r.reporter_id,
        u.full_name AS reporter_name,
        u.role AS reporter_role,
        r.room_id,
        rm.room_code,
        rm.building,
        rm.floor,
        r.issue_type_id,
        it.name AS issue_type_name,
        r.assigned_to,
        st.full_name AS assigned_to_name
      FROM reports r
      INNER JOIN users u ON r.reporter_id = u.id
      INNER JOIN rooms rm ON r.room_id = rm.id
      INNER JOIN issue_types it ON r.issue_type_id = it.id
      LEFT JOIN users st ON r.assigned_to = st.id
      ${whereClause}
      ORDER BY ${sortColumn} ${orderDirection}
      LIMIT ? OFFSET ?
    `;

    const [rows] = await pool.query(dataSql, [...params, limitNum, offset]);

    res.status(200).json({
      success: true,
      data: rows,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum)
      }
    });
  } catch (err) {
    next(err);
  }
};

const createReport = async (req, res, next) => {
  const connection = await pool.getConnection();
  try {
    const { room_id, issue_type_id, title, description, priority = 'Medium' } = req.body;
    const photoPath = req.file ? `uploads/${req.file.filename}` : null;

    await connection.beginTransaction();

    const referenceNo = await generateReferenceNo(connection);

    const [insertResult] = await connection.execute(
      `INSERT INTO reports
       (reference_no, reporter_id, room_id, issue_type_id, title, description, photo_path, priority, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Reported')`,
      [
        referenceNo,
        req.user.id,
        Number(room_id),
        Number(issue_type_id),
        title.trim(),
        description.trim(),
        photoPath,
        priority
      ]
    );

    const reportId = insertResult.insertId;

    await connection.execute(
      `INSERT INTO report_updates (report_id, updated_by, old_status, new_status, remarks)
       VALUES (?, ?, NULL, 'Reported', ?)`,
      [reportId, req.user.id, 'Initial problem report submitted.']
    );

    await connection.commit();

    const [rows] = await pool.execute(
      `SELECT r.*, rm.room_code, it.name AS issue_type_name, u.full_name AS reporter_name
       FROM reports r
       INNER JOIN rooms rm ON r.room_id = rm.id
       INNER JOIN issue_types it ON r.issue_type_id = it.id
       INNER JOIN users u ON r.reporter_id = u.id
       WHERE r.id = ?`,
      [reportId]
    );

    res.status(201).json({
      success: true,
      message: 'Report submitted successfully',
      data: rows[0]
    });
  } catch (err) {
    await connection.rollback();
    if (req.file) {
      deleteUploadedFile(`uploads/${req.file.filename}`);
    }
    next(err);
  } finally {
    connection.release();
  }
};

const getReportById = async (req, res, next) => {
  try {
    const reportId = Number(req.params.id);

    const [rows] = await pool.execute(
      `SELECT
        r.*,
        u.full_name AS reporter_name,
        u.email AS reporter_email,
        u.role AS reporter_role,
        rm.room_code,
        rm.building,
        rm.floor,
        it.name AS issue_type_name,
        st.full_name AS assigned_to_name,
        st.email AS assigned_to_email
      FROM reports r
      INNER JOIN users u ON r.reporter_id = u.id
      INNER JOIN rooms rm ON r.room_id = rm.id
      INNER JOIN issue_types it ON r.issue_type_id = it.id
      LEFT JOIN users st ON r.assigned_to = st.id
      WHERE r.id = ?`,
      [reportId]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Report not found'
      });
    }

    const report = rows[0];

    if (
      (req.user.role === 'student' || req.user.role === 'teacher') &&
      report.reporter_id !== req.user.id
    ) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You can only view your own reports'
      });
    }

    res.status(200).json({
      success: true,
      data: report
    });
  } catch (err) {
    next(err);
  }
};

const updateReport = async (req, res, next) => {
  try {
    const reportId = Number(req.params.id);

    const [existingRows] = await pool.execute('SELECT * FROM reports WHERE id = ?', [reportId]);
    if (existingRows.length === 0) {
      if (req.file) deleteUploadedFile(`uploads/${req.file.filename}`);
      return res.status(404).json({
        success: false,
        message: 'Report not found'
      });
    }

    const report = existingRows[0];

    if (req.user.role !== 'admin') {
      if (report.reporter_id !== req.user.id) {
        if (req.file) deleteUploadedFile(`uploads/${req.file.filename}`);
        return res.status(403).json({
          success: false,
          message: 'Forbidden: You can only edit your own reports'
        });
      }
      if (report.status !== 'Reported') {
        if (req.file) deleteUploadedFile(`uploads/${req.file.filename}`);
        return res.status(400).json({
          success: false,
          message: `Cannot edit report once status is '${report.status}'`
        });
      }
    }

    const room_id = req.body.room_id ? Number(req.body.room_id) : report.room_id;
    const issue_type_id = req.body.issue_type_id ? Number(req.body.issue_type_id) : report.issue_type_id;
    const title = req.body.title ? req.body.title.trim() : report.title;
    const description = req.body.description ? req.body.description.trim() : report.description;
    const priority = req.body.priority || report.priority;
    const photoPath = req.file ? `uploads/${req.file.filename}` : report.photo_path;

    await pool.execute(
      `UPDATE reports
       SET room_id = ?, issue_type_id = ?, title = ?, description = ?, priority = ?, photo_path = ?
       WHERE id = ?`,
      [room_id, issue_type_id, title, description, priority, photoPath, reportId]
    );

    if (req.file && report.photo_path) {
      deleteUploadedFile(report.photo_path);
    }

    const [updatedRows] = await pool.execute('SELECT * FROM reports WHERE id = ?', [reportId]);

    res.status(200).json({
      success: true,
      message: 'Report updated successfully',
      data: updatedRows[0]
    });
  } catch (err) {
    if (req.file) deleteUploadedFile(`uploads/${req.file.filename}`);
    next(err);
  }
};

const deleteReport = async (req, res, next) => {
  try {
    const reportId = Number(req.params.id);

    const [existingRows] = await pool.execute('SELECT * FROM reports WHERE id = ?', [reportId]);
    if (existingRows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Report not found'
      });
    }

    const report = existingRows[0];

    if (req.user.role !== 'admin') {
      if (report.reporter_id !== req.user.id) {
        return res.status(403).json({
          success: false,
          message: 'Forbidden: You can only delete your own reports'
        });
      }
      if (report.status !== 'Reported') {
        return res.status(400).json({
          success: false,
          message: `Cannot delete report once status is '${report.status}'`
        });
      }
    }

    await pool.execute('DELETE FROM reports WHERE id = ?', [reportId]);
    deleteUploadedFile(report.photo_path);

    res.status(200).json({
      success: true,
      message: 'Report deleted successfully'
    });
  } catch (err) {
    next(err);
  }
};

const updateReportStatus = async (req, res, next) => {
  const connection = await pool.getConnection();
  try {
    const reportId = Number(req.params.id);
    const { status: newStatus, remarks = '' } = req.body;

    await connection.beginTransaction();

    const [rows] = await connection.execute('SELECT * FROM reports WHERE id = ? FOR UPDATE', [reportId]);
    if (rows.length === 0) {
      await connection.rollback();
      return res.status(404).json({
        success: false,
        message: 'Report not found'
      });
    }

    const report = rows[0];
    const oldStatus = report.status;

    if (oldStatus === newStatus && !remarks.trim()) {
      await connection.rollback();
      return res.status(400).json({
        success: false,
        message: `Report is already marked as '${newStatus}'`
      });
    }

    const resolvedAtSql =
      newStatus === 'Resolved' ? 'CURRENT_TIMESTAMP' : oldStatus === 'Resolved' ? 'NULL' : 'resolved_at';

    await connection.execute(
      `UPDATE reports SET status = ?, resolved_at = ${resolvedAtSql} WHERE id = ?`,
      [newStatus, reportId]
    );

    await connection.execute(
      `INSERT INTO report_updates (report_id, updated_by, old_status, new_status, remarks)
       VALUES (?, ?, ?, ?, ?)`,
      [reportId, req.user.id, oldStatus, newStatus, remarks.trim() || null]
    );

    if (report.reporter_id !== req.user.id) {
      const notifMsg = `Your report ${report.reference_no} (${report.title}) status changed from ${oldStatus} to ${newStatus}.`;
      await connection.execute(
        'INSERT INTO notifications (user_id, report_id, message) VALUES (?, ?, ?)',
        [report.reporter_id, reportId, notifMsg]
      );
    }

    await connection.commit();

    const [updatedRows] = await pool.execute('SELECT * FROM reports WHERE id = ?', [reportId]);

    res.status(200).json({
      success: true,
      message: 'Report status updated successfully',
      data: updatedRows[0]
    });
  } catch (err) {
    await connection.rollback();
    next(err);
  } finally {
    connection.release();
  }
};

const assignReport = async (req, res, next) => {
  const connection = await pool.getConnection();
  try {
    const reportId = Number(req.params.id);
    const { assigned_to, remarks = '' } = req.body;

    await connection.beginTransaction();

    const [reportRows] = await connection.execute('SELECT * FROM reports WHERE id = ? FOR UPDATE', [reportId]);
    if (reportRows.length === 0) {
      await connection.rollback();
      return res.status(404).json({
        success: false,
        message: 'Report not found'
      });
    }

    const report = reportRows[0];

    const [assigneeRows] = await connection.execute(
      'SELECT id, full_name, role FROM users WHERE id = ?',
      [Number(assigned_to)]
    );
    if (assigneeRows.length === 0 || !['staff', 'admin'].includes(assigneeRows[0].role)) {
      await connection.rollback();
      return res.status(400).json({
        success: false,
        message: 'Assignee must be a valid staff or admin user'
      });
    }

    const assignee = assigneeRows[0];
    const nextStatus = report.status === 'Reported' ? 'Ongoing' : report.status;

    await connection.execute(
      'UPDATE reports SET assigned_to = ?, status = ? WHERE id = ?',
      [assignee.id, nextStatus, reportId]
    );

    const logRemark =
      remarks.trim() || `Assigned to ${assignee.full_name}.`;

    await connection.execute(
      `INSERT INTO report_updates (report_id, updated_by, old_status, new_status, remarks)
       VALUES (?, ?, ?, ?, ?)`,
      [reportId, req.user.id, report.status, nextStatus, logRemark]
    );

    // Notify assigned staff
    if (assignee.id !== req.user.id) {
      await connection.execute(
        'INSERT INTO notifications (user_id, report_id, message) VALUES (?, ?, ?)',
        [
          assignee.id,
          reportId,
          `You have been assigned to report ${report.reference_no} (${report.title}).`
        ]
      );
    }

    // Notify reporter if status transitioned to Ongoing
    if (report.reporter_id !== req.user.id && report.status !== nextStatus) {
      await connection.execute(
        'INSERT INTO notifications (user_id, report_id, message) VALUES (?, ?, ?)',
        [
          report.reporter_id,
          reportId,
          `Your report ${report.reference_no} has been assigned to ${assignee.full_name} and is now ${nextStatus}.`
        ]
      );
    }

    await connection.commit();

    const [updatedRows] = await pool.execute('SELECT * FROM reports WHERE id = ?', [reportId]);

    res.status(200).json({
      success: true,
      message: `Report assigned to ${assignee.full_name}`,
      data: updatedRows[0]
    });
  } catch (err) {
    await connection.rollback();
    next(err);
  } finally {
    connection.release();
  }
};

const getReportHistory = async (req, res, next) => {
  try {
    const reportId = Number(req.params.id);

    const [reportRows] = await pool.execute(
      'SELECT id, reporter_id FROM reports WHERE id = ?',
      [reportId]
    );
    if (reportRows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Report not found'
      });
    }

    if (
      (req.user.role === 'student' || req.user.role === 'teacher') &&
      reportRows[0].reporter_id !== req.user.id
    ) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You can only view history for your own reports'
      });
    }

    const [history] = await pool.execute(
      `SELECT
        ru.id,
        ru.report_id,
        ru.old_status,
        ru.new_status,
        ru.remarks,
        ru.created_at,
        u.id AS updated_by_id,
        u.full_name AS updated_by_name,
        u.role AS updated_by_role
      FROM report_updates ru
      INNER JOIN users u ON ru.updated_by = u.id
      WHERE ru.report_id = ?
      ORDER BY ru.created_at ASC, ru.id ASC`,
      [reportId]
    );

    res.status(200).json({
      success: true,
      data: history
    });
  } catch (err) {
    next(err);
  }
};

const exportReportsCsv = async (req, res, next) => {
  try {
    const { search, status, priority, room_id, issue_type_id, date_from, date_to, sort_by = 'created_at', sort_order = 'DESC' } = req.query;
    const conditions = [];
    const params = [];
    if (req.user.role === 'student' || req.user.role === 'teacher') {
      conditions.push('r.reporter_id = ?');
      params.push(req.user.id);
    }
    if (search) {
      conditions.push('(r.reference_no LIKE ? OR r.title LIKE ? OR r.description LIKE ? OR rm.room_code LIKE ?)');
      const term = '%' + search.trim() + '%';
      params.push(term, term, term, term);
    }
    if (status) { conditions.push('r.status = ?'); params.push(status); }
    if (priority) { conditions.push('r.priority = ?'); params.push(priority); }
    if (room_id) { conditions.push('r.room_id = ?'); params.push(Number(room_id)); }
    if (issue_type_id) { conditions.push('r.issue_type_id = ?'); params.push(Number(issue_type_id)); }
    if (date_from) { conditions.push('DATE(r.created_at) >= ?'); params.push(date_from); }
    if (date_to) { conditions.push('DATE(r.created_at) <= ?'); params.push(date_to); }

    const allowedSortColumns = {
      created_at: 'r.created_at',
      updated_at: 'r.updated_at',
      priority: "FIELD(r.priority, 'Low', 'Medium', 'High')",
      status: "FIELD(r.status, 'Reported', 'Ongoing', 'Resolved')",
      reference_no: 'r.reference_no'
    };
    const sortColumn = allowedSortColumns[sort_by] || allowedSortColumns.created_at;
    const orderDirection = String(sort_order).toUpperCase() === 'ASC' ? 'ASC' : 'DESC';
    const whereClause = conditions.length ? 'WHERE ' + conditions.join(' AND ') : '';
    const [rows] = await pool.execute(
      `SELECT
        r.reference_no, r.title, rm.room_code, rm.building, it.name AS issue_type,
        r.priority, r.status, u.full_name AS reporter,
        COALESCE(st.full_name, 'Unassigned') AS assigned_to, r.created_at, r.resolved_at
      FROM reports r
      INNER JOIN rooms rm ON r.room_id = rm.id
      INNER JOIN issue_types it ON r.issue_type_id = it.id
      INNER JOIN users u ON r.reporter_id = u.id
      LEFT JOIN users st ON r.assigned_to = st.id
      ${whereClause}
      ORDER BY ${sortColumn} ${orderDirection}`,
      params
    );

    const headers = ['Reference No','Title','Room Code','Building','Issue Type','Priority','Status','Reporter','Assigned To','Created At','Resolved At'];
    const escapeCsv = (value) => {
      if (value === null || value === undefined) return '""';
      const stringValue = value instanceof Date ? value.toISOString() : String(value);
      return '"' + stringValue.replace(/"/g, '""') + '"';
    };
    const lines = [headers.join(','), ...rows.map((row) => [row.reference_no,row.title,row.room_code,row.building,row.issue_type,row.priority,row.status,row.reporter,row.assigned_to,row.created_at,row.resolved_at].map(escapeCsv).join(','))];
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="classroom-reports.csv"');
    res.status(200).send(lines.join('\n'));
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getReports,
  createReport,
  getReportById,
  updateReport,
  deleteReport,
  updateReportStatus,
  assignReport,
  getReportHistory,
  exportReportsCsv
};
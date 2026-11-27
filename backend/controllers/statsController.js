const pool = require('../config/db');

const getSummaryStats = async (req, res, next) => {
  try {
    const isPersonal = req.user.role === 'student' || req.user.role === 'teacher';
    const whereClause = isPersonal ? 'WHERE reporter_id = ?' : '';
    const params = isPersonal ? [req.user.id] : [];

    const [rows] = await pool.execute(
      `SELECT
        COUNT(*) AS total_reports,
        SUM(CASE WHEN status = 'Reported' THEN 1 ELSE 0 END) AS reported_count,
        SUM(CASE WHEN status = 'Ongoing' THEN 1 ELSE 0 END) AS ongoing_count,
        SUM(CASE WHEN status = 'Resolved' THEN 1 ELSE 0 END) AS resolved_count,
        SUM(CASE WHEN priority = 'High' AND status != 'Resolved' THEN 1 ELSE 0 END) AS open_high_priority,
        ROUND(AVG(TIMESTAMPDIFF(HOUR, created_at, resolved_at)), 2) AS avg_resolution_hours
      FROM reports
      ${whereClause}`,
      params
    );

    res.status(200).json({
      success: true,
      data: rows[0]
    });
  } catch (err) {
    next(err);
  }
};

const getStatsByRoom = async (req, res, next) => {
  try {
    const isPersonal = req.user.role === 'student' || req.user.role === 'teacher';
    const joinCondition = isPersonal
      ? 'LEFT JOIN reports r ON rm.id = r.room_id AND r.reporter_id = ?'
      : 'LEFT JOIN reports r ON rm.id = r.room_id';
    const params = isPersonal ? [req.user.id] : [];

    const [rows] = await pool.execute(
      `SELECT
        rm.id AS room_id,
        rm.room_code,
        rm.building,
        rm.floor,
        COUNT(r.id) AS total_reports,
        SUM(CASE WHEN r.status = 'Reported' THEN 1 ELSE 0 END) AS reported,
        SUM(CASE WHEN r.status = 'Ongoing' THEN 1 ELSE 0 END) AS ongoing,
        SUM(CASE WHEN r.status = 'Resolved' THEN 1 ELSE 0 END) AS resolved
      FROM rooms rm
      ${joinCondition}
      GROUP BY rm.id, rm.room_code, rm.building, rm.floor
      ORDER BY total_reports DESC, rm.room_code ASC`,
      params
    );

    res.status(200).json({
      success: true,
      data: rows
    });
  } catch (err) {
    next(err);
  }
};

const getStatsByIssue = async (req, res, next) => {
  try {
    const isPersonal = req.user.role === 'student' || req.user.role === 'teacher';
    const joinCondition = isPersonal
      ? 'LEFT JOIN reports r ON it.id = r.issue_type_id AND r.reporter_id = ?'
      : 'LEFT JOIN reports r ON it.id = r.issue_type_id';
    const params = isPersonal ? [req.user.id] : [];

    const [rows] = await pool.execute(
      `SELECT
        it.id AS issue_type_id,
        it.name AS issue_type,
        COUNT(r.id) AS total_reports,
        SUM(CASE WHEN r.status != 'Resolved' THEN 1 ELSE 0 END) AS open_reports,
        SUM(CASE WHEN r.status = 'Resolved' THEN 1 ELSE 0 END) AS resolved_reports
      FROM issue_types it
      ${joinCondition}
      GROUP BY it.id, it.name
      ORDER BY total_reports DESC, it.name ASC`,
      params
    );

    res.status(200).json({
      success: true,
      data: rows
    });
  } catch (err) {
    next(err);
  }
};

const getMonthlyStats = async (req, res, next) => {
  try {
    const isPersonal = req.user.role === 'student' || req.user.role === 'teacher';
    const whereClause = isPersonal ? 'WHERE reporter_id = ?' : '';
    const params = isPersonal ? [req.user.id] : [];

    const [rows] = await pool.execute(
      `SELECT
        DATE_FORMAT(created_at, '%Y-%m') AS month,
        COUNT(*) AS total_submitted,
        SUM(CASE WHEN status = 'Resolved' THEN 1 ELSE 0 END) AS resolved,
        SUM(CASE WHEN status != 'Resolved' THEN 1 ELSE 0 END) AS unresolved
      FROM reports
      ${whereClause}
      GROUP BY DATE_FORMAT(created_at, '%Y-%m')
      ORDER BY month ASC`,
      params
    );

    res.status(200).json({
      success: true,
      data: rows
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getSummaryStats,
  getStatsByRoom,
  getStatsByIssue,
  getMonthlyStats
};
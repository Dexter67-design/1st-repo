const pool = require('../config/db');

const getIssueTypes = async (req, res, next) => {
  try {
    const [rows] = await pool.execute('SELECT id, name FROM issue_types ORDER BY name ASC');
    res.status(200).json({
      success: true,
      data: rows
    });
  } catch (err) {
    next(err);
  }
};

const getIssueTypeById = async (req, res, next) => {
  try {
    const [rows] = await pool.execute('SELECT id, name FROM issue_types WHERE id = ?', [
      Number(req.params.id)
    ]);
    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Issue type not found'
      });
    }
    res.status(200).json({
      success: true,
      data: rows[0]
    });
  } catch (err) {
    next(err);
  }
};

const createIssueType = async (req, res, next) => {
  try {
    const { name } = req.body;
    const [result] = await pool.execute('INSERT INTO issue_types (name) VALUES (?)', [name.trim()]);
    const [rows] = await pool.execute('SELECT id, name FROM issue_types WHERE id = ?', [result.insertId]);

    res.status(201).json({
      success: true,
      message: 'Issue type created successfully',
      data: rows[0]
    });
  } catch (err) {
    next(err);
  }
};

const updateIssueType = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const { name } = req.body;

    const [result] = await pool.execute('UPDATE issue_types SET name = ? WHERE id = ?', [
      name.trim(),
      id
    ]);
    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Issue type not found'
      });
    }

    const [rows] = await pool.execute('SELECT id, name FROM issue_types WHERE id = ?', [id]);
    res.status(200).json({
      success: true,
      message: 'Issue type updated successfully',
      data: rows[0]
    });
  } catch (err) {
    next(err);
  }
};

const deleteIssueType = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const [result] = await pool.execute('DELETE FROM issue_types WHERE id = ?', [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Issue type not found'
      });
    }
    res.status(200).json({
      success: true,
      message: 'Issue type deleted successfully'
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getIssueTypes,
  getIssueTypeById,
  createIssueType,
  updateIssueType,
  deleteIssueType
};
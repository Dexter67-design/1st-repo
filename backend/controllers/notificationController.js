const pool = require('../config/db');

const getNotifications = async (req, res, next) => {
  try {
    const [rows] = await pool.execute(
      `SELECT
        n.id,
        n.report_id,
        r.reference_no,
        n.message,
        n.is_read,
        n.created_at
      FROM notifications n
      INNER JOIN reports r ON n.report_id = r.id
      WHERE n.user_id = ?
      ORDER BY n.created_at DESC, n.id DESC`,
      [req.user.id]
    );

    const unreadCount = rows.filter((n) => n.is_read === 0).length;

    res.status(200).json({
      success: true,
      unread_count: unreadCount,
      data: rows
    });
  } catch (err) {
    next(err);
  }
};

const markAsRead = async (req, res, next) => {
  try {
    const notificationId = Number(req.params.id);
    const [result] = await pool.execute(
      'UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?',
      [notificationId, req.user.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Notification marked as read'
    });
  } catch (err) {
    next(err);
  }
};

const markAllAsRead = async (req, res, next) => {
  try {
    const [result] = await pool.execute(
      'UPDATE notifications SET is_read = 1 WHERE user_id = ? AND is_read = 0',
      [req.user.id]
    );

    res.status(200).json({
      success: true,
      message: 'All notifications marked as read',
      updated_count: result.affectedRows
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getNotifications,
  markAsRead,
  markAllAsRead
};
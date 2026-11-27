const pool = require('../config/db');

const getRooms = async (req, res, next) => {
  try {
    const [rows] = await pool.execute(
      'SELECT id, room_code, building, floor, description FROM rooms ORDER BY building ASC, room_code ASC'
    );
    res.status(200).json({
      success: true,
      data: rows
    });
  } catch (err) {
    next(err);
  }
};

const getRoomById = async (req, res, next) => {
  try {
    const [rows] = await pool.execute(
      'SELECT id, room_code, building, floor, description FROM rooms WHERE id = ?',
      [Number(req.params.id)]
    );
    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Room not found'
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

const createRoom = async (req, res, next) => {
  try {
    const { room_code, building, floor, description = null } = req.body;
    const [result] = await pool.execute(
      'INSERT INTO rooms (room_code, building, floor, description) VALUES (?, ?, ?, ?)',
      [room_code.trim().toUpperCase(), building.trim(), floor.trim(), description ? description.trim() : null]
    );

    const [rows] = await pool.execute('SELECT * FROM rooms WHERE id = ?', [result.insertId]);
    res.status(201).json({
      success: true,
      message: 'Room created successfully',
      data: rows[0]
    });
  } catch (err) {
    next(err);
  }
};

const updateRoom = async (req, res, next) => {
  try {
    const roomId = Number(req.params.id);
    const [existing] = await pool.execute('SELECT * FROM rooms WHERE id = ?', [roomId]);
    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Room not found'
      });
    }

    const current = existing[0];
    const room_code = req.body.room_code ? req.body.room_code.trim().toUpperCase() : current.room_code;
    const building = req.body.building ? req.body.building.trim() : current.building;
    const floor = req.body.floor ? req.body.floor.trim() : current.floor;
    const description =
      req.body.description !== undefined
        ? req.body.description
          ? req.body.description.trim()
          : null
        : current.description;

    await pool.execute(
      'UPDATE rooms SET room_code = ?, building = ?, floor = ?, description = ? WHERE id = ?',
      [room_code, building, floor, description, roomId]
    );

    const [updated] = await pool.execute('SELECT * FROM rooms WHERE id = ?', [roomId]);
    res.status(200).json({
      success: true,
      message: 'Room updated successfully',
      data: updated[0]
    });
  } catch (err) {
    next(err);
  }
};

const deleteRoom = async (req, res, next) => {
  try {
    const roomId = Number(req.params.id);
    const [result] = await pool.execute('DELETE FROM rooms WHERE id = ?', [roomId]);
    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Room not found'
      });
    }
    res.status(200).json({
      success: true,
      message: 'Room deleted successfully'
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getRooms,
  getRoomById,
  createRoom,
  updateRoom,
  deleteRoom
};
const express = require('express');
const { body, param } = require('express-validator');
const {
  getRooms,
  getRoomById,
  createRoom,
  updateRoom,
  deleteRoom
} = require('../controllers/roomController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/roleCheck');
const { validateRequest } = require('../middleware/errorHandler');

const router = express.Router();

router.use(protect);

router.get('/', getRooms);
router.get(
  '/:id',
  [param('id').isInt({ min: 1 }).withMessage('Invalid room ID'), validateRequest],
  getRoomById
);

router.post(
  '/',
  authorize('admin'),
  [
    body('room_code').trim().notEmpty().withMessage('Room code is required').isLength({ max: 30 }),
    body('building').trim().notEmpty().withMessage('Building is required').isLength({ max: 100 }),
    body('floor').trim().notEmpty().withMessage('Floor is required').isLength({ max: 30 }),
    body('description').optional({ nullable: true }).isLength({ max: 255 }),
    validateRequest
  ],
  createRoom
);

router.put(
  '/:id',
  authorize('admin'),
  [
    param('id').isInt({ min: 1 }).withMessage('Invalid room ID'),
    body('room_code').optional().trim().notEmpty().isLength({ max: 30 }),
    body('building').optional().trim().notEmpty().isLength({ max: 100 }),
    body('floor').optional().trim().notEmpty().isLength({ max: 30 }),
    body('description').optional({ nullable: true }).isLength({ max: 255 }),
    validateRequest
  ],
  updateRoom
);

router.delete(
  '/:id',
  authorize('admin'),
  [param('id').isInt({ min: 1 }).withMessage('Invalid room ID'), validateRequest],
  deleteRoom
);

module.exports = router;
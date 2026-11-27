const express = require('express');
const { param } = require('express-validator');
const {
  getNotifications,
  markAsRead,
  markAllAsRead
} = require('../controllers/notificationController');
const { protect } = require('../middleware/auth');
const { validateRequest } = require('../middleware/errorHandler');

const router = express.Router();

router.use(protect);

router.get('/', getNotifications);
router.patch('/read-all', markAllAsRead);
router.patch(
  '/:id/read',
  [param('id').isInt({ min: 1 }).withMessage('Invalid notification ID'), validateRequest],
  markAsRead
);

module.exports = router;
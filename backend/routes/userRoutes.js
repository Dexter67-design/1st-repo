const express = require('express');
const { body, param, query } = require('express-validator');
const {
  getUsers,
  getUserById,
  createUser,
  updateUser,
  deleteUser
} = require('../controllers/userController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/roleCheck');
const { validateRequest } = require('../middleware/errorHandler');

const router = express.Router();

router.use(protect);

router.get(
  '/',
  authorize('admin', 'staff'),
  [
    query('role').optional().isIn(['admin', 'staff', 'student', 'teacher']),
    validateRequest
  ],
  getUsers
);

router.get(
  '/:id',
  authorize('admin'),
  [param('id').isInt({ min: 1 }).withMessage('Invalid user ID'), validateRequest],
  getUserById
);

router.post(
  '/',
  authorize('admin'),
  [
    body('full_name').trim().notEmpty().withMessage('Full name is required').isLength({ max: 100 }),
    body('email').trim().isEmail().withMessage('Valid email is required'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
    body('role')
      .isIn(['admin', 'staff', 'student', 'teacher'])
      .withMessage('Role must be admin, staff, student, or teacher'),
    validateRequest
  ],
  createUser
);

router.put(
  '/:id',
  authorize('admin'),
  [
    param('id').isInt({ min: 1 }).withMessage('Invalid user ID'),
    body('full_name').optional().trim().notEmpty().isLength({ max: 100 }),
    body('email').optional().trim().isEmail(),
    body('password').optional().isLength({ min: 6 }),
    body('role').optional().isIn(['admin', 'staff', 'student', 'teacher']),
    validateRequest
  ],
  updateUser
);

router.delete(
  '/:id',
  authorize('admin'),
  [param('id').isInt({ min: 1 }).withMessage('Invalid user ID'), validateRequest],
  deleteUser
);

module.exports = router;
const express = require('express');
const { body, param, query } = require('express-validator');
const {
  getReports,
  createReport,
  getReportById,
  updateReport,
  deleteReport,
  updateReportStatus,
  assignReport,
  getReportHistory,
  exportReportsCsv
} = require('../controllers/reportController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/roleCheck');
const upload = require('../middleware/upload');
const { validateRequest } = require('../middleware/errorHandler');

const router = express.Router();

router.use(protect);

router.get(
  '/export/csv',
  [
    query('search').optional().isString(),
    query('sort_by').optional().isIn(['created_at', 'updated_at', 'priority', 'status', 'reference_no']),
    query('sort_order').optional().isIn(['ASC', 'DESC', 'asc', 'desc']),
    query('status').optional().isIn(['Reported', 'Ongoing', 'Resolved']),
    query('priority').optional().isIn(['Low', 'Medium', 'High']),
    query('room_id').optional().isInt({ min: 1 }),
    query('issue_type_id').optional().isInt({ min: 1 }),
    query('date_from').optional().isISO8601(),
    query('date_to').optional().isISO8601(),
    validateRequest
  ],
  exportReportsCsv
);

router.get(
  '/',
  [
    query('search').optional().isString(),
    query('sort_by').optional().isIn(['created_at', 'updated_at', 'priority', 'status', 'reference_no']),
    query('sort_order').optional().isIn(['ASC', 'DESC', 'asc', 'desc']),
    query('status').optional().isIn(['Reported', 'Ongoing', 'Resolved']),
    query('priority').optional().isIn(['Low', 'Medium', 'High']),
    query('room_id').optional().isInt({ min: 1 }),
    query('issue_type_id').optional().isInt({ min: 1 }),
    query('date_from').optional().isISO8601(),
    query('date_to').optional().isISO8601(),
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 }),
    validateRequest
  ],
  getReports
);

router.post(
  '/',
  upload.single('photo'),
  [
    body('room_id').isInt({ min: 1 }).withMessage('Valid room_id is required'),
    body('issue_type_id').isInt({ min: 1 }).withMessage('Valid issue_type_id is required'),
    body('title').trim().notEmpty().withMessage('Title is required').isLength({ max: 150 }),
    body('description').trim().notEmpty().withMessage('Description is required'),
    body('priority')
      .optional()
      .isIn(['Low', 'Medium', 'High'])
      .withMessage('Priority must be Low, Medium, or High'),
    validateRequest
  ],
  createReport
);

router.get(
  '/:id',
  [param('id').isInt({ min: 1 }).withMessage('Invalid report ID'), validateRequest],
  getReportById
);

router.put(
  '/:id',
  upload.single('photo'),
  [
    param('id').isInt({ min: 1 }).withMessage('Invalid report ID'),
    body('room_id').optional().isInt({ min: 1 }),
    body('issue_type_id').optional().isInt({ min: 1 }),
    body('title').optional().trim().notEmpty().isLength({ max: 150 }),
    body('description').optional().trim().notEmpty(),
    body('priority').optional().isIn(['Low', 'Medium', 'High']),
    validateRequest
  ],
  updateReport
);

router.delete(
  '/:id',
  [param('id').isInt({ min: 1 }).withMessage('Invalid report ID'), validateRequest],
  deleteReport
);

router.patch(
  '/:id/status',
  authorize('admin', 'staff'),
  [
    param('id').isInt({ min: 1 }).withMessage('Invalid report ID'),
    body('status')
      .isIn(['Reported', 'Ongoing', 'Resolved'])
      .withMessage('Status must be Reported, Ongoing, or Resolved'),
    body('remarks').optional().isString(),
    validateRequest
  ],
  updateReportStatus
);

router.patch(
  '/:id/assign',
  authorize('admin', 'staff'),
  [
    param('id').isInt({ min: 1 }).withMessage('Invalid report ID'),
    body('assigned_to').isInt({ min: 1 }).withMessage('Valid assigned_to user ID is required'),
    body('remarks').optional().isString(),
    validateRequest
  ],
  assignReport
);

router.get(
  '/:id/history',
  [param('id').isInt({ min: 1 }).withMessage('Invalid report ID'), validateRequest],
  getReportHistory
);

module.exports = router;
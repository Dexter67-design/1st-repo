const express = require('express');
const { body, param } = require('express-validator');
const {
  getIssueTypes,
  getIssueTypeById,
  createIssueType,
  updateIssueType,
  deleteIssueType
} = require('../controllers/issueTypeController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/roleCheck');
const { validateRequest } = require('../middleware/errorHandler');

const router = express.Router();

router.use(protect);

router.get('/', getIssueTypes);
router.get(
  '/:id',
  [param('id').isInt({ min: 1 }).withMessage('Invalid issue type ID'), validateRequest],
  getIssueTypeById
);

router.post(
  '/',
  authorize('admin'),
  [
    body('name').trim().notEmpty().withMessage('Issue type name is required').isLength({ max: 80 }),
    validateRequest
  ],
  createIssueType
);

router.put(
  '/:id',
  authorize('admin'),
  [
    param('id').isInt({ min: 1 }).withMessage('Invalid issue type ID'),
    body('name').trim().notEmpty().withMessage('Issue type name is required').isLength({ max: 80 }),
    validateRequest
  ],
  updateIssueType
);

router.delete(
  '/:id',
  authorize('admin'),
  [param('id').isInt({ min: 1 }).withMessage('Invalid issue type ID'), validateRequest],
  deleteIssueType
);

module.exports = router;
const express = require('express');
const { getSummaryStats, getStatsByRoom, getStatsByIssue, getMonthlyStats } = require('../controllers/statsController');
const { protect } = require('../middleware/auth');

const router = express.Router();
router.use(protect);
router.get('/summary', getSummaryStats);
router.get('/by-room', getStatsByRoom);
router.get('/by-issue', getStatsByIssue);
router.get('/monthly', getMonthlyStats);
module.exports = router;

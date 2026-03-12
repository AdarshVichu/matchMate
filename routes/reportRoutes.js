const express = require('express');
const router = express.Router();
const reportController = require('../controllers/reportController');
const auth = require('../middleware/auth');
const admin = require('../middleware/admin');

// @route   POST api/reports
// @desc    Submit a report or feedback
// @access  Private
router.post('/', auth, reportController.submitReport);

// @route   GET api/reports
// @desc    Get all reports (Admin only)
// @access  Private/Admin
router.get('/', [auth, admin], reportController.getReports);

// @route   PUT api/reports/:id
// @desc    Update report status (Admin only)
// @access  Private/Admin
router.put('/:id', [auth, admin], reportController.updateReportStatus);

module.exports = router;

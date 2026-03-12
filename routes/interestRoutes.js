const express = require('express');
const router = express.Router();
const { getInterests, createInterest, updateInterest, deleteInterest } = require('../controllers/interestController');
const auth = require('../middleware/auth');
const admin = require('../middleware/admin');

// @route   GET /api/interests
// @desc    Get all interest categories
// @access  Public
router.get('/', getInterests);

// @route   POST /api/interests
// @desc    Create an interest category
// @access  Private/Admin
router.post('/', [auth, admin], createInterest);

// @route   PUT /api/interests/:id
// @desc    Update an interest category
// @access  Private/Admin
router.put('/:id', [auth, admin], updateInterest);

// @route   DELETE /api/interests/:id
// @desc    Delete an interest category
// @access  Private/Admin
router.delete('/:id', [auth, admin], deleteInterest);

module.exports = router;

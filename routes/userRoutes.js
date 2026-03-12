const express = require('express');
const router = express.Router();
const { updateProfile, getUserProfile, getUserStats, deleteProfilePhoto } = require('../controllers/userController');
const auth = require('../middleware/auth');
const upload = require('../middleware/upload');

// @route   PUT api/users/profile
// @desc    Update user profile
// @access  Private
router.put('/profile', [auth, upload], updateProfile);

// @route   DELETE api/users/profile/photo
// @desc    Delete a profile photo
// @access  Private
router.delete('/profile/photo', auth, deleteProfilePhoto);

// @route   GET api/users/profile
// @desc    Get current user profile
// @access  Private
router.get('/profile', auth, getUserProfile);

// @route   GET api/users/stats
// @desc    Get user dashboard stats
// @access  Private
router.get('/stats', auth, getUserStats);

module.exports = router;

const express = require('express');
const router = express.Router();
const { getFeed, swipe, getMatches, getWhoLikedMe, undoSwipe, triggerBoost, resetFeed } = require('../controllers/matchController');
const auth = require('../middleware/auth');

// @route   GET api/matches/feed
// @desc    Get potential matches
// @access  Private
router.get('/feed', auth, getFeed);

// @route   POST api/matches/swipe
// @desc    Swipe on a user
// @access  Private
router.post('/swipe', auth, swipe);

// @route   POST api/matches/undo
// @desc    Undo last swipe
// @access  Private
router.post('/undo', auth, undoSwipe);

// @route   POST api/matches/boost
// @desc    Trigger profile boost
// @access  Private
router.post('/boost', auth, triggerBoost);

// @route   GET api/matches
// @desc    Get user's matches
// @access  Private
router.get('/', auth, getMatches);

// @route   GET api/matches/liked-me
// @desc    Get users who liked current user
// @access  Private
router.get('/liked-me', auth, getWhoLikedMe);

// @route   POST api/matches/reset-feed
// @desc    Reset user feed
// @access  Private
router.post('/reset-feed', auth, resetFeed);

module.exports = router;

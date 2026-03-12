const express = require('express');
const router = express.Router();
const { checkout, verifyPayment, checkoutPriorityLikes, verifyPriorityLikePayment } = require('../controllers/subscriptionController');
const auth = require('../middleware/auth');

// @route   POST api/subscription/checkout
// @desc    Create Razorpay Order
// @access  Private
router.post('/checkout', auth, checkout);

// @route   POST api/subscription/verify
// @desc    Verify Razorpay Payment
// @access  Private
router.post('/verify', auth, verifyPayment);

// @route   POST api/subscription/priority-likes/checkout
// @access  Private
router.post('/priority-likes/checkout', auth, checkoutPriorityLikes);

// @route   POST api/subscription/priority-likes/verify
// @access  Private
router.post('/priority-likes/verify', auth, verifyPriorityLikePayment);


module.exports = router;

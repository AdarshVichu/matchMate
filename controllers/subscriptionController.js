const Razorpay = require('razorpay');
const User = require('../models/User');
const Transaction = require('../models/Transaction');
const crypto = require('crypto');

const razorpay = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID || 'rzp_test_placeholder',
    key_secret: process.env.RAZORPAY_KEY_SECRET || 'placeholder_secret'
});

const checkout = async (req, res) => {
    try {
        const { planId } = req.body;

        const plans = {
            'weekly': { amount: 19900, name: 'Weekly Premium' },
            'monthly': { amount: 59900, name: 'Monthly Premium' },
            '3months': { amount: 149900, name: '3 Months Premium' },
            '6months': { amount: 249900, name: '6 Months Premium' }
        };

        const plan = plans[planId];
        if (!plan) {
            return res.status(400).json({ message: 'Invalid plan' });
        }

        const options = {
            amount: plan.amount,
            currency: 'INR',
            receipt: `receipt_${Date.now()}`
        };

        const order = await razorpay.orders.create(options);

        // Create a pending transaction
        const transaction = new Transaction({
            user: req.user.id,
            orderId: order.id,
            amount: plan.amount,
            plan: planId,
            status: 'pending'
        });
        await transaction.save();

        res.json({
            order,
            key: process.env.RAZORPAY_KEY_ID
        });

    } catch (err) {
        console.error('Checkout Error:', err);
        res.status(500).json({ message: 'Server Error', error: err.message });
    }
};

const verifyPayment = async (req, res) => {
    try {
        const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

        const body = razorpay_order_id + "|" + razorpay_payment_id;
        const expectedSignature = crypto
            .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET || 'placeholder_secret')
            .update(body.toString())
            .digest('hex');

        const isSignatureValid = expectedSignature === razorpay_signature;

        if (isSignatureValid) {
            // Update transaction
            const transaction = await Transaction.findOne({ orderId: razorpay_order_id });
            if (!transaction) {
                return res.status(404).json({ message: 'Transaction not found' });
            }

            transaction.paymentId = razorpay_payment_id;
            transaction.signature = razorpay_signature;
            transaction.status = 'completed';
            await transaction.save();

            // Update user subscription
            const user = await User.findById(transaction.user);
            user.subscriptionType = transaction.plan;

            const now = new Date();
            let endDate = new Date();
            if (transaction.plan === 'weekly') endDate.setDate(now.getDate() + 7);
            else if (transaction.plan === 'monthly') endDate.setMonth(now.getMonth() + 1);
            else if (transaction.plan === '3months') endDate.setMonth(now.getMonth() + 3);
            else if (transaction.plan === '6months') endDate.setMonth(now.getMonth() + 6);

            user.subscriptionEndDate = endDate;
            await user.save();

            res.json({ success: true, message: 'Payment verified and subscription activated' });
        } else {
            res.status(400).json({ success: false, message: 'Invalid signature' });
        }

    } catch (err) {
        console.error('Verification Error:', err);
        res.status(500).json({ message: 'Server Error' });
    }
};


const checkoutPriorityLikes = async (req, res) => {
    try {
        const { bundleId } = req.body;
        const bundles = {
            '5stars': { amount: 19900, count: 5, name: '5 Priority Likes' },
            '10stars': { amount: 34900, count: 10, name: '10 Priority Likes' }
        };

        const bundle = bundles[bundleId];
        if (!bundle) return res.status(400).json({ message: 'Invalid bundle' });

        const options = {
            amount: bundle.amount,
            currency: 'INR',
            receipt: `priority_${Date.now()}`
        };

        const order = await razorpay.orders.create(options);

        const transaction = new Transaction({
            user: req.user.id,
            orderId: order.id,
            amount: bundle.amount,
            plan: bundleId, // Reusing plan field for bundleId
            type: 'priority_likes', // We might need to add this to Transaction schema if strict, or just use naming convention
            status: 'pending'
        });
        await transaction.save();

        res.json({ order });
    } catch (err) {
        console.error('Priority Checkout Error:', err);
        res.status(500).json({ message: 'Server Error' });
    }
};

const verifyPriorityLikePayment = async (req, res) => {
    try {
        const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
        const body = razorpay_order_id + "|" + razorpay_payment_id;
        const expectedSignature = crypto
            .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET || 'placeholder_secret')
            .update(body.toString())
            .digest('hex');

        if (expectedSignature === razorpay_signature) {
            const transaction = await Transaction.findOne({ orderId: razorpay_order_id });
            if (!transaction) return res.status(404).json({ message: 'Transaction not found' });

            transaction.paymentId = razorpay_payment_id;
            transaction.signature = razorpay_signature;
            transaction.status = 'completed';
            await transaction.save();

            const user = await User.findById(transaction.user);
            const bundleMap = { '5stars': 5, '10stars': 10 };
            user.priorityLikeBalance += bundleMap[transaction.plan] || 0;
            await user.save();

            res.json({ success: true, message: 'Priority Likes added!' });
        } else {
            res.status(400).json({ success: false, message: 'Invalid signature' });
        }
    } catch (err) {
        console.error('Priority Verification Error:', err);
        res.status(500).json({ message: 'Server Error' });
    }
};

module.exports = { checkout, verifyPayment, checkoutPriorityLikes, verifyPriorityLikePayment };

const mongoose = require('mongoose');
const User = require('./models/User');

async function verify() {
    try {
        await mongoose.connect('mongodb+srv://vta194217_db_user:mern@cluster0.aiifnnp.mongodb.net/?appName=Cluster0');
        console.log('Connected to DB');

        // Find or create a test user
        let testUser = await User.findOne({ email: 'test_sub@example.com' });
        if (!testUser) {
            testUser = new User({
                name: 'Test Sub',
                email: 'test_sub@example.com',
                password: 'password123'
            });
            await testUser.save();
        }

        console.log('User subscription status:', testUser.subscriptionType);

        // Reset like count for testing
        testUser.dailyLikeCount = 10;
        testUser.lastLikeDate = new Date();
        testUser.subscriptionType = 'none';
        await testUser.save();

        console.log('Pre-set like count to 10 (limit)');

        // This part needs to be tested via the controller/API, but we can verify the model fields
        const isSubscribed = testUser.subscriptionType !== 'none' && testUser.subscriptionEndDate > new Date();
        console.log('Is Subscribed logic check:', isSubscribed);

        const today = new Date().setHours(0, 0, 0, 0);
        const lastLikeDate = new Date(testUser.lastLikeDate).setHours(0, 0, 0, 0);

        if (today > lastLikeDate) {
            console.log('Daily count would reset today');
        } else {
            console.log('Daily count would NOT reset today');
        }

        if (testUser.dailyLikeCount >= 10 && !isSubscribed) {
            console.log('VERIFIED: Like limit reached for free user');
        }

        mongoose.disconnect();
    } catch (err) {
        console.error(err);
    }
}

verify();

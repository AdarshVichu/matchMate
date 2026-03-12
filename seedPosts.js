require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');
const Post = require('./models/Post');

const seedPosts = async () => {
    try {
        const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/matchmate';
        await mongoose.connect(MONGO_URI);
        console.log('MongoDB Connected for Seeding Posts');

        const users = await User.find({ role: 'user' });

        if (users.length === 0) {
            console.log('No users found to seed posts for.');
            process.exit();
        }

        // Clear existing posts to avoid duplicates during dev
        await Post.deleteMany({});

        const postTemplates = [
            "Just finished a 5-mile run. Feeling energized! 🏃‍♂️",
            "Obsessed with this new coffee shop I found today. Best latte ever. ☕",
            "Throwback to last summer's road trip. Can't wait for the next adventure. 🚗💨",
            "Cooking session! Trying out a new pasta recipe tonight. Wish me luck. 🍝",
            "The sunset tonight was absolutely breathtaking. Nature is amazing. 🌅",
            "Started reading a new mystery novel. I can't put it down! 📚",
            "Weekly gym session done. Consistency is key. 💪",
            "Exploring the city art gallery. So much inspiration here. 🎨"
        ];

        const posts = [];
        users.forEach(user => {
            // Give each user 2-3 random posts
            const numPosts = Math.floor(Math.random() * 2) + 2;
            for (let i = 0; i < numPosts; i++) {
                posts.push({
                    userId: user._id,
                    content: postTemplates[Math.floor(Math.random() * postTemplates.length)],
                });
            }
        });

        await Post.insertMany(posts);
        console.log(`Successfully seeded ${posts.length} posts for ${users.length} users.`);
        process.exit();
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
};

seedPosts();

require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');
const Post = require('./models/Post');

const seedGlobalPosts = async () => {
    try {
        const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/matchmate';
        await mongoose.connect(MONGO_URI);
        console.log('MongoDB Connected for Global Post Seeding');

        const users = await User.find({ role: 'user' });

        if (users.length === 0) {
            console.log('No users found.');
            process.exit();
        }

        const postTemplates = [
            "Just finished a 5-mile run. Feeling energized! 🏃‍♂️",
            "Obsessed with this new coffee shop I found today. Best latte ever. ☕",
            "Throwback to last summer's road trip. Can't wait for the next adventure. 🚗💨",
            "Cooking session! Trying out a new pasta recipe tonight. Wish me luck. 🍝",
            "The sunset tonight was absolutely breathtaking. Nature is amazing. 🌅",
            "Started reading a new mystery novel. I can't put it down! 📚",
            "Weekly gym session done. Consistency is key. 💪",
            "Exploring the city art gallery. So much inspiration here. 🎨",
            "Woke up early to see the sunrise. Worth every second. ☀️",
            "New playlist is fire! Music recommendations anyone? 🎵",
            "Weekend brunch with my favorite people. 🥞🥂",
            "Finally mastered the art of sourdough bread! 🥖",
            "Planning my next big trip. Where should I go? ✈️🗺️",
            "Just a quiet evening in with a good movie. 🎥🍿"
        ];

        const posts = [];
        for (const user of users) {
             // Check if user already has posts
             const existingCount = await Post.countDocuments({ userId: user._id });
             
             // If fewer than 4 posts, add more to bring them up to 4-6
             if (existingCount < 4) {
                 const toAdd = Math.floor(Math.random() * 3) + (4 - existingCount);
                 for (let i = 0; i < toAdd; i++) {
                     posts.push({
                         userId: user._id,
                         content: postTemplates[Math.floor(Math.random() * postTemplates.length)],
                         createdAt: new Date(Date.now() - Math.floor(Math.random() * 1000000000))
                     });
                 }
             }
        }

        if (posts.length > 0) {
            await Post.insertMany(posts);
            console.log(`Successfully added ${posts.length} new posts across the user base.`);
        } else {
            console.log('All users already have sufficient posts.');
        }

        process.exit();
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
};

seedGlobalPosts();

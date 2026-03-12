require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');
const Post = require('./models/Post');

const seedActorPosts = async () => {
    try {
        const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/matchmate';
        await mongoose.connect(MONGO_URI);
        console.log('MongoDB Connected for Actor Post Seeding');

        const users = await User.find({ role: 'user' });

        if (users.length === 0) {
            console.log('No users found.');
            process.exit();
        }

        const actorTemplates = [
            "Just wrapped a 12-hour shift on set. Exhausted but so worth it! 🎬🎬",
            "Nailing the lines for tomorrow's audition. Wish me luck! 🎭🤞",
            "Had a great rehearsal today. The chemistry with the cast is amazing. 🎤✨",
            "Finally got my headshots back! Which one do you think is better? 📸🎭",
            "Behind the scenes energy is just different. Love this life. 🎥🍿",
            "Method acting is intense, but the results are worth it. 🎭🔥",
            "Coffee, script, and a quiet corner. Audition prep mode. ☕📜",
            "Throwback to my first theater performance. Where it all started. 🎭🕊️",
            "Late night voice acting session. Recording some cool stuff today! 🎙️🎧",
            "Getting into character... it's all about the small details. 🎭🕵️",
            "Attending a workshop with a legendary acting coach today. So much to learn. 🎭🎓",
            "Red carpet vibes! Feeling like a star tonight. ✨👠",
            "The magic happens when the camera starts rolling. 🎥💖",
            "Just landed a role in a new indie film! Can't wait to share more. 🎬🥳"
        ];

        const posts = [];
        for (const user of users) {
             // Add 2-3 random actor themed posts for every user
             const toAdd = Math.floor(Math.random() * 2) + 2;
             for (let i = 0; i < toAdd; i++) {
                 posts.push({
                     userId: user._id,
                     content: actorTemplates[Math.floor(Math.random() * actorTemplates.length)],
                     createdAt: new Date(Date.now() - Math.floor(Math.random() * 500000000)) // more recent posts
                 });
             }
        }

        if (posts.length > 0) {
            await Post.insertMany(posts);
            console.log(`Successfully added ${posts.length} actor-themed posts across the platform.`);
        }

        process.exit();
    } catch (err) {
        console.error('Error during actor post seeding:', err);
        process.exit(1);
    }
};

seedActorPosts();

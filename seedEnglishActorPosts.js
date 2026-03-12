require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');
const Post = require('./models/Post');

const seedEnglishActorPosts = async () => {
    try {
        const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/matchmate';
        await mongoose.connect(MONGO_URI);
        console.log('MongoDB Connected for English Actor Seeding');

        const users = await User.find({ role: 'user' });

        if (users.length === 0) {
            console.log('No users found.');
            process.exit();
        }

        const englishActorTemplates = [
            "Just finished a night shoot for the new Mission Impossible. Tom Cruise is a machine! 🎬🚁",
            "On set with Scarlett Johansson today. Her performance is breathtaking. 🎭🍿",
            "Rehearsing for a new period drama with the incredible Benedict Cumberbatch. Tea and scripts! ☕📜",
            "Had a great chat with Robert Downey Jr. about the craft. Truly an inspiration. 🎭✨",
            "Behind the scenes of the new Marvel project. The energy is electric! 🎥⚡",
            "Auditioning for a role in the next Christopher Nolan epic. Fingering crossed! 🎭🤞",
            "Meryl Streep's advice on set today: 'Acting is not about being someone else. It's about finding the likeness in someone who is different.' 🎭💎",
            "Late night at Pinewood Studios. The sets for this new fantasy film are insane! 🎬🏰",
            "Working on my British accent for a new BBC series. Jolly good! 🎙️🇬🇧",
            "The chemistry during the table read with the English cast was perfection. 🎭🎤",
            "Red carpet at the BAFTAs! London looks beautiful tonight. ✨🎡",
            "Just wrapped a scene with Henry Cavill. He's as charming as you'd imagine. 🎥💖",
            "The magic of cinema at Warner Bros. Studios. Always a joy to be here. 🎬🪄",
            "Training hard for an upcoming action flick. Channeling my inner Jason Statham! 🎭🔥"
        ];

        const posts = [];
        for (const user of users) {
             // Add 3-4 random English actor themed posts for EVERY user
             const toAdd = Math.floor(Math.random() * 2) + 3;
             for (let i = 0; i < toAdd; i++) {
                 posts.push({
                     userId: user._id,
                     content: englishActorTemplates[Math.floor(Math.random() * englishActorTemplates.length)],
                     createdAt: new Date(Date.now() - Math.floor(Math.random() * 300000000))
                 });
             }
        }

        if (posts.length > 0) {
            await Post.insertMany(posts);
            console.log(`Successfully added ${posts.length} English actor-themed posts.`);
        }

        process.exit();
    } catch (err) {
        console.error('Error during English actor seeding:', err);
        process.exit(1);
    }
};

seedEnglishActorPosts();

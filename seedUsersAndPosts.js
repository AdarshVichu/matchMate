require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');
const Post = require('./models/Post');

const seedData = async () => {
    try {
        const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/matchmate';
        await mongoose.connect(MONGO_URI);
        console.log('MongoDB Connected for Seeding');

        // Lists for randomization
        const names = [
            'Aditi', 'Arav', 'Ishani', 'Kabir', 'Myra', 'Reyansh', 'Saanvi', 'Vihaan', 
            'Ananya', 'Arjun', 'Diya', 'Karan', 'Kiara', 'Rohan', 'Sara', 'Zoya',
            'Liam', 'Olivia', 'Noah', 'Emma', 'Oliver', 'Ava', 'Elijah', 'Sophia',
            'Lucas', 'Isabella', 'Mason', 'Mia', 'Logan', 'Luna'
        ];

        const interestsList = [
            'Music', 'Hiking', 'Cooking', 'Traveling', 'Photography', 'Gaming', 
            'Reading', 'Yoga', 'Fitness', 'Art', 'Dancing', 'Movies', 'Tech', 
            'Coding', 'Painting', 'Cycling', 'Swimming', 'Gardening'
        ];

        const bios = [
            'Adventurer at heart. Always looking for the next thrill.',
            'Coffee lover and bookworm. Let\'s talk about stories.',
            'Fitness enthusiast. I believe in a healthy mind and body.',
            'Foodie exploring the hidden gems of the city.',
            'Tech geek and gamer. Pixel perfect lives.',
            'Artist by day, dreamer by night.',
            'Music is my escape. What\'s on your playlist?',
            'Simple soul with complex thoughts.'
        ];

        const postTemplates = [
            "Just finished a great workout! Feel so good. 💪",
            "Checking out this new cafe! The vibes are immaculate. ☕✨",
            "Found this old photo from my travels. Missing the sun. 📸☀️",
            "Cooked a 3-course meal today. Food coma incoming! 🍝🍷",
            "Working on a new project. Stay tuned! 💻🔥",
            "The sunset today was magical. 🌅",
            "Can't stop listening to this new album. 🎧🎵",
            "Spending the afternoon with a good book. 📖☕"
        ];

        const lookingForOptions = ['Long-term partner', 'New friends', 'Short-term fun', 'Still figuring it out'];

        // Hash password once
        const hashedPassword = await bcrypt.hash('password123', 10);

        const newUsers = [];
        for (let i = 0; i < 30; i++) {
            const name = names[i % names.length] + ' ' + (i + 1);
            const email = `user${i + 100}@example.com`; // Start from 100 to avoid conflicts
            const gender = ['male', 'female', 'other'][Math.floor(Math.random() * 3)];
            
            // Pick 3 random interests
            const interests = [];
            for (let j = 0; j < 3; j++) {
                const interest = interestsList[Math.floor(Math.random() * interestsList.length)];
                if (!interests.includes(interest)) interests.push(interest);
            }

            const user = new User({
                name,
                email,
                password: hashedPassword,
                role: 'user',
                age: Math.floor(Math.random() * 32) + 18, // 18-50
                gender,
                interests,
                bio: bios[Math.floor(Math.random() * bios.length)],
                photos: [`https://i.pravatar.cc/600?u=${email}`],
                lookingFor: lookingForOptions[Math.floor(Math.random() * lookingForOptions.length)],
                location: {
                    type: 'Point',
                    coordinates: [77.5946 + (Math.random() - 0.5) * 0.1, 12.9716 + (Math.random() - 0.5) * 0.1], // Near Bangalore
                    cityName: 'Bangalore'
                }
            });
            newUsers.push(user);
        }

        const savedUsers = await User.insertMany(newUsers);
        console.log(`Successfully seeded ${savedUsers.length} users.`);

        const posts = [];
        savedUsers.forEach(user => {
            const numPosts = Math.floor(Math.random() * 3) + 2; // 2-4 posts per user
            for (let i = 0; i < numPosts; i++) {
                posts.push({
                    userId: user._id,
                    content: postTemplates[Math.floor(Math.random() * postTemplates.length)],
                    createdAt: new Date(Date.now() - Math.floor(Math.random() * 1000000000)) // Random past date
                });
            }
        });

        await Post.insertMany(posts);
        console.log(`Successfully seeded ${posts.length} posts for the new users.`);

        process.exit();
    } catch (err) {
        console.error('Error during seeding:', err);
        process.exit(1);
    }
};

seedData();

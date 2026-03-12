require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');
const bcrypt = require('bcryptjs');

const seedAdmin = async () => {
    try {
        const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/matchmate';
        await mongoose.connect(MONGO_URI);
        console.log('MongoDB Connected');

        const adminEmail = 'admin@matchmate.com';
        const adminPassword = 'admin123';

        let admin = await User.findOne({ email: adminEmail });
        if (admin) {
            console.log('Admin user already exists');
            process.exit();
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(adminPassword, salt);

        admin = new User({
            name: 'Super Admin',
            email: adminEmail,
            password: hashedPassword,
            age: 30, // Default age
            gender: 'other', // Default gender
            role: 'admin'
        });

        await admin.save();
        console.log('Admin user created successfully');
        console.log(`Email: ${adminEmail}`);
        console.log(`Password: ${adminPassword}`);
        process.exit();
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
};

seedAdmin();

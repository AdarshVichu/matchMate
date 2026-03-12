const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    role: { type: String, enum: ['user', 'admin'], default: 'user' },
    age: { type: Number },
    gender: { type: String, enum: ['male', 'female', 'other'] },
    interests: [{ type: String }],
    photos: [{ type: String }],
    videos: [{ type: String }],
    bio: { type: String },
    address: { type: String },
    pinCode: { type: String },
    lookingFor: { 
        type: String, 
        enum: ['Long-term partner', 'New friends', 'Short-term fun', 'Still figuring it out', '']
    },
    preferences: {
        ageRange: {
            min: { type: Number, default: 18 },
            max: { type: Number, default: 100 }
        },
        gender: { type: String, enum: ['male', 'female', 'other', 'everyone'], default: 'everyone' },
    },
    likes: [{
        userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        createdAt: { type: Date, default: Date.now }
    }],
    dislikes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    swipeHistory: [{
        targetUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        action: { type: String, enum: ['like', 'pass'] },
        timestamp: { type: Date, default: Date.now }
    }],
    matches: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Match' }],
    subscriptionType: {
        type: String,
        enum: ['none', 'weekly', 'monthly', '3months', '6months'],
        default: 'none'
    },
    subscriptionEndDate: { type: Date },
    dailyLikeCount: { type: Number, default: 0 },
    lastLikeDate: { type: Date, default: Date.now },
    boostUntil: { type: Date },
    lastBoostReset: { type: Date },
    location: {
        type: { type: String, enum: ['Point'], default: 'Point' },
        coordinates: { type: [Number], default: [0, 0] }, // [longitude, latitude]
        cityName: { type: String }
    },
    isBlocked: { type: Boolean, default: false }
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);

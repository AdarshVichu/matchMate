const User = require('../models/User');
const Post = require('../models/Post');
const { uploadToCloudinary } = require('../config/cloudinary');

const updateProfile = async (req, res) => {
    try {
        const { name, age, gender, bio, interests, preferences, address, pinCode, lookingFor } = req.body;

        // Build profile object
        const profileFields = {};
        if (name) profileFields.name = name;
        if (age) profileFields.age = age;
        if (gender) profileFields.gender = gender;
        if (bio) profileFields.bio = bio;
        if (address) profileFields.address = address;
        if (pinCode) profileFields.pinCode = pinCode;
        if (lookingFor !== undefined) profileFields.lookingFor = lookingFor;
        if (interests) {
            profileFields.interests = typeof interests === 'string' ? interests.split(',').map(i => i.trim()) : interests;
        }
        if (preferences) profileFields.preferences = preferences;

        // Handle media if uploaded
        if (req.files && req.files.length > 0) {
            const uploadPromises = req.files.map(file => uploadToCloudinary(file.buffer));
            const results = await Promise.all(uploadPromises);

            const photoURLs = results
                .filter(res => res.resource_type === 'image')
                .map(res => res.secure_url);

            const videoURLs = results
                .filter(res => res.resource_type === 'video')
                .map(res => res.secure_url);

            let user = await User.findById(req.user.id);

            if (photoURLs.length > 0) {
                profileFields.photos = user.photos ? [...user.photos, ...photoURLs] : photoURLs;
            }

            if (videoURLs.length > 0) {
                profileFields.videos = user.videos ? [...user.videos, ...videoURLs] : videoURLs;
            }
        }

        let user = await User.findByIdAndUpdate(
            req.user.id,
            { $set: profileFields },
            { returnDocument: 'after' }
        ).select('-password');

        res.json(user);
    } catch (err) {
        console.error('Update Profile Error:', err);
        res.status(500).json({ message: 'Server Error', error: err.message, stack: err.stack });
    }
};

const getUserProfile = async (req, res) => {
    try {
        const user = await User.findById(req.user.id).select('-password');
        const posts = await Post.find({ userId: req.user.id }).sort({ createdAt: -1 });
        res.json({ ...user.toObject(), posts });
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
}

const Message = require('../models/Message');

const getUserStats = async (req, res) => {
    try {
        const user = await User.findById(req.user.id);


        // Calculate Profile Completeness
        let completeness = 0;
        if (user.name) completeness += 15;
        if (user.age) completeness += 15;
        if (user.gender) completeness += 10;
        if (user.bio) completeness += 20;
        if (user.interests && user.interests.length > 0) completeness += 10;
        if (user.photos && user.photos.length > 0) completeness += 10;
        if (user.videos && user.videos.length > 0) completeness += 10;
        
        const postCount = await Post.countDocuments({ userId: req.user.id });
        if (postCount > 0) completeness += 5;

        if (user.address) completeness += 2.5;
        if (user.pinCode) completeness += 2.5;

        // Unread Messages
        const unreadCount = await Message.countDocuments({
            receiver: req.user.id,
            read: false
        });

        res.json({
            matchCount: user.matches.length,
            unreadCount,
            completeness,
            boostUntil: user.boostUntil,
            subscriptionType: user.subscriptionType,
            user: {
                name: user.name,
                photos: user.photos,
                videos: user.videos
            }
        });

    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
};

const deleteProfilePhoto = async (req, res) => {
    try {
        const { photoUrl } = req.body;
        if (!photoUrl) {
            return res.status(400).json({ message: 'Photo URL is required' });
        }

        const user = await User.findById(req.user.id);
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        // Remove photo from array
        user.photos = user.photos.filter(photo => photo !== photoUrl);
        await user.save();

        res.json(user.photos);
    } catch (err) {
        console.error('Delete Photo Error:', err);
        res.status(500).json({ message: 'Server Error', error: err.message });
    }
};

module.exports = { updateProfile, getUserProfile, getUserStats, deleteProfilePhoto };

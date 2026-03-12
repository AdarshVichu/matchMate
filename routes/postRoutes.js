const express = require('express');
const router = express.Router();
const Post = require('../models/Post');
const auth = require('../middleware/auth');
const upload = require('../middleware/upload');
const { uploadToCloudinary } = require('../config/cloudinary');

// @route   GET api/posts/:userId
// @desc    Get posts for a specific user
// @access  Private
router.get('/:userId', auth, async (req, res) => {
    try {
        const posts = await Post.find({ userId: req.params.userId }).sort({ createdAt: -1 });
        res.json(posts);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// @route   POST api/posts
// @desc    Create a post (Internal/Admin use for now, or just for parity)
// @access  Private
router.post('/', [auth, upload], async (req, res) => {
    try {
        const { content } = req.body;
        let imagePath = null;

        if (req.files && req.files.length > 0) {
            const uploadedImage = req.files.find(file => file.mimetype.startsWith('image/'));
            if (uploadedImage) {
                const result = await uploadToCloudinary(uploadedImage.buffer);
                imagePath = result.secure_url;
            }
        }

        const newPost = new Post({
            userId: req.user.id,
            content,
            image: imagePath
        });
        const post = await newPost.save();
        res.json(post);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// @route   DELETE api/posts/:id
// @desc    Delete a post
// @access  Private
router.delete('/:id', auth, async (req, res) => {
    try {
        const post = await Post.findById(req.params.id);

        if (!post) {
            return res.status(404).json({ message: 'Post not found' });
        }

        // Check user
        if (post.userId.toString() !== req.user.id) {
            return res.status(401).json({ message: 'User not authorized' });
        }

        await post.deleteOne();
        res.json({ message: 'Post removed' });
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

module.exports = router;

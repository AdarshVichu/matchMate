const User = require('../models/User');
const Match = require('../models/Match');
const Message = require('../models/Message');
const Post = require('../models/Post');

// @desc    Get potential matches (Feed)
// @route   GET /api/matches/feed
// @access  Private
const getFeed = async (req, res) => {
    try {
        const currentUser = await User.findById(req.user.id);
        const isPremium = currentUser.subscriptionType !== 'none' && new Date(currentUser.subscriptionEndDate) > new Date();

        // 1. Basic Filters
        let query = {
            role: 'user',
            _id: { $ne: req.user.id }
        };

        // 2. Advanced Filters (Premium Only)
        if (isPremium && currentUser.preferences) {
            if (currentUser.preferences.ageRange) {
                query.age = { 
                    $gte: currentUser.preferences.ageRange.min || 18, 
                    $lte: currentUser.preferences.ageRange.max || 100 
                };
            }
            if (currentUser.preferences.gender && currentUser.preferences.gender !== 'everyone') {
                query.gender = currentUser.preferences.gender;
            }
        }

        // 3. Exclude already swiped (legacy and new)
        const swipedIds = [
            ...currentUser.likes.map(l => l.userId),
            ...currentUser.dislikes,
            ...currentUser.swipeHistory.map(h => h.targetUserId)
        ];
        query._id.$nin = Array.from(new Set(swipedIds.filter(id => id)));

        // 4. Fetch and Sort (Boost Priority)
        const feed = await User.find(query)
            .select('-password')
            .sort({ boostUntil: -1, createdAt: -1 });

        // 5. Populate Posts for each user
        const feedWithPosts = await Promise.all(feed.map(async (u) => {
            const posts = await Post.find({ userId: u._id }).sort({ createdAt: -1 }).limit(5);
            return { ...u.toObject(), posts };
        }));

        res.json(feedWithPosts);

    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
};

// @desc    Swipe Right (Like) or Left (Pass)
// @route   POST /api/matches/swipe
// @access  Private
const swipe = async (req, res) => {
    try {
        const { targetUserId, action, isPriority } = req.body; 

        const currentUser = await User.findById(req.user.id);
        const targetUser = await User.findById(targetUserId);

        if (!targetUser) {
            return res.status(404).json({ message: 'User not found' });
        }

        // Track Swipe History (Premium for Undo)
        currentUser.swipeHistory.push({
            targetUserId,
            action,
            timestamp: new Date()
        });
        if (currentUser.swipeHistory.length > 10) currentUser.swipeHistory.shift();

        if (action === 'pass') {
            if (!currentUser.dislikes.includes(targetUserId)) {
                currentUser.dislikes.push(targetUserId);
            }
            await currentUser.save();
            return res.json({ message: 'Passed' });
        }

        if (action === 'like') {
            const isPremium = currentUser.subscriptionType !== 'none' && new Date(currentUser.subscriptionEndDate) > new Date();
            if (!isPremium) {
                const today = new Date().setHours(0, 0, 0, 0);
                const lastLikeDate = new Date(currentUser.lastLikeDate).setHours(0, 0, 0, 0);

                if (today > lastLikeDate) {
                    currentUser.dailyLikeCount = 0;
                    currentUser.lastLikeDate = new Date();
                }

                if (currentUser.dailyLikeCount >= 10) {
                    return res.status(403).json({
                        message: 'Daily like limit reached. Upgrade to Premium for unlimited likes!',
                        limitReached: true
                    });
                }

                currentUser.dailyLikeCount += 1;
            }

            // Check if already liked
            const alreadyLiked = currentUser.likes.some(l => 
                (l.userId && l.userId.toString() === targetUserId) || (l.toString() === targetUserId)
            );
            if (alreadyLiked) {
                return res.status(400).json({ message: 'Already liked' });
            }


            currentUser.likes.push({ userId: targetUserId, isPriority });
            await currentUser.save();

            // Check for match (Mutual Like) - Support both legacy and new structure
            const isTargetLikedMe = targetUser.likes.some(l => 
                (l.userId?.toString() === currentUser.id) || (l.toString() === currentUser.id)
            );

            if (isTargetLikedMe) {
                // It's a match!
                const match = new Match({
                    user1: currentUser.id,
                    user2: targetUserId
                });
                await match.save();

                // Store match reference in both users
                currentUser.matches.push(match.id);
                await currentUser.save();

                targetUser.matches.push(match.id);
                await targetUser.save();

                // Emit Real-time Match Notification
                if (req.io) {
                    const matchData = {
                        _id: match._id,
                        matchedAt: match.matchedAt
                    };
                    req.io.to(currentUser.id.toString()).emit('new_match', { ...matchData, otherUser: { _id: targetUser._id, name: targetUser.name, photo: targetUser.photos?.[0] } });
                    req.io.to(targetUserId.toString()).emit('new_match', { ...matchData, otherUser: { _id: currentUser._id, name: currentUser.name, photo: currentUser.photos?.[0] } });
                }

                return res.json({ match: true, matchData: match, message: 'It\'s a Match!' });
            }

            return res.json({ match: false, message: 'Liked' });
        }

        return res.status(400).json({ message: 'Invalid action' });

    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
};

// @desc    Get Matches
// @route   GET /api/matches
// @access  Private
const getMatches = async (req, res) => {
    try {
        const matchesList = await Match.find({
            $or: [{ user1: req.user.id }, { user2: req.user.id }]
        }).populate({
            path: 'user1 user2',
            select: 'name photos'
        }).sort({ lastMessageAt: -1 });

        // Format matches to return the OTHER user and unread count
        const matches = await Promise.all(matchesList.map(async (match) => {
            const otherUser = match.user1._id.toString() === req.user.id ? match.user2 : match.user1;

            // Count unread messages from this otherUser to the current user
            const unreadCount = await Message.countDocuments({
                sender: otherUser._id,
                receiver: req.user.id,
                read: false
            });

            return {
                _id: match._id,
                user: otherUser,
                matchedAt: match.matchedAt,
                lastMessageAt: match.lastMessageAt,
                unreadCount
            };
        }));

        res.json(matches);

    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
};

// @desc    Get users who liked current user
// @route   GET /api/matches/liked-me
// @access  Private
const getWhoLikedMe = async (req, res) => {
    try {
        const currentUser = await User.findById(req.user.id);
        if (!currentUser) {
            return res.status(404).json({ message: 'User not found' });
        }

        const isSubscribed = currentUser.subscriptionType !== 'none' && 
                             currentUser.subscriptionEndDate && 
                             new Date(currentUser.subscriptionEndDate) > new Date();

        // Find users who have liked the current user
        // and are not already in current user's match list
        const likers = await User.find({
            'likes.userId': req.user.id,
            matches: { $nin: currentUser.matches || [] }
        }).select('name photos age gender bio likes');

        if (!isSubscribed) {
            // Mask the data for non-subscribed users
            const maskedLikers = likers.map(liker => ({
                _id: liker._id,
                name: 'Premium Member',
                photos: liker.photos && liker.photos.length > 0 ? [liker.photos[0]] : [],
                isMasked: true
            }));
            return res.json({ likers: maskedLikers, isSubscribed: false });
        }

        res.json({ likers, isSubscribed: true });
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ message: 'Server Error', error: err.message });
    }
};

// @desc    Trigger Profile Boost
// @route   POST /api/matches/boost
// @access  Private
const triggerBoost = async (req, res) => {
    try {
        const currentUser = await User.findById(req.user.id);
        const isPremium = currentUser.subscriptionType !== 'none' && new Date(currentUser.subscriptionEndDate) > new Date();

        if (!isPremium) {
            return res.status(403).json({ message: 'Boost is a premium feature' });
        }

        // Daily Reset for free boost (e.g., 1 per day for premium)
        const today = new Date().setHours(0, 0, 0, 0);
        if (new Date(currentUser.lastBoostReset).setHours(0, 0, 0, 0) < today) {
            currentUser.lastBoostReset = new Date();
            currentUser.boostUntil = new Date(Date.now() + 30 * 60 * 1000); // 30 mins
            await currentUser.save();
            return res.json({ success: true, boostUntil: currentUser.boostUntil });
        }

        res.status(400).json({ message: 'Regular boost used for today. Purchase more to continue!' });

    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
};

// @desc    Reset Feed (Clear all swipes, likes, dislikes)
// @route   POST /api/matches/reset-feed
// @access  Private
const resetFeed = async (req, res) => {
    try {
        const user = await User.findById(req.user.id);
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        user.likes = [];
        user.dislikes = [];
        user.swipeHistory = [];
        
        await user.save();

        res.json({ success: true, message: 'Feed reset successfully' });
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
};

// @desc    Undo Last Swipe (Rewind)
// @route   POST /api/matches/undo
// @access  Private
const undoSwipe = async (req, res) => {
    try {
        const currentUser = await User.findById(req.user.id);
        if (!currentUser) {
            return res.status(404).json({ message: 'User not found' });
        }

        const isPremium = currentUser.subscriptionType !== 'none' && new Date(currentUser.subscriptionEndDate) > new Date();
        if (!isPremium) {
            return res.status(403).json({ message: 'Rewind is a premium feature' });
        }

        if (currentUser.swipeHistory.length === 0) {
            return res.status(400).json({ message: 'No swipes to undo' });
        }

        const lastSwipe = currentUser.swipeHistory.pop();
        const { targetUserId, action } = lastSwipe;

        if (action === 'pass') {
            currentUser.dislikes = currentUser.dislikes.filter(id => id.toString() !== targetUserId.toString());
        } else if (action === 'like') {
            currentUser.likes = currentUser.likes.filter(l => 
                (l.userId && l.userId.toString() !== targetUserId.toString()) || (l.toString() !== targetUserId.toString())
            );
            
            // Also need to check if a Match was created and delete it
            const match = await Match.findOneAndDelete({
                $or: [
                    { user1: currentUser.id, user2: targetUserId },
                    { user1: targetUserId, user2: currentUser.id }
                ]
            });

            if (match) {
                // Remove match reference from current user
                currentUser.matches = currentUser.matches.filter(m => m.toString() !== match._id.toString());
                
                // Remove match reference from target user
                await User.findByIdAndUpdate(targetUserId, {
                    $pull: { matches: match._id }
                });
            }
        }

        await currentUser.save();
        res.json({ success: true, message: 'Rewind successful', swipedUserId: targetUserId });

    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
};

module.exports = { getFeed, swipe, getMatches, getWhoLikedMe, triggerBoost, resetFeed, undoSwipe };

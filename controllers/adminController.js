const User = require('../models/User');
const Match = require('../models/Match');
const Message = require('../models/Message');
const Report = require('../models/Report');

exports.getAllUsers = async (req, res) => {
    try {
        const users = await User.find({ role: 'user' }).select('-password');
        res.json(users);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
};

exports.deleteUser = async (req, res) => {
    try {
        await User.findByIdAndDelete(req.params.id);
        res.json({ message: 'User deleted' });
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
};

exports.toggleBlockUser = async (req, res) => {
    try {
        const user = await User.findById(req.params.id);
        if (!user) return res.status(404).json({ message: 'User not found' });

        user.isBlocked = !user.isBlocked;
        await user.save();

        res.json({ message: `User ${user.isBlocked ? 'blocked' : 'unblocked'} successfully`, isBlocked: user.isBlocked });
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
};

exports.getStats = async (req, res) => {
    try {
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const userCount = await User.countDocuments({ role: 'user' });
        const matchCount = await Match.countDocuments();
        const reportCount = await Report.countDocuments({ status: 'pending' });

        const newUsersToday = await User.countDocuments({
            role: 'user',
            createdAt: { $gte: today }
        });

        const matchesToday = await Match.countDocuments({
            createdAt: { $gte: today }
        });

        res.json({
            userCount,
            matchCount,
            reportCount,
            newUsersToday,
            matchesToday
        });
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
}

const Message = require('../models/Message');
const Match = require('../models/Match');

exports.getMessages = async (req, res) => {
    try {
        const { userId } = req.params;
        const currentUserId = req.user.id;

        const messages = await Message.find({
            $or: [
                { sender: currentUserId, receiver: userId },
                { sender: userId, receiver: currentUserId }
            ]
        }).sort({ timestamp: 1 });

        res.json(messages);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
};

exports.sendMessage = async (req, res) => {
    try {
        const { receiverId, message } = req.body;
        const senderId = req.user.id;

        const newMessage = new Message({
            sender: senderId,
            receiver: receiverId,
            message
        });

        await newMessage.save();

        // Update the corresponding match's lastMessageAt
        await Match.findOneAndUpdate(
            {
                $or: [
                    { user1: senderId, user2: receiverId },
                    { user1: receiverId, user2: senderId }
                ]
            },
            { lastMessageAt: Date.now() }
        );

        res.json(newMessage);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
};

exports.getUnreadMessages = async (req, res) => {
    try {
        const receiverId = req.user.id;
        const unreadMessages = await Message.find({ receiver: receiverId, read: false })
            .populate('sender', 'name photos')
            .sort({ timestamp: -1 });

        // Format to match the structure expected by frontend (with senderName, senderPhoto etc if needed)
        const formatted = unreadMessages.map(msg => ({
            _id: msg._id,
            sender: msg.sender._id,
            senderName: msg.sender.name,
            senderPhoto: msg.sender.photos?.[0],
            message: msg.message,
            timestamp: msg.timestamp
        }));

        res.json(formatted);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
};

exports.markMessagesAsRead = async (req, res) => {
    try {
        const { senderId } = req.params;
        const receiverId = req.user.id;

        await Message.updateMany(
            { sender: senderId, receiver: receiverId, read: false },
            { $set: { read: true } }
        );

        res.json({ message: 'Messages marked as read' });
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
};

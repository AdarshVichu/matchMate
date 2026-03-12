const mongoose = require('mongoose');

const matchSchema = new mongoose.Schema({
    user1: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    user2: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    matchedAt: { type: Date, default: Date.now },
    lastMessageAt: { type: Date, default: Date.now },
    messages: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Message' }] // Optional: embed active chat state or link to Message model
}, { timestamps: true });

module.exports = mongoose.model('Match', matchSchema);

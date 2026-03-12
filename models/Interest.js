const mongoose = require('mongoose');

const interestSchema = new mongoose.Schema({
    label: {
        type: String,
        required: true,
        unique: true,
        trim: true
    },
    options: [{
        type: String,
        required: true,
        trim: true
    }]
}, {
    timestamps: true
});

module.exports = mongoose.model('Interest', interestSchema);

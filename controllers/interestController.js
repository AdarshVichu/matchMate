const Interest = require('../models/Interest');

// @desc    Get all interest categories
// @route   GET /api/interests
// @access  Public
exports.getInterests = async (req, res) => {
    try {
        const interests = await Interest.find().sort({ label: 1 });
        res.json(interests);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
};

// @desc    Create an interest category
// @route   POST /api/interests
// @access  Private/Admin
exports.createInterest = async (req, res) => {
    const { label, options } = req.body;

    try {
        let interest = await Interest.findOne({ label });

        if (interest) {
            return res.status(400).json({ message: 'Category already exists' });
        }

        interest = new Interest({
            label,
            options
        });

        await interest.save();
        res.status(201).json(interest);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
};

// @desc    Update an interest category
// @route   PUT /api/interests/:id
// @access  Private/Admin
exports.updateInterest = async (req, res) => {
    const { label, options } = req.body;

    try {
        let interest = await Interest.findById(req.params.id);

        if (!interest) {
            return res.status(404).json({ message: 'Category not found' });
        }

        interest.label = label || interest.label;
        interest.options = options || interest.options;

        await interest.save();
        res.json(interest);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
};

// @desc    Delete an interest category
// @route   DELETE /api/interests/:id
// @access  Private/Admin
exports.deleteInterest = async (req, res) => {
    try {
        const interest = await Interest.findById(req.params.id);

        if (!interest) {
            return res.status(404).json({ message: 'Category not found' });
        }

        await interest.deleteOne();
        res.json({ message: 'Category removed' });
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
};

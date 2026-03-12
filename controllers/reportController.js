const Report = require('../models/Report');

exports.submitReport = async (req, res) => {
    try {
        const { targetUserId, type, reason, message } = req.body;
        const reporterId = req.user.id;

        const report = new Report({
            reporter: reporterId,
            targetUser: targetUserId,
            type,
            reason,
            message
        });

        await report.save();
        res.status(201).json({ message: 'Submitted successfully', report });
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
};

exports.getReports = async (req, res) => {
    try {
        const reports = await Report.find()
            .populate('reporter', 'name email')
            .populate('targetUser', 'name email')
            .sort({ createdAt: -1 });
        res.json(reports);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
};

exports.updateReportStatus = async (req, res) => {
    try {
        const { status } = req.body;
        const report = await Report.findByIdAndUpdate(
            req.params.id,
            { status },
            { returnDocument: 'after' }
        );
        res.json(report);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
};

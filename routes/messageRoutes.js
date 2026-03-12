const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const messageController = require('../controllers/messageController');

router.get('/unread/all', auth, messageController.getUnreadMessages);
router.get('/:userId', auth, messageController.getMessages);
router.post('/', auth, messageController.sendMessage);
router.put('/read/:senderId', auth, messageController.markMessagesAsRead);

module.exports = router;

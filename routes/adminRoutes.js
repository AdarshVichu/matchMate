const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const admin = require('../middleware/admin');
const adminController = require('../controllers/adminController');

router.get('/users', auth, admin, adminController.getAllUsers);
router.delete('/users/:id', auth, admin, adminController.deleteUser);
router.put('/users/:id/block', auth, admin, adminController.toggleBlockUser);
router.get('/stats', auth, admin, adminController.getStats);

module.exports = router;

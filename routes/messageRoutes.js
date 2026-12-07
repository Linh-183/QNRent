const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middleware/auth');
const messageController = require('../controllers/messageController');

router.use(requireAuth);
router.get('/', messageController.inbox);
router.post('/', messageController.sendMessage);
router.get('/api', messageController.apiMessages);
router.post('/api', messageController.apiSendMessage);
router.get('/stream', messageController.stream);

module.exports = router;

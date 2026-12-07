const express = require('express');
const router = express.Router();
const { requireRole } = require('../middleware/auth');
const adminController = require('../controllers/adminController');

router.use(requireRole('quantri'));

router.get('/', adminController.dashboard);
router.get('/landlords', adminController.landlords);
router.get('/categories', adminController.categories);
router.post('/categories', adminController.createCategory);
router.post('/categories/:id/delete', adminController.deleteCategory);
router.get('/content', adminController.content);
router.post('/content', adminController.createContent);
router.post('/content/:id/delete', adminController.deleteContent);
router.get('/analytics', adminController.analytics);
router.get('/settings', adminController.settings);
router.post('/settings', adminController.updateSettings);
router.get('/users', adminController.users);
router.post('/users/:id/verify', adminController.verifyLandlord);
router.post('/users/:id/toggle', adminController.toggleUserActive);
router.get('/rooms', adminController.rooms);
router.post('/rooms/:id/approval', adminController.updateRoomApproval);
router.get('/reports', adminController.reports);
router.post('/reports/:id', adminController.updateReportStatus);
router.get('/logs', adminController.logs);

module.exports = router;

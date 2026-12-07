const express = require('express');
const router = express.Router();
const { requireRole } = require('../middleware/auth');
const upload = require('../middleware/upload');
const tenantController = require('../controllers/tenantController');

router.use(requireRole('nguoithue'));

router.get('/', tenantController.dashboard);
router.get('/favorites', tenantController.favorites);
router.post('/favorites/:roomId', tenantController.toggleFavorite);
router.get('/bookings', tenantController.bookings);
router.post('/bookings/:roomId', tenantController.createBooking);
router.post('/bookings/:id/cancel', tenantController.cancelBooking);
router.post('/reserve/:roomId', tenantController.reserveRoom);
router.get('/contracts', tenantController.contracts);
router.post('/contracts/:id/sign', tenantController.signContract);
router.post('/contracts/:id/renew', tenantController.renewContract);
router.get('/invoices', tenantController.invoices);
router.post('/invoices/:id/pay', upload.single('receiptFile'), tenantController.payInvoice);
router.get('/maintenance', tenantController.maintenance);
router.post('/maintenance', tenantController.createMaintenance);
router.post('/reviews/:roomId', tenantController.createReview);
router.post('/reports/:roomId', tenantController.createReport);
router.post('/student-posts', tenantController.createStudentPost);
router.post('/student-posts/:id/close', tenantController.closeStudentPost);
router.get('/profile', tenantController.profile);
router.post('/profile', tenantController.updateProfile);

module.exports = router;

const express = require('express');
const router = express.Router();
const { requireRole } = require('../middleware/auth');
const upload = require('../middleware/upload');
const landlordController = require('../controllers/landlordController');

router.use(requireRole('chutro'));

const handleUpload = (mw, fallback) => (req, res, next) => {
  mw(req, res, (err) => {
    if (err) {
      req.session.flash = { type: 'error', message: err.message || 'Lỗi tải tệp lên.' };
      return res.redirect(req.get('Referer') || fallback);
    }
    next();
  });
};

router.get('/', landlordController.dashboard);
router.get('/posts', landlordController.posts);
router.get('/tenants', landlordController.tenants);
router.post('/tenants/records', landlordController.createTenantRecord);
router.post('/tenants/records/:id', landlordController.updateTenantRecord);
router.get('/profile', landlordController.profile);
router.get('/properties', landlordController.properties);
router.post('/properties', landlordController.createProperty);
router.get('/rooms', landlordController.rooms);
router.get('/rooms/export', landlordController.exportVacantRoomsCSV);
router.post('/rooms', handleUpload(upload.array('roomImages', 5), '/landlord/rooms'), landlordController.createRoom);
router.get('/rooms/:id/edit', landlordController.showEditRoom);
router.post('/rooms/:id/edit', handleUpload(upload.array('roomImages', 5), '/landlord/rooms'), landlordController.updateRoom);
router.post('/rooms/:id/clone', landlordController.cloneRoom);
router.post('/rooms/:id/toggle-status', landlordController.toggleRoomStatus);
router.post('/rooms/:id/delete', landlordController.deleteRoom);
router.post('/broadcast', landlordController.broadcastToTenants);
router.get('/bookings', landlordController.bookings);
router.post('/bookings/:id', landlordController.updateBookingStatus);
router.get('/contracts', landlordController.contracts);
router.post('/contracts', landlordController.createContract);
router.post('/contracts/:id/terminate', landlordController.terminateContract);
router.get('/invoices', landlordController.invoices);
router.get('/invoices/export', landlordController.exportInvoicesCSV);
router.post('/invoices', landlordController.createInvoice);
router.post('/invoices/:id/pay', landlordController.markInvoicePaid);
router.get('/maintenance', landlordController.maintenance);
router.post('/maintenance/:id', landlordController.updateMaintenance);
router.get('/settings', landlordController.settings);

module.exports = router;

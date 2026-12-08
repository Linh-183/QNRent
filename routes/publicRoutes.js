const express = require('express');
const router = express.Router();
const publicController = require('../controllers/publicController');
const tenantController = require('../controllers/tenantController');
const { requireAuth } = require('../middleware/auth');
const upload = require('../middleware/upload');

router.get('/', publicController.home);
router.get('/search', publicController.search);
router.get('/rooms/:id', publicController.roomDetail);
router.post('/rooms/:id/qa', requireAuth, publicController.askRoomQuestion);
router.get('/compare', publicController.compareRooms);
router.get('/student-posts', publicController.studentPosts);
router.post('/student-posts', requireAuth, tenantController.createStudentPost);
router.post('/student-posts/:id/close', requireAuth, tenantController.closeStudentPost);
router.get('/huongdanthue', publicController.guide);

const handleUpload = (mw, fallback) => (req, res, next) => {
  mw(req, res, (err) => {
    if (err) {
      req.session.flash = { type: 'error', message: err.message || 'Lỗi tải tệp lên.' };
      return res.redirect(req.get('Referer') || fallback);
    }
    next();
  });
};

router.get('/profile', requireAuth, publicController.showProfile);
router.post('/profile', requireAuth, handleUpload(upload.single('avatarFile'), '/profile'), publicController.updateProfile);

module.exports = router;

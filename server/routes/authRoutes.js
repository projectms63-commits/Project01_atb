const express = require('express');
const authCtrl = require('../controllers/authController');
const { requireAuth } = require('../middleware/auth');
const { requirePostgres } = require('../middleware/dbCheck');

const router = express.Router();
router.use(requirePostgres);

router.post('/register', authCtrl.register);
router.post('/login', authCtrl.login);
router.post('/logout', authCtrl.logout);
router.post('/forgot-password', authCtrl.forgotPassword);
router.post('/reset-password', authCtrl.resetPassword);

router.get('/me', requireAuth, authCtrl.getMe);
router.put('/profile', requireAuth, authCtrl.updateProfile);

router.get('/addresses', requireAuth, authCtrl.getAddresses);
router.post('/addresses', requireAuth, authCtrl.createAddress);
router.put('/addresses/:id', requireAuth, authCtrl.updateAddress);
router.patch('/addresses/:id/default', requireAuth, authCtrl.setDefaultAddress);
router.delete('/addresses/:id', requireAuth, authCtrl.deleteAddress);

router.get('/notifications', requireAuth, authCtrl.getNotifications);
router.patch('/notifications/read-all', requireAuth, authCtrl.markAllNotificationsRead);
router.patch('/notifications/:id/read', requireAuth, authCtrl.markNotificationRead);

module.exports = router;

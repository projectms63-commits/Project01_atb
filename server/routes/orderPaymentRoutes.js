const express = require('express');
const opCtrl = require('../controllers/orderPaymentController');
const { requireAuth } = require('../middleware/auth');
const { requirePostgres } = require('../middleware/dbCheck');

const router = express.Router();
const guard = [requirePostgres, requireAuth];

// Orders
router.post('/orders', ...guard, opCtrl.createOrder);
router.get('/orders/my-orders', ...guard, opCtrl.getMyOrders);
router.get('/orders/:id', ...guard, opCtrl.getOrderById);
router.patch('/orders/:id/cancel', ...guard, opCtrl.cancelMyOrder);

// Simulated Payments
router.post('/payments/simulate', ...guard, opCtrl.simulatePayment);
router.get('/payments/my-payments', ...guard, opCtrl.getMyPayments);
router.get('/payments/:id', ...guard, opCtrl.getPaymentById);

module.exports = router;

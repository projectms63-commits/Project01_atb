const express = require('express');
const adminCtrl = require('../controllers/adminController');
const productCtrl = require('../controllers/productController');
const opCtrl = require('../controllers/orderPaymentController');
const cdCtrl = require('../controllers/customDesignController');
const shipCtrl = require('../controllers/shippingController');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const { requirePostgres, requireMongo } = require('../middleware/dbCheck');
const { uploadProductImages } = require('../middleware/upload');

const router = express.Router();

// Server-side RBAC on EVERY admin route
router.use(requirePostgres, requireAuth, requireAdmin);

// Dashboard & Analytics
router.get('/dashboard', adminCtrl.getAdminDashboard);
router.get('/analytics', adminCtrl.getAdminAnalytics);
router.get('/customers', adminCtrl.getAdminCustomers);

// Product CRUD & Uploads
router.post('/upload', uploadProductImages.array('images', 6), productCtrl.uploadProductImage);
router.post('/products', productCtrl.createProduct);
router.put('/products/:id', productCtrl.updateProduct);
router.delete('/products/:id', productCtrl.deleteProduct);

// Category CRUD
router.post('/categories', productCtrl.createCategory);
router.put('/categories/:id', productCtrl.updateCategory);
router.delete('/categories/:id', productCtrl.deleteCategory);

// Inventory
router.get('/inventory', adminCtrl.getAdminInventory);
router.patch('/inventory/:id', adminCtrl.updateInventoryStock);

// Orders & Payments
router.get('/orders', opCtrl.getAdminOrders);
router.patch('/orders/:id/status', opCtrl.updateAdminOrderStatus);
router.get('/payments', opCtrl.getAdminPayments);

// Custom Designs (MongoDB + PG conversion)
router.get('/custom-designs', requireMongo, cdCtrl.getAdminCustomRequests);
router.patch('/custom-designs/:id', requireMongo, cdCtrl.updateAdminCustomRequest);
router.post('/custom-designs/:id/notes', requireMongo, cdCtrl.addProductionNote);
router.post('/custom-designs/:id/convert-to-order', requireMongo, cdCtrl.convertCustomRequestToOrder);

// Shipping Management (Karnataka Zones & Pincodes)
router.get('/shipping/zones', shipCtrl.getAdminShippingZones);
router.post('/shipping/zones', shipCtrl.createShippingZone);
router.put('/shipping/zones/:id', shipCtrl.updateShippingZone);
router.post('/shipping/pincodes', shipCtrl.createServiceablePincode);
router.post('/shipping/pincodes/bulk-import', shipCtrl.bulkImportPincodes);
router.put('/shipping/pincodes/:id', shipCtrl.updateServiceablePincode);
router.patch('/shipping/pincodes/:id/toggle', shipCtrl.toggleServiceablePincode);
router.delete('/shipping/pincodes/:id', shipCtrl.deleteServiceablePincode);
router.get('/shipping/audit', shipCtrl.getPincodeAuditLogs);

// Reviews, Coupons & Store Settings
router.get('/reviews', adminCtrl.getAdminReviews);
router.patch('/reviews/:id', adminCtrl.toggleReviewApproval);
router.delete('/reviews/:id', adminCtrl.deleteReview);

router.get('/coupons', adminCtrl.getAdminCoupons);
router.post('/coupons', adminCtrl.createCoupon);
router.delete('/coupons/:id', adminCtrl.deleteCoupon);

router.get('/settings', adminCtrl.getAdminSettings);
router.put('/settings', adminCtrl.updateAdminSettings);

module.exports = router;

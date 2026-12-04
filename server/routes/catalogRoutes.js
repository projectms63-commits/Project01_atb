const express = require('express');
const productCtrl = require('../controllers/productController');
const { requireAuth, optionalAuth } = require('../middleware/auth');
const { requirePostgres } = require('../middleware/dbCheck');

const router = express.Router();

router.get('/products', requirePostgres, optionalAuth, productCtrl.getProducts);
router.get('/products/:id', requirePostgres, productCtrl.getProductById);
router.post('/products/:id/reviews', requirePostgres, requireAuth, productCtrl.createProductReview);

router.get('/categories', requirePostgres, optionalAuth, productCtrl.getCategories);
router.get('/design-templates', productCtrl.getDesignTemplates);
router.get('/store-settings', requirePostgres, productCtrl.getPublicStoreSettings);
router.post('/newsletter', requirePostgres, productCtrl.subscribeNewsletter);

module.exports = router;

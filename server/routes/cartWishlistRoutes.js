const express = require('express');
const cwCtrl = require('../controllers/cartWishlistController');
const { requireAuth } = require('../middleware/auth');
const { requirePostgres } = require('../middleware/dbCheck');

const router = express.Router();
const guard = [requirePostgres, requireAuth];

// Cart
router.get('/cart', ...guard, cwCtrl.getCart);
router.post('/cart', ...guard, cwCtrl.addToCart);
router.post('/cart/apply-coupon', ...guard, cwCtrl.applyCoupon);
router.delete('/cart/coupon', ...guard, cwCtrl.removeCoupon);
router.put('/cart/:id', ...guard, cwCtrl.updateCartItem);
router.delete('/cart/:id', ...guard, cwCtrl.removeCartItem);

// Wishlist
router.get('/wishlist', ...guard, cwCtrl.getWishlist);
router.post('/wishlist/:productId', ...guard, cwCtrl.addToWishlist);
router.delete('/wishlist/:productId', ...guard, cwCtrl.removeFromWishlist);

module.exports = router;

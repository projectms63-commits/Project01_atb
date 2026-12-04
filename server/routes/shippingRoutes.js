const express = require('express');
const shipCtrl = require('../controllers/shippingController');
const { optionalAuth } = require('../middleware/auth');
const { requirePostgres } = require('../middleware/dbCheck');

const router = express.Router();
router.use(requirePostgres);

router.post('/validate', shipCtrl.validateShipping);
router.get('/lookup/:pincode', shipCtrl.lookupPincode);
router.get('/serviceable-pincodes', optionalAuth, shipCtrl.getServiceablePincodes);

module.exports = router;

const express = require('express');
const cdCtrl = require('../controllers/customDesignController');
const { requireAuth } = require('../middleware/auth');
const { requireMongo } = require('../middleware/dbCheck');
const { uploadCustomDesignImages } = require('../middleware/upload');

const router = express.Router();

router.post(
  '/upload-reference',
  requireAuth,
  uploadCustomDesignImages.single('image'),
  cdCtrl.uploadReferenceImage
);

router.use(requireMongo, requireAuth);

router.post('/', uploadCustomDesignImages.array('referenceImages', 4), cdCtrl.createCustomDesignRequest);
router.get('/my-requests', cdCtrl.getMyCustomRequests);
router.get('/:id', cdCtrl.getCustomRequestById);
router.patch('/:id/respond', cdCtrl.respondToQuotation);
router.post('/:id/messages', cdCtrl.addCustomRequestMessage);

module.exports = router;

const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
const { cloudinary, isCloudinaryConfigured } = require('../config/cloudinary');
const { AppError } = require('./errorHandler');

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

const ALLOWED_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp']);

function createUploadMiddleware(subfolder = 'products') {
  const uploadDir = path.resolve(__dirname, '../uploads', subfolder);
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }

  const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadDir),
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      cb(null, `${Date.now()}-${uuidv4().slice(0, 8)}${ext}`);
    },
  });

  const fileFilter = (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!ALLOWED_MIME_TYPES.has(file.mimetype) || !ALLOWED_EXTENSIONS.has(ext)) {
      return cb(new AppError('Only JPG, PNG, and WEBP image files are allowed.', 400));
    }
    cb(null, true);
  };

  return multer({
    storage,
    fileFilter,
    limits: {
      fileSize: 5 * 1024 * 1024, // 5 MB
      files: 6,
    },
  });
}

async function resolveUploadedImageUrl(file, subfolder = 'products') {
  if (!file) return null;
  if (isCloudinaryConfigured) {
    try {
      const result = await cloudinary.uploader.upload(file.path, {
        folder: `architha/${subfolder}`,
        resource_type: 'image',
        transformation: [{ quality: 'auto', fetch_format: 'auto' }],
      });
      // Remove local temp file after successful Cloudinary upload
      fs.unlink(file.path, () => {});
      return result.secure_url;
    } catch {
      // Fallback safely to local static upload path if Cloudinary call fails
    }
  }
  return `/uploads/${subfolder}/${file.filename}`;
}

module.exports = {
  uploadProductImages: createUploadMiddleware('products'),
  uploadCustomDesignImages: createUploadMiddleware('custom-designs'),
  resolveUploadedImageUrl,
};

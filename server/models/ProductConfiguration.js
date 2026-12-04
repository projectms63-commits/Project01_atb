const mongoose = require('mongoose');

const productConfigurationSchema = new mongoose.Schema(
  {
    configCode: { type: String, required: true, unique: true, index: true },
    userId: { type: String, required: true, index: true }, // PostgreSQL User UUID
    productId: { type: String, required: true, index: true }, // PostgreSQL Product UUID
    productSku: { type: String, required: true },
    threadColors: {
      primary: { type: String, required: true },
      secondary: { type: String, default: '' },
      accent: { type: String, default: '' },
    },
    bangleSize: { type: String, required: true }, // e.g., "2.4" or "CUSTOM"
    customMeasurementMm: { type: Number, min: 45, max: 85, default: null },
    stoneSelection: { type: String, default: 'None' },
    beadSelection: { type: String, default: 'Gold Seed Beads' },
    decorativeElements: [{ type: String }],
    designPattern: { type: String, default: 'Classic Silk Wrap' },
    bangleCount: { type: Number, min: 1, max: 48, default: 4 },
    preferredCombination: { type: String, default: '' },
    personalizedInstructions: { type: String, maxlength: 1000, default: '' },
    referenceImageUrl: { type: String, default: '' },
    estimatedExtraPrice: { type: Number, min: 0, default: 0 },
    linkedOrderId: { type: String, default: null, index: true },
    previewDisclaimerAccepted: { type: Boolean, default: true },
  },
  {
    timestamps: true,
    collection: 'ProductConfigurations',
  }
);

module.exports = mongoose.model('ProductConfiguration', productConfigurationSchema);

const mongoose = require('mongoose');

const designTemplateSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true },
    categorySlug: { type: String, required: true, index: true },
    description: { type: String, required: true },
    basePriceInr: { type: Number, required: true, min: 100 },
    defaultBangleCount: { type: Number, default: 6 },
    suggestedColors: [
      {
        name: String,
        hex: String,
      },
    ],
    stoneOptions: [
      {
        name: String,
        extraPrice: Number,
      },
    ],
    beadOptions: [
      {
        name: String,
        extraPrice: Number,
      },
    ],
    decorativeElements: [
      {
        name: String,
        extraPrice: Number,
      },
    ],
    designPatterns: [
      {
        name: String,
        extraPrice: Number,
      },
    ],
    estimatedDays: { type: Number, default: 5 },
    previewStyle: { type: String, default: 'heritage-kundan' },
    isActive: { type: Boolean, default: true },
  },
  {
    timestamps: true,
    collection: 'DesignTemplates',
  }
);

module.exports = mongoose.model('DesignTemplate', designTemplateSchema);

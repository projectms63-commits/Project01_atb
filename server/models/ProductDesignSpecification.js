const mongoose = require('mongoose');

const productDesignSpecificationSchema = new mongoose.Schema(
  {
    productId: { type: String, required: true, unique: true, index: true }, // PostgreSQL Product UUID
    productSku: { type: String, required: true, index: true },
    silkGrade: { type: String, default: 'Premium Mulberry Art Silk Thread' },
    baseMaterial: { type: String, default: 'Lightweight Durable Acrylic Base' },
    wrappingTechnique: { type: String, default: 'Hand-spun Tension Silk Wrapping' },
    embellishmentDetails: { type: String, default: '' },
    craftsmanshipHours: { type: Number, default: 4 },
    artisanNotes: { type: String, default: '' },
    careInstructions: [{ type: String }],
    occasionTags: [{ type: String }],
    customizationMatrix: {
      allowColorChoice: { type: Boolean, default: true },
      allowCustomMeasurement: { type: Boolean, default: true },
      allowStoneChoice: { type: Boolean, default: true },
      allowBeadChoice: { type: Boolean, default: true },
      allowDecorativeElements: { type: Boolean, default: true },
      allowReferenceUpload: { type: Boolean, default: true },
      availablePatterns: [{ type: String }],
      availableStones: [{ name: String, extraPrice: Number }],
      availableBeads: [{ name: String, extraPrice: Number }],
      availableDecorations: [{ name: String, extraPrice: Number }],
      bangleCountOptions: [{ type: Number }],
    },
  },
  {
    timestamps: true,
    collection: 'ProductDesignSpecifications',
  }
);

module.exports = mongoose.model('ProductDesignSpecification', productDesignSpecificationSchema);

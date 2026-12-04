const mongoose = require('mongoose');

const CUSTOM_ORDER_STATUSES = [
  'SUBMITTED',
  'UNDER_REVIEW',
  'QUOTATION_PREPARED',
  'QUOTATION_SENT',
  'CUSTOMER_APPROVED',
  'CUSTOMER_REJECTED',
  'PAYMENT_PENDING',
  'IN_PRODUCTION',
  'QUALITY_CHECK',
  'COMPLETED',
  'DISPATCHED',
  'DELIVERED',
  'CANCELLED',
];

const statusHistorySchema = new mongoose.Schema(
  {
    status: { type: String, enum: CUSTOM_ORDER_STATUSES, required: true },
    note: { type: String, default: '' },
    updatedBy: { type: String, default: 'System' },
    updatedByRole: { type: String, enum: ['CUSTOMER', 'ADMIN', 'SYSTEM'], default: 'SYSTEM' },
    timestamp: { type: Date, default: Date.now },
  },
  { _id: false }
);

const messageSchema = new mongoose.Schema(
  {
    senderRole: { type: String, enum: ['CUSTOMER', 'ADMIN'], required: true },
    senderName: { type: String, required: true },
    message: { type: String, required: true, maxlength: 2000 },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const quotationSchema = new mongoose.Schema(
  {
    unitPrice: { type: Number, min: 0 },
    quantity: { type: Number, min: 1 },
    customizationFee: { type: Number, min: 0, default: 0 },
    estimatedShipping: { type: Number, min: 0, default: 0 },
    totalAmount: { type: Number, min: 0 },
    productionDays: { type: Number, min: 1, default: 7 },
    validUntil: { type: Date },
    notes: { type: String, default: '' },
    preparedAt: { type: Date },
    sentAt: { type: Date },
    customerResponseAt: { type: Date },
    rejectionReason: { type: String, default: '' },
  },
  { _id: false }
);

const customDesignRequestSchema = new mongoose.Schema(
  {
    requestCode: { type: String, required: true, unique: true, index: true },
    userId: { type: String, required: true, index: true }, // PostgreSQL User UUID
    customerName: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    phone: { type: String, required: true, trim: true },
    productCategory: { type: String, required: true },
    preferredColors: [{ type: String }],
    bangleSize: { type: String, required: true },
    customMeasurementMm: { type: Number, min: 45, max: 85, default: null },
    designDescription: { type: String, required: true, maxlength: 2500 },
    stonePreferences: { type: String, default: '' },
    beadPreferences: { type: String, default: '' },
    budgetInr: { type: Number, min: 200, required: true },
    quantity: { type: Number, min: 1, max: 100, default: 1 },
    requiredDate: { type: Date },
    referenceImages: [{ type: String }],
    additionalInstructions: { type: String, maxlength: 1500, default: '' },
    status: {
      type: String,
      enum: CUSTOM_ORDER_STATUSES,
      default: 'SUBMITTED',
      index: true,
    },
    quotation: { type: quotationSchema, default: null },
    statusHistory: [statusHistorySchema],
    customerMessages: [messageSchema],
    linkedOrderId: { type: String, default: null, index: true }, // PostgreSQL Order UUID
    linkedOrderNumber: { type: String, default: null },
    reconciliationPending: { type: Boolean, default: false },
  },
  {
    timestamps: true,
    collection: 'CustomDesignRequests',
  }
);

customDesignRequestSchema.index({ createdAt: -1 });

module.exports = {
  CustomDesignRequest: mongoose.model('CustomDesignRequest', customDesignRequestSchema),
  CUSTOM_ORDER_STATUSES,
};

const mongoose = require('mongoose');

const customProductionNoteSchema = new mongoose.Schema(
  {
    customRequestId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'CustomDesignRequest',
      required: true,
      index: true,
    },
    linkedOrderId: { type: String, default: null, index: true }, // PostgreSQL Order UUID
    stage: { type: String, default: 'PRODUCTION' },
    artisanAssigned: { type: String, default: 'Bengaluru Studio Team' },
    note: { type: String, required: true, maxlength: 2000 },
    materialsUsed: [{ type: String }],
    qualityCheckPassed: { type: Boolean, default: false },
    createdByAdminId: { type: String, required: true }, // PostgreSQL Admin User UUID
    createdByAdminName: { type: String, required: true },
  },
  {
    timestamps: true,
    collection: 'CustomProductionNotes',
  }
);

module.exports = mongoose.model('CustomProductionNote', customProductionNoteSchema);

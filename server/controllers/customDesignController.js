const crypto = require('crypto');
const { prisma } = require('../config/postgres');
const { CustomDesignRequest, CUSTOM_ORDER_STATUSES } = require('../models/CustomDesignRequest');
const CustomProductionNote = require('../models/CustomProductionNote');
const { AppError, asyncHandler } = require('../middleware/errorHandler');
const { customDesignRequestSchema } = require('../validators/schemas');
const { resolveUploadedImageUrl } = require('../middleware/upload');
const {
  notifyCustomRequestSubmitted,
  notifyQuotationSent,
  createNotification,
} = require('../services/emailService');
const { generateOrderNumber } = require('../services/orderService');

function generateRequestCode() {
  const year = new Date().getFullYear();
  return `ARC-CUST-${year}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
}

// POST /api/custom-designs (supports JSON or multipart/form-data with reference images)
const createCustomDesignRequest = asyncHandler(async (req, res) => {
  // Parse fields gracefully when coming from multipart/form-data
  const body = { ...req.body };
  if (typeof body.preferredColors === 'string') {
    try {
      body.preferredColors = JSON.parse(body.preferredColors);
    } catch {
      body.preferredColors = body.preferredColors
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean);
    }
  }
  if (body.budgetInr !== undefined) body.budgetInr = Number(body.budgetInr);
  if (body.quantity !== undefined) body.quantity = Number(body.quantity);
  if (body.customMeasurementMm) {
    body.customMeasurementMm = Number(body.customMeasurementMm);
  } else {
    body.customMeasurementMm = null;
  }

  let referenceImages = Array.isArray(body.referenceImages) ? body.referenceImages : [];
  if (req.files && req.files.length > 0) {
    for (const file of req.files) {
      const url = await resolveUploadedImageUrl(file, 'custom-designs');
      if (url) referenceImages.push(url);
    }
  }
  body.referenceImages = referenceImages;

  const data = customDesignRequestSchema.parse(body);
  const requestCode = generateRequestCode();

  const created = await CustomDesignRequest.create({
    requestCode,
    userId: req.user.id,
    customerName: data.customerName,
    email: data.email,
    phone: data.phone,
    productCategory: data.productCategory,
    preferredColors: data.preferredColors,
    bangleSize: data.bangleSize,
    customMeasurementMm: data.customMeasurementMm || null,
    designDescription: data.designDescription,
    stonePreferences: data.stonePreferences,
    beadPreferences: data.beadPreferences,
    budgetInr: data.budgetInr,
    quantity: data.quantity,
    requiredDate: data.requiredDate ? new Date(data.requiredDate) : null,
    referenceImages: data.referenceImages,
    additionalInstructions: data.additionalInstructions,
    status: 'SUBMITTED',
    statusHistory: [
      {
        status: 'SUBMITTED',
        note: 'Custom bangle design request submitted by customer.',
        updatedBy: req.user.name,
        updatedByRole: 'CUSTOMER',
      },
    ],
  });

  notifyCustomRequestSubmitted(req.user, created).catch(() => {});

  res.status(201).json({
    success: true,
    message: `Custom design request ${requestCode} submitted! Our Bengaluru studio will review it shortly.`,
    request: created,
  });
});

// POST /api/custom-designs/upload-reference (standalone reference image upload for product customizer)
const uploadReferenceImage = asyncHandler(async (req, res) => {
  const file = req.file || (req.files && req.files[0]);
  if (!file) throw new AppError('Please attach an image file.', 400);
  const url = await resolveUploadedImageUrl(file, 'custom-designs');
  res.status(201).json({ success: true, url });
});

// GET /api/custom-designs/my-requests
const getMyCustomRequests = asyncHandler(async (req, res) => {
  const requests = await CustomDesignRequest.find({ userId: req.user.id })
    .sort({ createdAt: -1 })
    .lean();
  res.json({ success: true, requests });
});

// GET /api/custom-designs/:id
const getCustomRequestById = asyncHandler(async (req, res) => {
  const request = await CustomDesignRequest.findById(req.params.id).lean();
  if (!request) throw new AppError('Custom design request not found.', 404);
  if (request.userId !== req.user.id && req.user.role !== 'ADMIN') {
    throw new AppError('Forbidden.', 403);
  }

  let productionNotes = [];
  if (req.user.role === 'ADMIN') {
    productionNotes = await CustomProductionNote.find({ customRequestId: request._id })
      .sort({ createdAt: -1 })
      .lean();
  }

  res.json({ success: true, request, productionNotes });
});

// PATCH /api/custom-designs/:id/respond (Customer approves or rejects quotation)
const respondToQuotation = asyncHandler(async (req, res) => {
  const { action, rejectionReason = '' } = req.body;
  if (!['APPROVE', 'REJECT'].includes(action)) {
    throw new AppError('Action must be APPROVE or REJECT.', 400);
  }

  const request = await CustomDesignRequest.findOne({
    _id: req.params.id,
    userId: req.user.id,
  });
  if (!request) throw new AppError('Custom design request not found.', 404);
  if (!['QUOTATION_SENT', 'QUOTATION_PREPARED'].includes(request.status) || !request.quotation) {
    throw new AppError('No active quotation awaiting your response.', 400);
  }

  if (action === 'APPROVE') {
    request.status = 'CUSTOMER_APPROVED';
    request.quotation.customerResponseAt = new Date();
    request.statusHistory.push({
      status: 'CUSTOMER_APPROVED',
      note: 'Customer approved the quotation.',
      updatedBy: req.user.name,
      updatedByRole: 'CUSTOMER',
    });
    // Immediately ready for payment
    request.status = 'PAYMENT_PENDING';
    request.statusHistory.push({
      status: 'PAYMENT_PENDING',
      note: 'Awaiting customer payment to begin bespoke handcrafting.',
      updatedBy: 'System',
      updatedByRole: 'SYSTEM',
    });
  } else {
    request.status = 'CUSTOMER_REJECTED';
    request.quotation.customerResponseAt = new Date();
    request.quotation.rejectionReason = String(rejectionReason).trim();
    request.statusHistory.push({
      status: 'CUSTOMER_REJECTED',
      note: rejectionReason ? `Customer declined quotation: ${rejectionReason}` : 'Customer declined the quotation.',
      updatedBy: req.user.name,
      updatedByRole: 'CUSTOMER',
    });
  }

  await request.save();
  res.json({
    success: true,
    message:
      action === 'APPROVE'
        ? 'Quotation approved! You can now complete payment to begin crafting.'
        : 'Quotation response recorded. Our studio will reach out if you wish to revise.',
    request,
  });
});

// POST /api/custom-designs/:id/messages
const addCustomRequestMessage = asyncHandler(async (req, res) => {
  const message = String(req.body.message || '').trim();
  if (!message) throw new AppError('Message cannot be empty.', 400);

  const request = await CustomDesignRequest.findById(req.params.id);
  if (!request) throw new AppError('Custom design request not found.', 404);
  if (request.userId !== req.user.id && req.user.role !== 'ADMIN') {
    throw new AppError('Forbidden.', 403);
  }

  request.customerMessages.push({
    senderRole: req.user.role === 'ADMIN' ? 'ADMIN' : 'CUSTOMER',
    senderName: req.user.name,
    message,
  });
  await request.save();

  if (req.user.role === 'ADMIN') {
    createNotification({
      userId: request.userId,
      title: `New message on ${request.requestCode}`,
      message: message.slice(0, 140),
      type: 'CUSTOM_DESIGN',
      link: '/account/custom-requests',
    }).catch(() => {});
  }

  res.status(201).json({ success: true, messages: request.customerMessages });
});

// ================= ADMIN CUSTOM DESIGN MANAGEMENT =================

const getAdminCustomRequests = asyncHandler(async (req, res) => {
  const { status, search } = req.query;
  const filter = {};
  if (status) filter.status = String(status);
  if (search) {
    const rx = new RegExp(String(search).trim(), 'i');
    filter.$or = [{ requestCode: rx }, { customerName: rx }, { email: rx }, { productCategory: rx }];
  }
  const requests = await CustomDesignRequest.find(filter).sort({ createdAt: -1 }).lean();
  res.json({ success: true, requests, statuses: CUSTOM_ORDER_STATUSES });
});

// PATCH /api/admin/custom-designs/:id (prepare/send quotation or update status)
const updateAdminCustomRequest = asyncHandler(async (req, res) => {
  const { status, statusNote, quotation, sendQuotation } = req.body;
  const request = await CustomDesignRequest.findById(req.params.id);
  if (!request) throw new AppError('Custom design request not found.', 404);

  if (quotation) {
    const unitPrice = Number(quotation.unitPrice);
    const quantity = Number(quotation.quantity || request.quantity || 1);
    const customizationFee = Number(quotation.customizationFee || 0);
    const estimatedShipping = Number(quotation.estimatedShipping || 0);
    if (Number.isNaN(unitPrice) || unitPrice <= 0) {
      throw new AppError('Quotation unit price must be a positive INR amount.', 400);
    }
    const totalAmount = unitPrice * quantity + customizationFee + estimatedShipping;

    request.quotation = {
      unitPrice,
      quantity,
      customizationFee,
      estimatedShipping,
      totalAmount,
      productionDays: Number(quotation.productionDays) || 7,
      validUntil: quotation.validUntil
        ? new Date(quotation.validUntil)
        : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      notes: quotation.notes || '',
      preparedAt: new Date(),
      sentAt: sendQuotation ? new Date() : request.quotation?.sentAt || null,
    };

    const nextStatus = sendQuotation ? 'QUOTATION_SENT' : 'QUOTATION_PREPARED';
    request.status = nextStatus;
    request.statusHistory.push({
      status: nextStatus,
      note:
        statusNote ||
        (sendQuotation
          ? `Quotation of ₹${totalAmount} sent to customer.`
          : `Quotation of ₹${totalAmount} prepared.`),
      updatedBy: req.user.name,
      updatedByRole: 'ADMIN',
    });

    if (sendQuotation) {
      notifyQuotationSent(request).catch(() => {});
    }
  } else if (status) {
    if (!CUSTOM_ORDER_STATUSES.includes(status)) {
      throw new AppError('Invalid custom order status.', 400);
    }
    request.status = status;
    request.statusHistory.push({
      status,
      note: statusNote || `Status updated to ${status.replace(/_/g, ' ')}.`,
      updatedBy: req.user.name,
      updatedByRole: 'ADMIN',
    });

    createNotification({
      userId: request.userId,
      title: `Custom Request ${request.requestCode} — ${status.replace(/_/g, ' ')}`,
      message: statusNote || `Your custom bangle request is now ${status.replace(/_/g, ' ')}.`,
      type: 'CUSTOM_DESIGN',
      link: '/account/custom-requests',
    }).catch(() => {});
  }

  await request.save();
  res.json({ success: true, message: 'Custom design request updated.', request });
});

// POST /api/admin/custom-designs/:id/notes
const addProductionNote = asyncHandler(async (req, res) => {
  const { stage, artisanAssigned, note, materialsUsed = [], qualityCheckPassed = false } = req.body;
  if (!note || !String(note).trim()) {
    throw new AppError('Production note text is required.', 400);
  }
  const request = await CustomDesignRequest.findById(req.params.id);
  if (!request) throw new AppError('Custom design request not found.', 404);

  const createdNote = await CustomProductionNote.create({
    customRequestId: request._id,
    linkedOrderId: request.linkedOrderId || null,
    stage: stage || request.status,
    artisanAssigned: artisanAssigned || 'Bengaluru Studio Team',
    note: String(note).trim(),
    materialsUsed: Array.isArray(materialsUsed) ? materialsUsed : [],
    qualityCheckPassed: Boolean(qualityCheckPassed),
    createdByAdminId: req.user.id,
    createdByAdminName: req.user.name,
  });

  res.status(201).json({ success: true, message: 'Internal production note added.', note: createdNote });
});

// POST /api/admin/custom-designs/:id/convert-to-order (Admin converts approved request to PostgreSQL order)
const convertCustomRequestToOrder = asyncHandler(async (req, res) => {
  const request = await CustomDesignRequest.findById(req.params.id);
  if (!request) throw new AppError('Custom design request not found.', 404);
  if (request.linkedOrderId) {
    throw new AppError(`This request is already linked to order ${request.linkedOrderNumber}.`, 400);
  }
  if (!request.quotation || !request.quotation.totalAmount) {
    throw new AppError('Prepare and approve a quotation before converting to an order.', 400);
  }

  const user = await prisma.user.findUnique({
    where: { id: request.userId },
    include: { addresses: { orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }] } },
  });
  if (!user) throw new AppError('Customer account not found in PostgreSQL.', 404);

  const defaultAddr = user.addresses[0] || {
    fullName: request.customerName,
    phone: request.phone,
    houseFlat: 'To be confirmed with customer',
    street: 'Karnataka Delivery',
    area: 'Bengaluru',
    city: 'Bengaluru',
    district: 'Bengaluru Urban',
    state: 'Karnataka',
    country: 'India',
    pincode: '560001',
  };

  const orderNumber = generateOrderNumber();
  const subtotal =
    request.quotation.unitPrice * request.quotation.quantity +
    (request.quotation.customizationFee || 0);
  const shippingFee = request.quotation.estimatedShipping || 0;
  const totalAmount = subtotal + shippingFee;

  const order = await prisma.order.create({
    data: {
      orderNumber,
      userId: user.id,
      addressId: defaultAddr.id || null,
      addressSnapshot: defaultAddr,
      subtotal,
      discountAmount: 0,
      shippingFee,
      taxAmount: 0,
      totalAmount,
      status: 'IN_PRODUCTION',
      paymentStatus: 'PENDING',
      paymentMethod: 'COD',
      customRequestMongoId: String(request._id),
      hasCustomItems: true,
      estimatedDelivery: `Estimated ${request.quotation.productionDays || 7} crafting days + 2–4 delivery days in Karnataka`,
      statusHistory: {
        create: [
          {
            previousStatus: null,
            newStatus: 'ORDER_PLACED',
            remarks: `Order created from custom design request ${request.requestCode}.`,
            updatedBy: req.user.name,
            updatedByRole: 'ADMIN',
          },
          {
            previousStatus: 'ORDER_PLACED',
            newStatus: 'IN_PRODUCTION',
            remarks: 'Assigned to Bengaluru studio artisans for bespoke crafting.',
            updatedBy: req.user.name,
            updatedByRole: 'ADMIN',
          },
        ],
      },
      items: {
        create: [
          {
            productId: null,
            productNameSnapshot: `Custom Bangle Design (${request.requestCode})`,
            skuSnapshot: request.requestCode,
            imageSnapshot: request.referenceImages?.[0] || '/images/categories/custom-designs.jpg',
            size: request.bangleSize,
            quantity: request.quantity || 1,
            unitPrice: request.quotation.unitPrice,
            extraPrice: request.quotation.customizationFee || 0,
            lineTotal: subtotal,
            productType: 'CUSTOMISED',
            customConfigMongoId: String(request._id),
            customizationSnapshot: {
              preferredColors: request.preferredColors,
              stonePreferences: request.stonePreferences,
              beadPreferences: request.beadPreferences,
              designDescription: request.designDescription,
            },
          },
        ],
      },
    },
    include: { items: true },
  });

  request.linkedOrderId = order.id;
  request.linkedOrderNumber = order.orderNumber;
  request.status = 'IN_PRODUCTION';
  request.statusHistory.push({
    status: 'IN_PRODUCTION',
    note: `Converted to Order ${order.orderNumber} by admin ${req.user.name}.`,
    updatedBy: req.user.name,
    updatedByRole: 'ADMIN',
  });
  await request.save();

  createNotification({
    userId: user.id,
    title: `Custom Request Converted to Order ${order.orderNumber}`,
    message: 'Your bespoke bangle order is now in production!',
    type: 'ORDER',
    link: '/account/orders',
  }).catch(() => {});

  res.status(201).json({
    success: true,
    message: `Converted to Order ${order.orderNumber}.`,
    order,
    request,
  });
});

module.exports = {
  createCustomDesignRequest,
  uploadReferenceImage,
  getMyCustomRequests,
  getCustomRequestById,
  respondToQuotation,
  addCustomRequestMessage,
  getAdminCustomRequests,
  updateAdminCustomRequest,
  addProductionNote,
  convertCustomRequestToOrder,
};

const { sendMail } = require('../config/mailer');
const { prisma } = require('../config/postgres');
const env = require('../config/env');
const templates = require('../utils/emailTemplates');
const logger = require('../utils/logger');

async function createNotification({ userId, title, message, type = 'SYSTEM', link = null }) {
  try {
    if (!userId) return null;
    return await prisma.notification.create({
      data: { userId, title, message, type, link },
    });
  } catch (err) {
    logger.warn('Failed to create in-app notification', { message: err.message });
    return null;
  }
}

async function notifyRegistration(user) {
  await createNotification({
    userId: user.id,
    title: 'Welcome to ARCHITHA',
    message: 'Explore handmade South Indian thread bangles delivered across Karnataka.',
    type: 'SYSTEM',
    link: '/shop',
  });
  return sendMail({
    to: user.email,
    subject: 'Welcome to ARCHITHA Thread Bangles',
    html: templates.welcomeTemplate({ name: user.name }),
  });
}

async function notifyOrderConfirmed(user, order, items) {
  const trackingUrl = `${env.clientUrl}/account/orders/${order.id}`;
  await createNotification({
    userId: user.id,
    title: `Order ${order.orderNumber} Confirmed`,
    message: `Your order of ₹${order.totalAmount} has been placed and confirmed.`,
    type: 'ORDER',
    link: `/account/orders/${order.id}`,
  });
  return sendMail({
    to: user.email,
    subject: `Order Confirmed — ${order.orderNumber} | ARCHITHA`,
    html: templates.orderConfirmationTemplate({
      name: user.name,
      orderNumber: order.orderNumber,
      orderId: order.id,
      totalAmount: order.totalAmount,
      paymentMethod: order.paymentMethod,
      paymentStatus: order.paymentStatus,
      items,
      address: order.addressSnapshot,
      trackingUrl,
    }),
  });
}

async function notifyPaymentResult(user, payment, orderNumber = null) {
  await createNotification({
    userId: user.id,
    title: `Payment ${payment.status}`,
    message: `Transaction ${payment.transactionId} for ₹${payment.amount} is ${payment.status}.`,
    type: 'PAYMENT',
    link: '/account/orders',
  });
  return sendMail({
    to: user.email,
    subject: `Payment ${payment.status} — ARCHITHA Thread Bangles`,
    html: templates.paymentResultTemplate({
      name: user.name,
      orderNumber,
      transactionId: payment.transactionId,
      status: payment.status,
      amount: payment.amount,
      method: payment.method,
    }),
  });
}

async function notifyCustomRequestSubmitted(user, request) {
  await createNotification({
    userId: user.id,
    title: `Custom Design ${request.requestCode} Submitted`,
    message: 'Our Bengaluru studio is reviewing your bespoke design request.',
    type: 'CUSTOM_DESIGN',
    link: '/account/custom-requests',
  });
  return sendMail({
    to: request.email,
    subject: `Custom Design Request Received — ${request.requestCode} | ARCHITHA`,
    html: templates.customRequestSubmittedTemplate({
      name: request.customerName,
      requestCode: request.requestCode,
      category: request.productCategory,
      bangleSize: request.bangleSize,
      budgetInr: request.budgetInr,
    }),
  });
}

async function notifyQuotationSent(request) {
  await createNotification({
    userId: request.userId,
    title: `Quotation Ready — ${request.requestCode}`,
    message: `A quotation of ₹${request.quotation?.totalAmount} is ready for your approval.`,
    type: 'CUSTOM_DESIGN',
    link: '/account/custom-requests',
  });
  return sendMail({
    to: request.email,
    subject: `Quotation Ready — ${request.requestCode} | ARCHITHA`,
    html: templates.quotationSentTemplate({
      name: request.customerName,
      requestCode: request.requestCode,
      quotation: request.quotation,
    }),
  });
}

async function notifyOrderStatusUpdated(user, order, remarks = '') {
  const trackingUrl = `${env.clientUrl}/account/orders/${order.id}`;
  await createNotification({
    userId: user.id,
    title: `Order ${order.orderNumber} — ${order.status.replace(/_/g, ' ')}`,
    message: remarks
      ? remarks
      : order.trackingNumber
      ? `Shipped via ${order.dispatchCourier || 'Courier'} (Tracking: ${order.trackingNumber}).`
      : `Your order status has been updated to ${order.status.replace(/_/g, ' ')}.`,
    type: 'ORDER',
    link: `/account/orders/${order.id}`,
  });
  return sendMail({
    to: user.email,
    subject: `Order ${order.status.replace(/_/g, ' ')} — ${order.orderNumber} | ARCHITHA`,
    html: templates.orderStatusUpdateTemplate({
      name: user.name,
      orderNumber: order.orderNumber,
      status: order.status,
      remarks,
      trackingNumber: order.trackingNumber,
      dispatchCourier: order.dispatchCourier,
      trackingUrl,
    }),
  });
}

module.exports = {
  createNotification,
  notifyRegistration,
  notifyOrderConfirmed,
  notifyPaymentResult,
  notifyCustomRequestSubmitted,
  notifyQuotationSent,
  notifyOrderStatusUpdated,
};

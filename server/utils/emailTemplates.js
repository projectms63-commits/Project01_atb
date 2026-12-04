function wrapLayout(title, bodyHtml) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${title}</title>
</head>
<body style="margin:0;padding:0;background-color:#F8F3EA;font-family:'Poppins',Arial,sans-serif;color:#332C38;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="background-color:#FFFEFC;border:1px solid #E7D8C5;border-radius:16px;overflow:hidden;">
          <tr>
            <td style="background-color:#9277B7;padding:28px 32px;text-align:center;">
              <h1 style="margin:0;font-family:'Playfair Display',Georgia,serif;color:#FFFEFC;font-size:28px;letter-spacing:4px;font-weight:600;">ARCHITHA</h1>
              <p style="margin:6px 0 0;color:#F8F3EA;font-size:12px;letter-spacing:2px;text-transform:uppercase;">South Indian Handmade Thread Bangles</p>
            </td>
          </tr>
          <tr>
            <td style="padding:32px;">
              ${bodyHtml}
            </td>
          </tr>
          <tr>
            <td style="background-color:#F8F3EA;border-top:1px solid #E7D8C5;padding:20px 32px;text-align:center;font-size:12px;color:#887F8E;">
              <p style="margin:0 0 6px;color:#332C38;font-weight:600;">ARCHITHA THREAD BANGLES • Bengaluru, Karnataka, India</p>
              <p style="margin:0 0 4px;">Phone: +91 9035023606 • Instagram: @architha_thread_bangles</p>
              <p style="margin:0;">We ship exclusively across serviceable PIN codes in Karnataka, India.</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function welcomeTemplate({ name }) {
  return wrapLayout(
    'Welcome to ARCHITHA Thread Bangles',
    `<h2 style="font-family:'Playfair Display',Georgia,serif;color:#332C38;margin-top:0;">Namaskara, ${name}</h2>
    <p style="line-height:1.7;color:#332C38;">Welcome to <strong>ARCHITHA Thread Bangles</strong> — Bengaluru's handcrafted South Indian silk thread bangle atelier.</p>
    <p style="line-height:1.7;color:#887F8E;">Every thread tells a story. Explore our Traditional, Bridal, Festive, Daily Wear, and Stone Work collections, or submit a bespoke custom design request crafted personally for your occasion.</p>
    <div style="margin:24px 0;padding:16px;background-color:#F8F3EA;border-left:4px solid #B89A65;border-radius:8px;">
      <p style="margin:0;font-size:13px;color:#332C38;"><strong>Karnataka Delivery Promise:</strong> Handcrafted with love in Bengaluru and delivered across serviceable PIN codes throughout Karnataka.</p>
    </div>`
  );
}

function orderConfirmationTemplate({ name, orderNumber, orderId, totalAmount, paymentMethod, paymentStatus, items = [], address, trackingUrl }) {
  const rows = items
    .map(
      (it) => `<tr>
        <td style="padding:8px 0;border-bottom:1px solid #E7D8C5;">${it.productNameSnapshot} (Size ${it.size}) × ${it.quantity}</td>
        <td align="right" style="padding:8px 0;border-bottom:1px solid #E7D8C5;font-weight:600;">₹${it.lineTotal}</td>
      </tr>`
    )
    .join('');

  return wrapLayout(
    `Order Confirmed — ${orderNumber}`,
    `<h2 style="font-family:'Playfair Display',Georgia,serif;color:#332C38;margin-top:0;">Thank you for your order, ${name}</h2>
    <p style="color:#887F8E;">Your order <strong style="color:#9277B7;">${orderNumber}</strong> has been placed and confirmed.</p>
    <table width="100%" cellspacing="0" cellpadding="0" style="margin:20px 0;font-size:14px;">${rows}
      <tr>
        <td style="padding-top:12px;font-weight:700;">Total (${paymentMethod} • ${paymentStatus || 'CONFIRMED'})</td>
        <td align="right" style="padding-top:12px;font-weight:700;color:#9277B7;font-size:16px;">₹${totalAmount}</td>
      </tr>
    </table>
    <p style="font-size:13px;color:#887F8E;"><strong>Delivery Address:</strong> ${address?.houseFlat || ''}, ${address?.street || ''}, ${address?.area || ''}, ${address?.city || ''}, ${address?.district || ''}, Karnataka - ${address?.pincode || ''}</p>
    ${
      trackingUrl
        ? `<p style="margin:24px 0;"><a href="${trackingUrl}" style="background:#9277B7;color:#FFFEFC;padding:12px 24px;border-radius:999px;text-decoration:none;font-weight:600;font-size:13px;">Track Your Order</a></p>`
        : ''
    }`
  );
}

function paymentResultTemplate({ name, orderNumber, transactionId, status, amount, method }) {
  return wrapLayout(
    `Payment ${status} — ${orderNumber || transactionId}`,
    `<h2 style="font-family:'Playfair Display',Georgia,serif;color:#332C38;margin-top:0;">Payment ${status}</h2>
    <p style="color:#332C38;">Dear ${name},</p>
    <p style="color:#887F8E;line-height:1.7;">Your simulated payment of <strong>₹${amount}</strong> via <strong>${method}</strong> has status: <strong style="color:#9277B7;">${status}</strong>.</p>
    <p style="font-size:13px;color:#887F8E;">Demo Transaction ID: <code>${transactionId}</code>${orderNumber ? ` • Order: <strong>${orderNumber}</strong>` : ''}</p>`
  );
}

function customRequestSubmittedTemplate({ name, requestCode, category, bangleSize, budgetInr }) {
  return wrapLayout(
    `Custom Design Request Received — ${requestCode}`,
    `<h2 style="font-family:'Playfair Display',Georgia,serif;color:#332C38;margin-top:0;">We received your bespoke design request</h2>
    <p style="color:#332C38;">Dear ${name}, thank you for sharing your vision with ARCHITHA.</p>
    <div style="background:#F8F3EA;padding:16px;border-radius:10px;border:1px solid #E7D8C5;margin:16px 0;">
      <p style="margin:4px 0;"><strong>Request ID:</strong> ${requestCode}</p>
      <p style="margin:4px 0;"><strong>Category:</strong> ${category}</p>
      <p style="margin:4px 0;"><strong>Bangle Size:</strong> ${bangleSize}</p>
      <p style="margin:4px 0;"><strong>Target Budget:</strong> ₹${budgetInr}</p>
    </div>
    <p style="color:#887F8E;">Our Bengaluru artisans will review your references and prepare a detailed quotation shortly.</p>`
  );
}

function quotationSentTemplate({ name, requestCode, quotation }) {
  return wrapLayout(
    `Quotation Ready — ${requestCode}`,
    `<h2 style="font-family:'Playfair Display',Georgia,serif;color:#332C38;margin-top:0;">Your Custom Bangle Quotation is Ready</h2>
    <p style="color:#332C38;">Dear ${name}, we have prepared the quotation for request <strong>${requestCode}</strong>.</p>
    <div style="background:#F8F3EA;padding:16px;border-radius:10px;border:1px solid #B89A65;margin:16px 0;">
      <p style="margin:4px 0;"><strong>Total Quoted Price:</strong> ₹${quotation.totalAmount}</p>
      <p style="margin:4px 0;"><strong>Estimated Crafting Time:</strong> ${quotation.productionDays} days</p>
      ${quotation.notes ? `<p style="margin:8px 0 0;color:#887F8E;"><strong>Artisan Notes:</strong> ${quotation.notes}</p>` : ''}
    </div>
    <p style="color:#887F8E;">Log in to your ARCHITHA Customer Dashboard to review and approve or respond to this quotation.</p>`
  );
}

function orderStatusUpdateTemplate({ name, orderNumber, status, remarks, trackingNumber, dispatchCourier, trackingUrl }) {
  return wrapLayout(
    `Order ${status.replace(/_/g, ' ')} — ${orderNumber}`,
    `<h2 style="font-family:'Playfair Display',Georgia,serif;color:#332C38;margin-top:0;">Order Status Updated</h2>
    <p style="color:#332C38;">Dear ${name}, your order <strong>${orderNumber}</strong> is now <strong style="color:#9277B7;">${status.replace(/_/g, ' ')}</strong>.</p>
    ${remarks ? `<p style="font-size:13px;color:#887F8E;margin-top:8px;"><strong>Studio Remarks:</strong> ${remarks}</p>` : ''}
    ${
      trackingNumber
        ? `<div style="background:#F8F3EA;padding:16px;border-radius:10px;border:1px solid #E7D8C5;margin:16px 0;">
            <p style="margin:4px 0;"><strong>Courier Partner:</strong> ${dispatchCourier || 'Karnataka Express Courier'}</p>
            <p style="margin:4px 0;"><strong>Tracking Number:</strong> ${trackingNumber}</p>
          </div>`
        : ''
    }
    ${
      trackingUrl
        ? `<p style="margin:24px 0;"><a href="${trackingUrl}" style="background:#9277B7;color:#FFFEFC;padding:12px 24px;border-radius:999px;text-decoration:none;font-weight:600;font-size:13px;">Track Live Timeline</a></p>`
        : ''
    }`
  );
}

function passwordResetTemplate({ name, resetUrl }) {
  return wrapLayout(
    'Reset Your ARCHITHA Password',
    `<h2 style="font-family:'Playfair Display',Georgia,serif;color:#332C38;margin-top:0;">Password Reset Request</h2>
    <p style="color:#332C38;">Dear ${name}, click the button below to reset your password (valid for 1 hour):</p>
    <p style="margin:24px 0;"><a href="${resetUrl}" style="background:#9277B7;color:#FFFEFC;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:600;">Reset Password</a></p>
    <p style="font-size:12px;color:#887F8E;">If you did not request this, you may safely ignore this email.</p>`
  );
}

module.exports = {
  welcomeTemplate,
  orderConfirmationTemplate,
  paymentResultTemplate,
  customRequestSubmittedTemplate,
  quotationSentTemplate,
  orderStatusUpdateTemplate,
  passwordResetTemplate,
};

const nodemailer = require('nodemailer');
const env = require('./env');
const logger = require('../utils/logger');

let transporter = null;

function isMailerConfigured() {
  return Boolean(env.emailUser && env.emailPass);
}

function getTransporter() {
  if (!isMailerConfigured()) {
    return null;
  }
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: env.smtpHost,
      port: env.smtpPort,
      secure: env.smtpPort === 465,
      auth: {
        user: env.emailUser,
        pass: env.emailPass,
      },
    });
  }
  return transporter;
}

async function sendMail({ to, subject, html, text }) {
  const tx = getTransporter();
  if (!tx) {
    logger.info('Email skipped (SMTP credentials not configured — logged for verification)', {
      to,
      subject,
    });
    return { queued: false, simulated: true, to, subject };
  }
  try {
    const info = await tx.sendMail({
      from: `"ARCHITHA Thread Bangles" <${env.emailUser}>`,
      to,
      subject,
      html,
      text,
    });
    logger.info('Email sent successfully', { to, subject, messageId: info.messageId });
    return { queued: true, messageId: info.messageId };
  } catch (err) {
    logger.error('Email delivery failed', { to, subject, message: err.message });
    return { queued: false, error: err.message };
  }
}

module.exports = {
  sendMail,
  isMailerConfigured,
};

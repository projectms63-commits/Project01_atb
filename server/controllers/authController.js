const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { prisma } = require('../config/postgres');
const env = require('../config/env');
const { AppError, asyncHandler } = require('../middleware/errorHandler');
const { registerSchema, loginSchema, addressSchema } = require('../validators/schemas');
const { notifyRegistration } = require('../services/emailService');
const { sendMail } = require('../config/mailer');
const { passwordResetTemplate } = require('../utils/emailTemplates');
const { validateKarnatakaShipping } = require('../services/shippingService');

function signToken(user) {
  return jwt.sign({ userId: user.id, role: user.role }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });
}

function setAuthCookie(res, token) {
  res.cookie('architha_token', token, {
    httpOnly: true,
    secure: env.nodeEnv === 'production',
    sameSite: env.nodeEnv === 'production' ? 'none' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

const register = asyncHandler(async (req, res) => {
  const data = registerSchema.parse(req.body);
  const existing = await prisma.user.findUnique({ where: { email: data.email } });
  if (existing) {
    throw new AppError('An account with this email already exists.', 409);
  }

  const passwordHash = await bcrypt.hash(data.password, 12);
  const user = await prisma.user.create({
    data: {
      name: data.name,
      email: data.email,
      phone: data.phone || null,
      passwordHash,
      role: 'CUSTOMER',
    },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      role: true,
      createdAt: true,
    },
  });

  const token = signToken(user);
  setAuthCookie(res, token);
  notifyRegistration(user).catch(() => {});

  res.status(201).json({
    success: true,
    message: 'Welcome to ARCHITHA! Your account has been created.',
    token,
    user,
  });
});

const login = asyncHandler(async (req, res) => {
  const data = loginSchema.parse(req.body);
  const user = await prisma.user.findUnique({ where: { email: data.email } });
  if (!user || !user.isActive) {
    throw new AppError('Invalid email or password.', 401);
  }

  const match = await bcrypt.compare(data.password, user.passwordHash);
  if (!match) {
    throw new AppError('Invalid email or password.', 401);
  }

  const token = signToken(user);
  setAuthCookie(res, token);

  res.json({
    success: true,
    message: 'Logged in successfully.',
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      createdAt: user.createdAt,
    },
  });
});

const logout = asyncHandler(async (req, res) => {
  res.clearCookie('architha_token', {
    httpOnly: true,
    sameSite: env.nodeEnv === 'production' ? 'none' : 'lax',
    secure: env.nodeEnv === 'production',
  });
  res.json({ success: true, message: 'Logged out successfully.' });
});

const getMe = asyncHandler(async (req, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user.id },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      role: true,
      createdAt: true,
      addresses: { orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }] },
      _count: {
        select: { orders: true, wishlistItems: true, notifications: { where: { isRead: false } } },
      },
    },
  });
  res.json({ success: true, user });
});

const updateProfile = asyncHandler(async (req, res) => {
  const { name, phone } = req.body;
  if (!name || String(name).trim().length < 2) {
    throw new AppError('Name must be at least 2 characters.', 400);
  }
  if (phone && !/^[6-9]\d{9}$/.test(String(phone).trim())) {
    throw new AppError('Enter a valid 10-digit Indian mobile number.', 400);
  }

  const user = await prisma.user.update({
    where: { id: req.user.id },
    data: {
      name: String(name).trim(),
      phone: phone ? String(phone).trim() : null,
    },
    select: { id: true, name: true, email: true, phone: true, role: true, createdAt: true },
  });

  res.json({ success: true, message: 'Profile updated successfully.', user });
});

const forgotPassword = asyncHandler(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  if (!email) throw new AppError('Email address is required.', 400);

  const user = await prisma.user.findUnique({ where: { email } });
  // Always return generic success message to avoid account enumeration
  if (!user) {
    return res.json({
      success: true,
      message: 'If an account matches that email, a password reset link has been sent.',
    });
  }

  const rawToken = crypto.randomBytes(32).toString('hex');
  const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');
  const expires = new Date(Date.now() + 60 * 60 * 1000);

  await prisma.user.update({
    where: { id: user.id },
    data: { resetPasswordToken: hashedToken, resetPasswordExpires: expires },
  });

  const resetUrl = `${env.clientUrl}/reset-password?token=${rawToken}`;
  await sendMail({
    to: user.email,
    subject: 'Reset Your ARCHITHA Password',
    html: passwordResetTemplate({ name: user.name, resetUrl }),
  });

  res.json({
    success: true,
    message: 'If an account matches that email, a password reset link has been sent.',
    ...(env.nodeEnv === 'development' ? { devResetToken: rawToken } : {}),
  });
});

const resetPassword = asyncHandler(async (req, res) => {
  const { token, password } = req.body;
  if (!token || !password || String(password).length < 8) {
    throw new AppError('A valid reset token and a new password (min 8 chars) are required.', 400);
  }

  const hashedToken = crypto.createHash('sha256').update(String(token)).digest('hex');
  const user = await prisma.user.findFirst({
    where: {
      resetPasswordToken: hashedToken,
      resetPasswordExpires: { gt: new Date() },
    },
  });

  if (!user) {
    throw new AppError('Password reset link is invalid or has expired.', 400);
  }

  const passwordHash = await bcrypt.hash(String(password), 12);
  await prisma.user.update({
    where: { id: user.id },
    data: {
      passwordHash,
      resetPasswordToken: null,
      resetPasswordExpires: null,
    },
  });

  res.json({ success: true, message: 'Your password has been reset. You may now log in.' });
});

// Address Book CRUD (with Karnataka validation check)
const getAddresses = asyncHandler(async (req, res) => {
  const addresses = await prisma.address.findMany({
    where: { userId: req.user.id },
    orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
  });
  res.json({ success: true, addresses });
});

const createAddress = asyncHandler(async (req, res) => {
  const data = addressSchema.parse(req.body);
  const validation = await validateKarnatakaShipping({
    pincode: data.pincode,
    state: data.state,
  });
  if (!validation.serviceable) {
    throw new AppError(validation.message, 400, {
      code: validation.code,
      validPostalLocation: validation.validPostalLocation,
      city: validation.city,
      district: validation.district,
    });
  }

  // Prevent accidental exact duplicate address submissions
  const duplicate = await prisma.address.findFirst({
    where: {
      userId: req.user.id,
      pincode: data.pincode,
      houseFlat: { equals: data.houseFlat, mode: 'insensitive' },
      street: { equals: data.street, mode: 'insensitive' },
      area: { equals: data.area, mode: 'insensitive' },
    },
  });
  if (duplicate) {
    return res.status(200).json({
      success: true,
      duplicate: true,
      message: 'This address is already in your address book.',
      address: duplicate,
      shippingInfo: validation,
    });
  }

  const existingCount = await prisma.address.count({ where: { userId: req.user.id } });
  const shouldBeDefault = data.isDefault || existingCount === 0;

  if (shouldBeDefault) {
    await prisma.address.updateMany({
      where: { userId: req.user.id },
      data: { isDefault: false },
    });
  }

  const address = await prisma.address.create({
    data: {
      ...data,
      state: 'Karnataka',
      country: 'India',
      isDefault: shouldBeDefault,
      userId: req.user.id,
    },
  });

  res.status(201).json({
    success: true,
    message: 'Karnataka delivery address saved.',
    address,
    shippingInfo: validation,
  });
});

const updateAddress = asyncHandler(async (req, res) => {
  const existing = await prisma.address.findFirst({
    where: { id: req.params.id, userId: req.user.id },
  });
  if (!existing) throw new AppError('Address not found.', 404);

  const data = addressSchema.parse(req.body);
  const validation = await validateKarnatakaShipping({
    pincode: data.pincode,
    state: data.state,
  });
  if (!validation.serviceable) {
    throw new AppError(validation.message, 400, { code: validation.code });
  }

  if (data.isDefault) {
    await prisma.address.updateMany({
      where: { userId: req.user.id, id: { not: existing.id } },
      data: { isDefault: false },
    });
  }

  const address = await prisma.address.update({
    where: { id: existing.id },
    data: { ...data, state: 'Karnataka', country: 'India' },
  });

  res.json({ success: true, message: 'Address updated.', address, shippingInfo: validation });
});

const setDefaultAddress = asyncHandler(async (req, res) => {
  const existing = await prisma.address.findFirst({
    where: { id: req.params.id, userId: req.user.id },
  });
  if (!existing) throw new AppError('Address not found.', 404);

  await prisma.$transaction([
    prisma.address.updateMany({ where: { userId: req.user.id }, data: { isDefault: false } }),
    prisma.address.update({ where: { id: existing.id }, data: { isDefault: true } }),
  ]);

  res.json({ success: true, message: 'Default delivery address updated.' });
});

const deleteAddress = asyncHandler(async (req, res) => {
  const existing = await prisma.address.findFirst({
    where: { id: req.params.id, userId: req.user.id },
  });
  if (!existing) throw new AppError('Address not found.', 404);

  await prisma.address.delete({ where: { id: existing.id } });

  if (existing.isDefault) {
    const nextAddr = await prisma.address.findFirst({
      where: { userId: req.user.id },
      orderBy: { createdAt: 'desc' },
    });
    if (nextAddr) {
      await prisma.address.update({ where: { id: nextAddr.id }, data: { isDefault: true } });
    }
  }
  res.json({ success: true, message: 'Address removed.' });
});

// Notifications
const getNotifications = asyncHandler(async (req, res) => {
  const notifications = await prisma.notification.findMany({
    where: { userId: req.user.id },
    orderBy: { createdAt: 'desc' },
    take: 50,
  });
  res.json({ success: true, notifications });
});

const markNotificationRead = asyncHandler(async (req, res) => {
  await prisma.notification.updateMany({
    where: { id: req.params.id, userId: req.user.id },
    data: { isRead: true },
  });
  res.json({ success: true });
});

const markAllNotificationsRead = asyncHandler(async (req, res) => {
  await prisma.notification.updateMany({
    where: { userId: req.user.id, isRead: false },
    data: { isRead: true },
  });
  res.json({ success: true });
});

module.exports = {
  register,
  login,
  logout,
  getMe,
  updateProfile,
  forgotPassword,
  resetPassword,
  getAddresses,
  createAddress,
  updateAddress,
  setDefaultAddress,
  deleteAddress,
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
};

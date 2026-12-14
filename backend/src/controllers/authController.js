import { z } from 'zod';
import { User } from '../models/User.js';
import { verifyFirebaseIdToken } from '../config/firebase.js';
import { sendEmail } from '../config/mailer.js';
import { env } from '../config/env.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import { signAccessToken, generateRandomToken, hashToken } from '../utils/token.js';
import { notifyCustomer, notifyAdmins } from '../services/notificationService.js';
import { uploadImageBuffer } from '../middleware/upload.js';

const registerSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email(),
  password: z.string().min(6).max(100),
  phone: z.string().optional().default(''),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
  portal: z.enum(['customer', 'admin']).optional(),
});

function sanitizeUserResponse(user) {
  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    authProvider: user.authProvider,
    phone: user.phone,
    avatar: user.avatar,
    isEmailVerified: user.isEmailVerified,
    notificationPreferences: user.notificationPreferences,
    createdAt: user.createdAt,
  };
}

function sendAuthResponse(res, user, statusCode = 200, message = 'Success') {
  const token = signAccessToken(user);
  res.cookie('accessToken', token, {
    httpOnly: true,
    secure: env.nodeEnv === 'production',
    sameSite: env.nodeEnv === 'production' ? 'none' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  res.status(statusCode).json({
    success: true,
    message,
    token,
    user: sanitizeUserResponse(user),
  });
}

export const register = asyncHandler(async (req, res) => {
  const parsed = registerSchema.parse(req.body);
  const existing = await User.findOne({ email: parsed.email.toLowerCase() });
  if (existing) {
    throw new AppError('An account with this email already exists.', 409);
  }

  const { raw: verifyToken, hashed: hashedVerifyToken } = generateRandomToken();

  const user = await User.create({
    name: parsed.name,
    email: parsed.email.toLowerCase(),
    password: parsed.password,
    phone: parsed.phone,
    role: 'customer',
    authProvider: 'local',
    isEmailVerified: false,
    emailVerificationToken: hashedVerifyToken,
    emailVerificationExpires: new Date(Date.now() + 24 * 60 * 60 * 1000),
    lastLoginAt: new Date(),
  });

  const verifyUrl = `${env.clientUrl}/verify-email?token=${verifyToken}`;
  await notifyCustomer({
    userId: user._id,
    email: user.email,
    type: 'REGISTRATION',
    title: 'Welcome to Cotton Wicks Store!',
    message: `Namaste ${user.name}, your account has been created. Please verify your email at ${verifyUrl} to unlock all features.`,
    link: '/customer/profile',
    emailSubject: 'Welcome to Cotton Wicks Store — Verify Your Email',
  });

  await notifyAdmins({
    type: 'NEW_CUSTOMER',
    title: 'New Customer Registered',
    message: `${user.name} (${user.email}) joined Cotton Wicks Store.`,
    link: '/admin/customers',
    metadata: { customerId: user._id },
  });

  sendAuthResponse(res, user, 201, 'Registration successful! Please verify your email.');
});

export const login = asyncHandler(async (req, res) => {
  const parsed = loginSchema.parse(req.body);
  const user = await User.findOne({ email: parsed.email.toLowerCase() }).select('+password');

  if (!user) {
    throw new AppError('Invalid email or password.', 401);
  }
  if (user.isBlocked) {
    throw new AppError('Your account has been blocked. Contact support.', 403);
  }
  if (!user.password) {
    throw new AppError('This account uses Google Sign-In. Please continue with Google.', 400);
  }

  const isMatch = await user.comparePassword(parsed.password);
  if (!isMatch) {
    throw new AppError('Invalid email or password.', 401);
  }

  if (parsed.portal === 'admin' && user.role !== 'admin') {
    throw new AppError(
      'Access denied. This account is a customer account and does not have administrator privileges.',
      403
    );
  }

  user.lastLoginAt = new Date();
  await user.save();

  sendAuthResponse(res, user, 200, 'Signed in successfully.');
});

export const googleAuth = asyncHandler(async (req, res) => {
  const { idToken } = req.body;
  if (!idToken) {
    throw new AppError('Firebase Google ID token is required.', 400);
  }

  let decoded;
  try {
    decoded = await verifyFirebaseIdToken(idToken);
  } catch (err) {
    throw new AppError(err.message || 'Invalid Google authentication token.', 401);
  }

  const email = decoded.email?.toLowerCase();
  if (!email) {
    throw new AppError('Google account did not provide an email address.', 400);
  }

  let user = await User.findOne({ $or: [{ firebaseUid: decoded.uid }, { email }] });
  let isNew = false;

  if (!user) {
    isNew = true;
    user = await User.create({
      name: decoded.name || email.split('@')[0],
      email,
      firebaseUid: decoded.uid,
      authProvider: 'google',
      avatar: decoded.picture || '',
      isEmailVerified: true,
      role: 'customer',
      lastLoginAt: new Date(),
    });

    await notifyCustomer({
      userId: user._id,
      email: user.email,
      type: 'REGISTRATION',
      title: 'Welcome to Cotton Wicks Store!',
      message: `Namaste ${user.name}, thank you for joining Cotton Wicks Store via Google Sign-In.`,
      link: '/customer/dashboard',
    });

    await notifyAdmins({
      type: 'NEW_CUSTOMER',
      title: 'New Customer Registered (Google)',
      message: `${user.name} (${user.email}) registered using Google Sign-In.`,
      link: '/admin/customers',
      metadata: { customerId: user._id },
    });
  } else {
    if (user.isBlocked) {
      throw new AppError('Your account has been suspended. Please contact support.', 403);
    }
    if (!user.firebaseUid) user.firebaseUid = decoded.uid;
    if (!user.avatar && decoded.picture) user.avatar = decoded.picture;
    user.isEmailVerified = true;
    user.lastLoginAt = new Date();
    await user.save();
  }

  sendAuthResponse(
    res,
    user,
    isNew ? 201 : 200,
    isNew ? 'Google account registered successfully.' : 'Signed in with Google.'
  );
});

export const verifyEmail = asyncHandler(async (req, res) => {
  const token = req.body.token || req.query.token;
  if (!token) throw new AppError('Verification token is required.', 400);

  const hashed = hashToken(token);
  const user = await User.findOne({
    emailVerificationToken: hashed,
    emailVerificationExpires: { $gt: new Date() },
  }).select('+emailVerificationToken +emailVerificationExpires');

  if (!user) {
    throw new AppError('Invalid or expired verification token.', 400);
  }

  user.isEmailVerified = true;
  user.emailVerificationToken = undefined;
  user.emailVerificationExpires = undefined;
  await user.save();

  res.json({ success: true, message: 'Email verified successfully.' });
});

export const resendVerification = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (user.isEmailVerified) {
    return res.json({ success: true, message: 'Email is already verified.' });
  }
  const { raw, hashed } = generateRandomToken();
  user.emailVerificationToken = hashed;
  user.emailVerificationExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);
  await user.save();

  const verifyUrl = `${env.clientUrl}/verify-email?token=${raw}`;
  await sendEmail({
    to: user.email,
    subject: 'Verify Your Email — Cotton Wicks Store',
    html: `<p>Namaste ${user.name},</p><p>Click to verify your email: <a href="${verifyUrl}">${verifyUrl}</a></p>`,
  });

  res.json({ success: true, message: 'Verification email sent.' });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  if (!email) throw new AppError('Email address is required.', 400);

  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user) {
    // Prevent email enumeration
    return res.json({
      success: true,
      message: 'If an account exists with this email, a reset link has been sent.',
    });
  }

  const { raw, hashed } = generateRandomToken();
  user.resetPasswordToken = hashed;
  user.resetPasswordExpires = new Date(Date.now() + 60 * 60 * 1000);
  await user.save();

  const resetUrl = `${env.clientUrl}/reset-password?token=${raw}`;
  await sendEmail({
    to: user.email,
    subject: 'Password Reset Request — Cotton Wicks Store',
    html: `<p>Namaste ${user.name},</p><p>Reset your password here (valid for 1 hour): <a href="${resetUrl}">${resetUrl}</a></p>`,
  });

  res.json({
    success: true,
    message: 'If an account exists with this email, a password reset link has been sent.',
  });
});

export const resetPassword = asyncHandler(async (req, res) => {
  const { token, password } = req.body;
  if (!token || !password || password.length < 6) {
    throw new AppError('Valid reset token and password (min 6 characters) are required.', 400);
  }

  const hashed = hashToken(token);
  const user = await User.findOne({
    resetPasswordToken: hashed,
    resetPasswordExpires: { $gt: new Date() },
  }).select('+resetPasswordToken +resetPasswordExpires +password');

  if (!user) {
    throw new AppError('Password reset token is invalid or has expired.', 400);
  }

  user.password = password;
  user.resetPasswordToken = undefined;
  user.resetPasswordExpires = undefined;
  await user.save();

  res.json({ success: true, message: 'Password has been reset successfully. You can now log in.' });
});

export const getMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).populate({
    path: 'recentlyViewed',
    select: 'name slug images sellingPrice regularPrice discountPercentage averageRating reviewCount stockQuantity reservedStock weight packSize',
  });
  res.json({
    success: true,
    user: sanitizeUserResponse(user),
    recentlyViewed: user.recentlyViewed || [],
  });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const { name, phone, notificationPreferences } = req.body;
  const user = await User.findById(req.user._id);

  if (name) user.name = name.trim();
  if (phone !== undefined) user.phone = phone.trim();
  if (notificationPreferences && typeof notificationPreferences === 'object') {
    user.notificationPreferences = {
      ...user.notificationPreferences,
      ...notificationPreferences,
    };
  }

  if (req.file) {
    const uploaded = await uploadImageBuffer(req.file, 'cotton-wicks-store/avatars');
    if (uploaded?.url) user.avatar = uploaded.url;
  }

  await user.save();
  res.json({
    success: true,
    message: 'Profile updated successfully.',
    user: sanitizeUserResponse(user),
  });
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!newPassword || newPassword.length < 6) {
    throw new AppError('New password must be at least 6 characters.', 400);
  }

  const user = await User.findById(req.user._id).select('+password');
  if (user.password) {
    if (!currentPassword) throw new AppError('Current password is required.', 400);
    const match = await user.comparePassword(currentPassword);
    if (!match) throw new AppError('Current password is incorrect.', 400);
  }

  user.password = newPassword;
  await user.save();

  res.json({ success: true, message: 'Password updated successfully.' });
});

export const logout = asyncHandler(async (_req, res) => {
  res.clearCookie('accessToken');
  res.json({ success: true, message: 'Logged out successfully.' });
});

import { Coupon } from '../models/Coupon.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import { validateCouponForUser } from '../services/pricingService.js';
import { logAdminAction } from '../services/auditService.js';

export const getPublicCoupons = asyncHandler(async (_req, res) => {
  const now = new Date();
  const coupons = await Coupon.find({
    isActive: true,
    validUntil: { $gte: now },
    $expr: { $lt: ['$usedCount', '$usageLimit'] },
  }).select('code description discountType discountValue minOrderValue maxDiscountAmount validUntil');

  res.json({ success: true, coupons });
});

export const validateCoupon = asyncHandler(async (req, res) => {
  const { code, orderAmount = 0 } = req.body;
  const { coupon, discount } = await validateCouponForUser(code, Number(orderAmount), req.user?._id);

  res.json({
    success: true,
    coupon: {
      code: coupon.code,
      discountType: coupon.discountType,
      discountValue: coupon.discountValue,
      discountAmount: discount,
    },
  });
});

export const adminGetCoupons = asyncHandler(async (_req, res) => {
  const coupons = await Coupon.find().sort({ createdAt: -1 });
  res.json({ success: true, coupons });
});

export const createCoupon = asyncHandler(async (req, res) => {
  const coupon = await Coupon.create({
    ...req.body,
    code: req.body.code?.toUpperCase().trim(),
  });

  await logAdminAction({
    req,
    action: 'CREATE_COUPON',
    entityType: 'Coupon',
    entityId: coupon._id,
    details: { code: coupon.code },
  });

  res.status(201).json({ success: true, message: 'Coupon created.', coupon });
});

export const updateCoupon = asyncHandler(async (req, res) => {
  const coupon = await Coupon.findByIdAndUpdate(
    req.params.id,
    {
      ...req.body,
      ...(req.body.code ? { code: req.body.code.toUpperCase().trim() } : {}),
    },
    { new: true, runValidators: true }
  );
  if (!coupon) throw new AppError('Coupon not found.', 404);

  await logAdminAction({
    req,
    action: 'UPDATE_COUPON',
    entityType: 'Coupon',
    entityId: coupon._id,
    details: { code: coupon.code },
  });

  res.json({ success: true, message: 'Coupon updated.', coupon });
});

export const deleteCoupon = asyncHandler(async (req, res) => {
  const coupon = await Coupon.findByIdAndDelete(req.params.id);
  if (!coupon) throw new AppError('Coupon not found.', 404);

  await logAdminAction({
    req,
    action: 'DELETE_COUPON',
    entityType: 'Coupon',
    entityId: coupon._id,
    details: { code: coupon.code },
  });

  res.json({ success: true, message: 'Coupon deleted.' });
});

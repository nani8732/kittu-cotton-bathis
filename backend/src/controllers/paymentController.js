import QRCode from 'qrcode';
import { Order } from '../models/Order.js';
import { Payment } from '../models/Payment.js';
import { Cart } from '../models/Cart.js';
import { Coupon } from '../models/Coupon.js';
import { AdminSetting } from '../models/AdminSetting.js';
import { env } from '../config/env.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import { uploadImageBuffer } from '../middleware/upload.js';
import { finalizeStockDeduction, releaseOrRestoreStock } from '../services/inventoryService.js';
import { createOrGetInvoiceForOrder } from '../services/invoiceService.js';
import { notifyCustomer, notifyAdmins } from '../services/notificationService.js';
import { logAdminAction } from '../services/auditService.js';

async function getStoreUpiConfig() {
  const settings = await AdminSetting.findOne({ key: 'global' });
  return {
    upiId: settings?.upiId || env.upi.vpa,
    payeeName: settings?.upiPayeeName || env.upi.payeeName,
    customQrImage: settings?.upiQrImage || '',
    upiEnabled: settings?.upiEnabled !== false,
    qrEnabled: settings?.qrEnabled !== false,
  };
}

function buildUpiDeepLink({ upiId, payeeName, amount, orderNumber }) {
  const params = new URLSearchParams({
    pa: upiId,
    pn: payeeName,
    am: Number(amount).toFixed(2),
    cu: 'INR',
    tn: `CottonWicks-${orderNumber}`,
  });
  return `upi://pay?${params.toString()}`;
}

export const getUpiConfig = asyncHandler(async (_req, res) => {
  const config = await getStoreUpiConfig();
  res.json({ success: true, ...config });
});

export const initiateUpiPayment = asyncHandler(async (req, res) => {
  const { orderId } = req.body;
  if (!orderId) throw new AppError('orderId is required.', 400);

  const order = await Order.findOne({ _id: orderId, user: req.user._id });
  if (!order) throw new AppError('Order not found.', 404);

  if (order.paymentStatus === 'paid') {
    throw new AppError('This order has already been paid.', 400);
  }
  if (order.orderStatus === 'Cancelled') {
    throw new AppError('Cannot pay for a cancelled order.', 400);
  }

  const config = await getStoreUpiConfig();
  const upiUri = buildUpiDeepLink({
    upiId: config.upiId,
    payeeName: config.payeeName,
    amount: order.pricing.grandTotal,
    orderNumber: order.orderNumber,
  });

  const qrDataUrl = await QRCode.toDataURL(upiUri, {
    width: 320,
    margin: 2,
    color: { dark: '#1F2937', light: '#FFFFFF' },
  });

  let payment = await Payment.findOne({ order: order._id });
  if (!payment) {
    const receiptNumber = `UPI-${order.orderNumber}-${Date.now().toString().slice(-4)}`;
    payment = await Payment.create({
      order: order._id,
      user: req.user._id,
      receiptNumber,
      amount: order.pricing.grandTotal,
      currency: 'INR',
      method: order.paymentMethod === 'QR' ? 'qr' : 'upi',
      storeUpiId: config.upiId,
      upiUri,
      status: 'created',
    });
    order.payment = payment._id;
    await order.save();
  } else {
    payment.method = order.paymentMethod === 'QR' ? 'qr' : 'upi';
    payment.storeUpiId = config.upiId;
    payment.upiUri = upiUri;
    await payment.save();
  }

  res.json({
    success: true,
    orderId: order._id,
    orderNumber: order.orderNumber,
    amount: order.pricing.grandTotal,
    currency: 'INR',
    paymentMethod: order.paymentMethod,
    storeUpiId: config.upiId,
    payeeName: config.payeeName,
    customQrImage: config.customQrImage,
    upiUri,
    qrDataUrl,
    receiptNumber: payment.receiptNumber,
    paymentStatus: payment.status,
  });
});

export const submitUpiReference = asyncHandler(async (req, res) => {
  const { orderId, utrNumber, customerUpiId = '' } = req.body;
  if (!orderId || !utrNumber) {
    throw new AppError('Order ID and 12-digit UPI UTR / Reference number are required.', 400);
  }

  const normalizedUtr = utrNumber.trim().toUpperCase();
  if (!/^[A-Z0-9]{8,30}$/.test(normalizedUtr)) {
    throw new AppError('Please enter a valid UPI Transaction ID / UTR (8–30 alphanumeric characters).', 400);
  }

  const order = await Order.findOne({ _id: orderId, user: req.user._id });
  if (!order) throw new AppError('Order not found.', 404);
  if (order.paymentStatus === 'paid') {
    throw new AppError('Payment for this order is already verified.', 400);
  }
  if (order.orderStatus === 'Cancelled') {
    throw new AppError('Cannot submit payment for a cancelled order.', 400);
  }

  // Prevent duplicate UTR usage across orders
  const duplicateUtr = await Payment.findOne({
    utrNumber: normalizedUtr,
    order: { $ne: order._id },
  });
  if (duplicateUtr) {
    throw new AppError('This UPI UTR / Transaction ID has already been used for another order.', 409);
  }

  let screenshotUrl = '';
  if (req.file) {
    const uploaded = await uploadImageBuffer(req.file, 'cotton-wicks-store/upi-proofs');
    screenshotUrl = uploaded?.url || '';
  }

  const config = await getStoreUpiConfig();
  let payment = await Payment.findOne({ order: order._id });
  if (!payment) {
    payment = new Payment({
      order: order._id,
      user: req.user._id,
      receiptNumber: `UPI-${order.orderNumber}-${Date.now().toString().slice(-4)}`,
      amount: order.pricing.grandTotal,
      method: order.paymentMethod === 'QR' ? 'qr' : 'upi',
      storeUpiId: config.upiId,
    });
  }

  payment.utrNumber = normalizedUtr;
  payment.customerUpiId = customerUpiId.trim();
  if (screenshotUrl) payment.paymentScreenshot = screenshotUrl;
  payment.status = 'submitted';
  payment.failureReason = '';
  payment.submittedAt = new Date();
  await payment.save();

  order.payment = payment._id;
  order.paymentStatus = 'verification_pending';
  order.statusHistory.push({
    status: order.orderStatus,
    note: `UPI/QR payment submitted (UTR: ${normalizedUtr}) — awaiting verification`,
    updatedAt: new Date(),
    updatedBy: req.user._id,
  });
  await order.save();

  // Clear customer's cart once payment reference is submitted
  await Cart.findOneAndUpdate({ user: req.user._id }, { items: [], appliedCouponCode: '' });

  await notifyCustomer({
    userId: order.user,
    email: order.customerDetails.email,
    type: 'ORDER_PLACED',
    title: `UPI Payment Submitted for ${order.orderNumber}`,
    message: `We received your UPI UTR (${normalizedUtr}) for ₹${order.pricing.grandTotal}. Your order will be confirmed immediately after verification.`,
    link: `/customer/orders/${order._id}`,
  });

  await notifyAdmins({
    type: 'PAYMENT_RECEIVED',
    title: `Verify UPI Payment: ${order.orderNumber}`,
    message: `${order.customerDetails.fullName} submitted UTR ${normalizedUtr} for ₹${order.pricing.grandTotal}.`,
    link: '/admin/orders',
    metadata: { orderId: order._id, utrNumber: normalizedUtr },
  });

  res.json({
    success: true,
    message: 'UPI payment reference submitted! Verification in progress.',
    order,
    payment,
  });
});

export const cancelUpiPayment = asyncHandler(async (req, res) => {
  const { orderId } = req.body;
  const order = await Order.findOne({ _id: orderId, user: req.user._id });
  if (!order) throw new AppError('Order not found.', 404);

  if (order.paymentStatus !== 'paid') {
    await Payment.findOneAndUpdate(
      { order: order._id },
      { status: 'cancelled', failureReason: 'Cancelled by customer during UPI/QR checkout' }
    );
    if (order.stockReserved && !order.stockDeducted) {
      await releaseOrRestoreStock(order, req.user._id, 'UPI/QR payment cancelled by customer');
      order.stockReserved = false;
      order.orderStatus = 'Cancelled';
      order.cancelledAt = new Date();
      order.cancelReason = 'Payment cancelled during UPI/QR checkout';
      order.statusHistory.push({
        status: 'Cancelled',
        note: 'UPI/QR payment cancelled by customer',
        updatedAt: new Date(),
      });
      await order.save();
    }
  }

  res.json({ success: true, message: 'UPI payment cancelled and reserved stock released.', order });
});

export const adminVerifyUpiPayment = asyncHandler(async (req, res) => {
  const { action = 'verify', reason = '' } = req.body;
  const order = await Order.findById(req.params.orderId);
  if (!order) throw new AppError('Order not found.', 404);

  const payment = await Payment.findOne({ order: order._id });
  if (!payment) throw new AppError('Payment record not found for this order.', 404);

  if (action === 'reject') {
    payment.status = 'failed';
    payment.failureReason = reason || 'UPI UTR could not be verified in bank statement';
    await payment.save();

    order.paymentStatus = 'failed';
    order.statusHistory.push({
      status: order.orderStatus,
      note: `UPI verification failed: ${payment.failureReason}`,
      updatedAt: new Date(),
      updatedBy: req.user._id,
    });
    await order.save();

    await notifyCustomer({
      userId: order.user,
      email: order.customerDetails.email,
      type: 'PAYMENT_FAILED',
      title: `UPI Verification Failed for ${order.orderNumber}`,
      message: `${payment.failureReason}. Please re-submit a valid UTR from My Orders.`,
      link: `/customer/orders/${order._id}`,
    });

    await logAdminAction({
      req,
      action: 'REJECT_UPI_PAYMENT',
      entityType: 'Payment',
      entityId: payment._id,
      details: { orderNumber: order.orderNumber, reason: payment.failureReason },
    });

    return res.json({ success: true, message: 'UPI payment marked as failed.', order, payment });
  }

  // Verify & Confirm Order
  if (order.paymentStatus === 'paid') {
    return res.json({ success: true, message: 'Payment already verified.', order, payment });
  }

  payment.status = 'verified';
  payment.verifiedBy = req.user._id;
  payment.verifiedAt = new Date();
  await payment.save();

  order.paymentStatus = 'paid';
  order.orderStatus = 'Order Confirmed';
  order.statusHistory.push({
    status: 'Order Confirmed',
    note: `UPI/QR payment verified (UTR: ${payment.utrNumber || 'Verified by Admin'})`,
    updatedAt: new Date(),
    updatedBy: req.user._id,
  });

  if (order.stockReserved && !order.stockDeducted) {
    await finalizeStockDeduction(order.items, order._id, req.user._id);
    order.stockReserved = false;
    order.stockDeducted = true;
  }

  if (order.pricing.couponCode) {
    await Coupon.findOneAndUpdate({ code: order.pricing.couponCode }, { $inc: { usedCount: 1 } });
  }

  await order.save();
  const invoice = await createOrGetInvoiceForOrder(order);

  await notifyCustomer({
    userId: order.user,
    email: order.customerDetails.email,
    type: 'PAYMENT_SUCCESS',
    title: `Payment Verified & Order Confirmed (${order.orderNumber})`,
    message: `Your UPI payment of ₹${order.pricing.grandTotal} has been verified! Invoice ${invoice.invoiceNumber} is ready for download.`,
    link: `/customer/orders/${order._id}`,
  });

  await logAdminAction({
    req,
    action: 'VERIFY_UPI_PAYMENT',
    entityType: 'Payment',
    entityId: payment._id,
    details: { orderNumber: order.orderNumber, utrNumber: payment.utrNumber },
  });

  res.json({
    success: true,
    message: 'UPI payment verified and order confirmed!',
    order,
    payment,
    invoice,
  });
});

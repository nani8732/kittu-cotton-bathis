import { Order, ORDER_STATUSES } from '../models/Order.js';
import { Cart } from '../models/Cart.js';
import { Payment } from '../models/Payment.js';
import { ReturnRequest } from '../models/Return.js';
import { Refund } from '../models/Refund.js';
import { AdminSetting } from '../models/AdminSetting.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import { calculateOrderPricing } from '../services/pricingService.js';
import {
  reserveStockForItems,
  finalizeStockDeduction,
  releaseOrRestoreStock,
} from '../services/inventoryService.js';
import { createOrGetInvoiceForOrder, buildInvoicePdfBuffer } from '../services/invoiceService.js';
import { notifyCustomer, notifyAdmins } from '../services/notificationService.js';
import { logAdminAction } from '../services/auditService.js';

function generateOrderNumber() {
  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `CWS-${dateStr}-${rand}`;
}

export const createOrder = asyncHandler(async (req, res) => {
  const { customerDetails, shippingAddress, paymentMethod = 'UPI', items: directItems, couponCode } =
    req.body;

  if (!customerDetails?.fullName || !customerDetails?.phone || !customerDetails?.email) {
    throw new AppError('Customer full name, phone, and email are required.', 400);
  }
  if (
    !shippingAddress?.houseNumber ||
    !shippingAddress?.street ||
    !shippingAddress?.city ||
    !shippingAddress?.district ||
    !shippingAddress?.state ||
    !shippingAddress?.pinCode
  ) {
    throw new AppError('Complete delivery address is required.', 400);
  }

  if (!['UPI', 'QR'].includes(paymentMethod)) {
    throw new AppError('Only UPI and QR Code payments are supported.', 400);
  }

  const settings = await AdminSetting.findOne({ key: 'global' });
  if (paymentMethod === 'UPI' && settings?.upiEnabled === false) {
    throw new AppError('UPI payment is currently disabled.', 400);
  }
  if (paymentMethod === 'QR' && settings?.qrEnabled === false) {
    throw new AppError('QR payment is currently disabled.', 400);
  }

  let sourceItems = directItems;
  let effectiveCoupon = couponCode || '';

  if (!Array.isArray(sourceItems) || sourceItems.length === 0) {
    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart || cart.items.length === 0) {
      throw new AppError('Your shopping cart is empty.', 400);
    }
    sourceItems = cart.items;
    if (!effectiveCoupon) effectiveCoupon = cart.appliedCouponCode;
  }

  const { items: computedItems, pricing } = await calculateOrderPricing(
    sourceItems,
    effectiveCoupon,
    req.user._id
  );

  const orderNumber = generateOrderNumber();
  const estDays = 4;
  const estimatedDeliveryDate = new Date(Date.now() + estDays * 24 * 60 * 60 * 1000);

  const order = new Order({
    orderNumber,
    user: req.user._id,
    customerDetails,
    shippingAddress: {
      fullName: shippingAddress.fullName || customerDetails.fullName,
      phone: shippingAddress.phone || customerDetails.phone,
      houseNumber: shippingAddress.houseNumber,
      street: shippingAddress.street,
      city: shippingAddress.city,
      district: shippingAddress.district,
      state: shippingAddress.state,
      pinCode: shippingAddress.pinCode,
      landmark: shippingAddress.landmark || '',
    },
    items: computedItems,
    pricing,
    paymentMethod,
    paymentStatus: 'pending',
    orderStatus: 'Order Placed',
    statusHistory: [
      {
        status: 'Order Placed',
        note: `Order placed — awaiting ${paymentMethod} payment`,
        updatedAt: new Date(),
        updatedBy: req.user._id,
      },
    ],
    estimatedDeliveryDate,
  });

  // Reserve stock atomically to prevent overselling
  await reserveStockForItems(computedItems, order._id, req.user._id);
  order.stockReserved = true;

  await order.save();
  const invoice = await createOrGetInvoiceForOrder(order);

  await notifyCustomer({
    userId: req.user._id,
    email: customerDetails.email,
    type: 'ORDER_PLACED',
    title: `Order Placed: ${order.orderNumber}`,
    message: `Thank you ${customerDetails.fullName}! Complete your ${paymentMethod} payment of ₹${pricing.grandTotal} to confirm your order.`,
    link: `/customer/orders/${order._id}`,
    metadata: { orderId: order._id },
  });

  await notifyAdmins({
    type: 'ORDER_PLACED',
    title: `New Order Received: ${order.orderNumber}`,
    message: `${customerDetails.fullName} placed an order worth ₹${pricing.grandTotal} (${paymentMethod}).`,
    link: '/admin/orders',
    metadata: { orderId: order._id },
  });

  res.status(201).json({
    success: true,
    message: 'Order created. Complete UPI/QR payment to confirm.',
    order,
    invoice,
  });
});

export const getMyOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({ user: req.user._id })
    .populate('payment', 'receiptNumber status utrNumber storeUpiId customerUpiId method verifiedAt paymentScreenshot')
    .populate('invoice', 'invoiceNumber invoiceDate')
    .sort({ createdAt: -1 });

  res.json({ success: true, orders });
});

export const getOrderDetails = asyncHandler(async (req, res) => {
  const filter =
    req.user.role === 'admin' ? { _id: req.params.id } : { _id: req.params.id, user: req.user._id };

  const order = await Order.findOne(filter)
    .populate('user', 'name email phone')
    .populate('payment')
    .populate('invoice');

  if (!order) throw new AppError('Order not found.', 404);

  const returns = await ReturnRequest.find({ order: order._id });
  const refunds = await Refund.find({ order: order._id });

  res.json({ success: true, order, returns, refunds });
});

export const cancelMyOrder = asyncHandler(async (req, res) => {
  const { reason = 'Cancelled by customer' } = req.body;
  const order = await Order.findOne({ _id: req.params.id, user: req.user._id });
  if (!order) throw new AppError('Order not found.', 404);

  const nonCancellable = ['Shipped', 'Out for Delivery', 'Delivered', 'Cancelled', 'Returned'];
  if (nonCancellable.includes(order.orderStatus)) {
    throw new AppError(`Order cannot be cancelled once it is "${order.orderStatus}".`, 400);
  }

  await releaseOrRestoreStock(order, req.user._id, `Customer cancellation: ${reason}`);
  order.stockReserved = false;
  order.stockDeducted = false;
  order.orderStatus = 'Cancelled';
  order.cancelledAt = new Date();
  order.cancelReason = reason;
  order.statusHistory.push({
    status: 'Cancelled',
    note: reason,
    updatedAt: new Date(),
    updatedBy: req.user._id,
  });

  if (order.paymentStatus === 'paid') {
    await Refund.create({
      order: order._id,
      payment: order.payment,
      user: order.user,
      amount: order.pricing.grandTotal,
      reason: `Order cancelled: ${reason}`,
      status: 'Initiated',
      initiatedBy: req.user._id,
    });
    order.paymentStatus = 'refunded';
  }

  await order.save();

  await notifyCustomer({
    userId: order.user,
    email: order.customerDetails.email,
    type: 'ORDER_CANCELLED',
    title: `Order Cancelled: ${order.orderNumber}`,
    message: `Your order ${order.orderNumber} has been cancelled. ${
      order.paymentStatus === 'refunded' ? 'A refund has been initiated.' : ''
    }`,
    link: `/customer/orders/${order._id}`,
  });

  res.json({ success: true, message: 'Order cancelled successfully.', order });
});

export const requestOrderReturn = asyncHandler(async (req, res) => {
  const { reason, description = '' } = req.body;
  if (!reason) throw new AppError('Return reason is required.', 400);

  const order = await Order.findOne({ _id: req.params.id, user: req.user._id });
  if (!order) throw new AppError('Order not found.', 404);
  if (order.orderStatus !== 'Delivered') {
    throw new AppError('Only delivered orders are eligible for return requests.', 400);
  }

  const existing = await ReturnRequest.findOne({ order: order._id });
  if (existing) {
    throw new AppError('A return request already exists for this order.', 400);
  }

  const returnReq = await ReturnRequest.create({
    order: order._id,
    user: req.user._id,
    reason,
    description,
    items: order.items.map((i) => ({
      product: i.product,
      name: i.name,
      quantity: i.quantity,
      amount: i.lineTotal,
    })),
  });

  await notifyAdmins({
    type: 'RETURN_REQUEST',
    title: `Return Requested: ${order.orderNumber}`,
    message: `${order.customerDetails.fullName} requested a return for reason: ${reason}`,
    link: '/admin/orders',
    metadata: { orderId: order._id, returnId: returnReq._id },
  });

  res.status(201).json({ success: true, message: 'Return request submitted.', returnRequest: returnReq });
});

export const reorderItems = asyncHandler(async (req, res) => {
  const order = await Order.findOne({ _id: req.params.id, user: req.user._id });
  if (!order) throw new AppError('Order not found.', 404);

  let cart = await Cart.findOne({ user: req.user._id });
  if (!cart) cart = new Cart({ user: req.user._id, items: [] });

  for (const item of order.items) {
    const existing = cart.items.find((c) => c.product.toString() === item.product.toString());
    if (existing) existing.quantity += item.quantity;
    else cart.items.push({ product: item.product, quantity: item.quantity });
  }
  await cart.save();

  res.json({ success: true, message: 'Items added back to your cart!' });
});

export const downloadInvoice = asyncHandler(async (req, res) => {
  const filter =
    req.user.role === 'admin' ? { _id: req.params.id } : { _id: req.params.id, user: req.user._id };

  const order = await Order.findOne(filter);
  if (!order) throw new AppError('Order not found.', 404);

  const invoice = await createOrGetInvoiceForOrder(order);
  const pdfBuffer = await buildInvoicePdfBuffer(invoice, order);

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="Invoice-${invoice.invoiceNumber}.pdf"`);
  res.send(pdfBuffer);
});

export const getPaymentReceipt = asyncHandler(async (req, res) => {
  const filter =
    req.user.role === 'admin' ? { _id: req.params.id } : { _id: req.params.id, user: req.user._id };

  const order = await Order.findOne(filter).populate('payment').populate('invoice');
  if (!order) throw new AppError('Order not found.', 404);

  res.json({
    success: true,
    receipt: {
      orderNumber: order.orderNumber,
      orderDate: order.createdAt,
      customer: order.customerDetails,
      paymentMethod: order.paymentMethod,
      paymentStatus: order.paymentStatus,
      amountPaid: order.pricing.grandTotal,
      receiptNumber: order.payment?.receiptNumber || `UPI-${order.orderNumber}`,
      utrNumber: order.payment?.utrNumber || null,
      storeUpiId: order.payment?.storeUpiId || null,
      customerUpiId: order.payment?.customerUpiId || null,
      verifiedAt: order.payment?.verifiedAt || order.createdAt,
      invoiceNumber: order.invoice?.invoiceNumber || null,
    },
  });
});

// ================= ADMIN ORDER MANAGEMENT =================

export const adminGetOrders = asyncHandler(async (req, res) => {
  const { search, orderStatus, paymentStatus, startDate, endDate, page = 1, limit = 25 } = req.query;
  const filter = {};

  if (search) {
    const regex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [
      { orderNumber: regex },
      { 'customerDetails.fullName': regex },
      { 'customerDetails.email': regex },
    ];
  }
  if (orderStatus && orderStatus !== 'all') filter.orderStatus = orderStatus;
  if (paymentStatus && paymentStatus !== 'all') filter.paymentStatus = paymentStatus;
  if (startDate || endDate) {
    filter.createdAt = {};
    if (startDate) filter.createdAt.$gte = new Date(startDate);
    if (endDate) filter.createdAt.$lte = new Date(endDate);
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(100, Math.max(1, Number(limit) || 25));

  const [orders, total, returns] = await Promise.all([
    Order.find(filter)
      .populate('user', 'name email')
      .populate('payment', 'receiptNumber status utrNumber customerUpiId paymentScreenshot method verifiedAt')
      .populate('invoice', 'invoiceNumber')
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum),
    Order.countDocuments(filter),
    ReturnRequest.find({ status: { $in: ['Requested', 'Approved', 'Pickup Scheduled'] } })
      .populate('order', 'orderNumber pricing')
      .populate('user', 'name email')
      .sort({ createdAt: -1 }),
  ]);

  res.json({
    success: true,
    orders,
    total,
    page: pageNum,
    pages: Math.ceil(total / limitNum),
    pendingReturns: returns,
  });
});

export const adminUpdateOrderStatus = asyncHandler(async (req, res) => {
  const { orderStatus, note = '', trackingNumber, courierPartner } = req.body;
  if (!ORDER_STATUSES.includes(orderStatus)) {
    throw new AppError('Invalid order status.', 400);
  }

  const order = await Order.findById(req.params.id);
  if (!order) throw new AppError('Order not found.', 404);

  if (orderStatus === 'Cancelled' && order.orderStatus !== 'Cancelled') {
    await releaseOrRestoreStock(order, req.user._id, note || 'Cancelled by admin');
    order.stockReserved = false;
    order.stockDeducted = false;
    order.cancelledAt = new Date();
    order.cancelReason = note || 'Cancelled by administrator';
  }

  if (orderStatus === 'Order Confirmed' && order.stockReserved && !order.stockDeducted) {
    await finalizeStockDeduction(order.items, order._id, req.user._id);
    order.stockReserved = false;
    order.stockDeducted = true;
  }

  if (orderStatus === 'Delivered') {
    order.deliveredAt = new Date();
  }

  order.orderStatus = orderStatus;
  if (trackingNumber !== undefined) order.trackingNumber = trackingNumber;
  if (courierPartner !== undefined) order.courierPartner = courierPartner;
  order.statusHistory.push({
    status: orderStatus,
    note: note || `Order status updated to ${orderStatus}`,
    updatedAt: new Date(),
    updatedBy: req.user._id,
  });

  await order.save();

  const typeMap = {
    'Order Confirmed': 'ORDER_CONFIRMED',
    Shipped: 'ORDER_SHIPPED',
    Delivered: 'ORDER_DELIVERED',
    Cancelled: 'ORDER_CANCELLED',
  };

  await notifyCustomer({
    userId: order.user,
    email: order.customerDetails.email,
    type: typeMap[orderStatus] || 'SYSTEM',
    title: `Order ${order.orderNumber}: ${orderStatus}`,
    message: note || `Your order ${order.orderNumber} is now "${orderStatus}".`,
    link: `/customer/orders/${order._id}`,
  });

  await logAdminAction({
    req,
    action: 'UPDATE_ORDER_STATUS',
    entityType: 'Order',
    entityId: order._id,
    details: { orderNumber: order.orderNumber, orderStatus, note },
  });

  res.json({ success: true, message: `Order updated to ${orderStatus}.`, order });
});

export const adminHandleReturn = asyncHandler(async (req, res) => {
  const { status, adminNote = '', initiateRefund = false } = req.body;
  const ret = await ReturnRequest.findById(req.params.returnId);
  if (!ret) throw new AppError('Return request not found.', 404);

  ret.status = status;
  ret.adminNote = adminNote;
  ret.processedBy = req.user._id;
  ret.processedAt = new Date();
  await ret.save();

  const order = await Order.findById(ret.order);
  if (order && (status === 'Completed' || initiateRefund)) {
    order.orderStatus = 'Returned';
    order.statusHistory.push({
      status: 'Returned',
      note: adminNote || 'Return completed',
      updatedAt: new Date(),
      updatedBy: req.user._id,
    });

    if (order.stockDeducted) {
      await releaseOrRestoreStock(order, req.user._id, 'Customer return restocked');
      order.stockDeducted = false;
    }

    if (initiateRefund && order.paymentStatus === 'paid') {
      await Refund.create({
        order: order._id,
        payment: order.payment,
        returnRequest: ret._id,
        user: order.user,
        amount: order.pricing.grandTotal,
        reason: adminNote || ret.reason,
        status: 'Processed',
        initiatedBy: req.user._id,
        processedAt: new Date(),
      });
      order.paymentStatus = 'refunded';

      await notifyCustomer({
        userId: order.user,
        email: order.customerDetails.email,
        type: 'REFUND_UPDATE',
        title: `Refund Processed for ${order.orderNumber}`,
        message: `Refund of ₹${order.pricing.grandTotal} has been processed.`,
        link: `/customer/orders/${order._id}`,
      });
    }
    await order.save();
  }

  await logAdminAction({
    req,
    action: 'PROCESS_RETURN',
    entityType: 'Return',
    entityId: ret._id,
    details: { status, initiateRefund },
  });

  res.json({ success: true, message: 'Return request updated.', returnRequest: ret });
});

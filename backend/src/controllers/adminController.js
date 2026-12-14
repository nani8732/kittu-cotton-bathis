import ExcelJS from 'exceljs';
import { Order } from '../models/Order.js';
import { User } from '../models/User.js';
import { Product } from '../models/Product.js';
import { Payment } from '../models/Payment.js';
import { AdminSetting } from '../models/AdminSetting.js';
import { AuditLog } from '../models/AuditLog.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import { logAdminAction } from '../services/auditService.js';
import { uploadImageBuffer } from '../middleware/upload.js';

export const getDashboardAnalytics = asyncHandler(async (_req, res) => {
  const [
    totalCustomers,
    totalProducts,
    products,
    orderAgg,
    recentOrders,
    recentCustomers,
    bestSellingProducts,
  ] = await Promise.all([
    User.countDocuments({ role: 'customer' }),
    Product.countDocuments(),
    Product.find().select('stockQuantity reservedStock lowStockThreshold status'),
    Order.aggregate([
      {
        $group: {
          _id: null,
          totalOrders: { $sum: 1 },
          totalRevenue: {
            $sum: {
              $cond: [{ $ne: ['$orderStatus', 'Cancelled'] }, '$pricing.grandTotal', 0],
            },
          },
          pendingOrders: {
            $sum: {
              $cond: [
                {
                  $in: [
                    '$orderStatus',
                    ['Order Placed', 'Order Confirmed', 'Processing', 'Packed', 'Shipped', 'Out for Delivery'],
                  ],
                },
                1,
                0,
              ],
            },
          },
          deliveredOrders: {
            $sum: { $cond: [{ $eq: ['$orderStatus', 'Delivered'] }, 1, 0] },
          },
          cancelledOrders: {
            $sum: { $cond: [{ $eq: ['$orderStatus', 'Cancelled'] }, 1, 0] },
          },
        },
      },
    ]),
    Order.find()
      .populate('user', 'name email')
      .sort({ createdAt: -1 })
      .limit(8),
    User.find({ role: 'customer' })
      .select('name email authProvider createdAt isEmailVerified')
      .sort({ createdAt: -1 })
      .limit(6),
    Product.find({ status: 'active' })
      .populate('category', 'name')
      .sort({ soldCount: -1 })
      .limit(6),
  ]);

  let totalAvailableStock = 0;
  let lowStockProducts = 0;
  let outOfStockProducts = 0;

  for (const p of products) {
    const avail = Math.max(0, (p.stockQuantity || 0) - (p.reservedStock || 0));
    totalAvailableStock += avail;
    if (avail === 0) outOfStockProducts += 1;
    else if (avail <= (p.lowStockThreshold || 20)) lowStockProducts += 1;
  }

  const orderStats = orderAgg[0] || {
    totalOrders: 0,
    totalRevenue: 0,
    pendingOrders: 0,
    deliveredOrders: 0,
    cancelledOrders: 0,
  };

  // Daily (last 14 days), Weekly (last 8 weeks), Monthly (last 12 months), Yearly charts
  const now = new Date();
  const fourteenDaysAgo = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);
  const oneYearAgo = new Date(now.getFullYear() - 1, now.getMonth(), 1);

  const [dailySales, weeklySales, monthlyRevenue, yearlyRevenue] = await Promise.all([
    Order.aggregate([
      { $match: { createdAt: { $gte: fourteenDaysAgo }, orderStatus: { $ne: 'Cancelled' } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          revenue: { $sum: '$pricing.grandTotal' },
          orders: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Order.aggregate([
      { $match: { orderStatus: { $ne: 'Cancelled' } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-W%V', date: '$createdAt' } },
          revenue: { $sum: '$pricing.grandTotal' },
          orders: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
      { $limit: 12 },
    ]),
    Order.aggregate([
      { $match: { createdAt: { $gte: oneYearAgo }, orderStatus: { $ne: 'Cancelled' } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
          revenue: { $sum: '$pricing.grandTotal' },
          orders: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Order.aggregate([
      { $match: { orderStatus: { $ne: 'Cancelled' } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y', date: '$createdAt' } },
          revenue: { $sum: '$pricing.grandTotal' },
          orders: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
  ]);

  res.json({
    success: true,
    cards: {
      totalRevenue: Math.round(orderStats.totalRevenue),
      totalOrders: orderStats.totalOrders,
      totalCustomers,
      totalProducts,
      totalAvailableStock,
      lowStockProducts,
      outOfStockProducts,
      pendingOrders: orderStats.pendingOrders,
      deliveredOrders: orderStats.deliveredOrders,
      cancelledOrders: orderStats.cancelledOrders,
    },
    charts: {
      dailySales,
      weeklySales,
      monthlyRevenue,
      yearlyRevenue,
    },
    bestSellingProducts,
    recentOrders,
    recentCustomers,
  });
});

export const adminGetCustomers = asyncHandler(async (req, res) => {
  const { search } = req.query;
  const filter = { role: 'customer' };
  if (search) {
    const regex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: regex }, { email: regex }, { phone: regex }];
  }

  const customers = await User.find(filter).sort({ createdAt: -1 });
  const orderTotals = await Order.aggregate([
    { $match: { orderStatus: { $ne: 'Cancelled' } } },
    {
      $group: {
        _id: '$user',
        orderCount: { $sum: 1 },
        totalSpent: { $sum: '$pricing.grandTotal' },
      },
    },
  ]);

  const map = new Map(orderTotals.map((o) => [o._id.toString(), o]));
  const enriched = customers.map((c) => {
    const stats = map.get(c._id.toString()) || { orderCount: 0, totalSpent: 0 };
    return {
      ...c.toObject(),
      orderCount: stats.orderCount,
      totalSpent: Math.round(stats.totalSpent),
    };
  });

  res.json({ success: true, customers: enriched });
});

export const adminGetCustomerDetails = asyncHandler(async (req, res) => {
  const customer = await User.findById(req.params.id);
  if (!customer) throw new AppError('Customer not found.', 404);

  const orders = await Order.find({ user: customer._id }).sort({ createdAt: -1 });
  res.json({ success: true, customer, orders });
});

export const adminToggleBlockCustomer = asyncHandler(async (req, res) => {
  const customer = await User.findById(req.params.id);
  if (!customer) throw new AppError('Customer not found.', 404);
  if (customer.role === 'admin') throw new AppError('Cannot block an admin user.', 400);

  customer.isBlocked = !customer.isBlocked;
  await customer.save();

  await logAdminAction({
    req,
    action: customer.isBlocked ? 'BLOCK_CUSTOMER' : 'UNBLOCK_CUSTOMER',
    entityType: 'User',
    entityId: customer._id,
    details: { email: customer.email },
  });

  res.json({
    success: true,
    message: customer.isBlocked ? 'Customer account blocked.' : 'Customer account unblocked.',
    customer,
  });
});

export const generateReport = asyncHandler(async (req, res) => {
  const { type = 'sales', format = 'json' } = req.query;
  let rows = [];
  let columns = [];

  if (type === 'sales' || type === 'revenue' || type === 'orders') {
    const orders = await Order.find().sort({ createdAt: -1 });
    columns = ['Order Number', 'Date', 'Customer', 'Email', 'Payment Method', 'Payment Status', 'Order Status', 'Taxable (INR)', 'GST (INR)', 'Total (INR)'];
    rows = orders.map((o) => ({
      'Order Number': o.orderNumber,
      Date: new Date(o.createdAt).toISOString().slice(0, 10),
      Customer: o.customerDetails.fullName,
      Email: o.customerDetails.email,
      'Payment Method': o.paymentMethod,
      'Payment Status': o.paymentStatus,
      'Order Status': o.orderStatus,
      'Taxable (INR)': o.pricing.taxableTotal,
      'GST (INR)': o.pricing.gstTotal,
      'Total (INR)': o.pricing.grandTotal,
    }));
  } else if (type === 'products') {
    const products = await Product.find().populate('category', 'name').sort({ soldCount: -1 });
    columns = ['SKU', 'Product Name', 'Category', 'Weight', 'Pack Size', 'Selling Price', 'Sold Units', 'Available Stock', 'Est. Revenue'];
    rows = products.map((p) => ({
      SKU: p.sku,
      'Product Name': p.name,
      Category: p.category?.name || '',
      Weight: p.weight,
      'Pack Size': p.packSize,
      'Selling Price': p.sellingPrice,
      'Sold Units': p.soldCount,
      'Available Stock': Math.max(0, p.stockQuantity - p.reservedStock),
      'Est. Revenue': p.soldCount * p.sellingPrice,
    }));
  } else if (type === 'categories') {
    const agg = await Order.aggregate([
      { $match: { orderStatus: { $ne: 'Cancelled' } } },
      { $unwind: '$items' },
      {
        $lookup: {
          from: 'products',
          localField: 'items.product',
          foreignField: '_id',
          as: 'prod',
        },
      },
      { $unwind: { path: '$prod', preserveNullAndEmptyArrays: true } },
      {
        $lookup: {
          from: 'categories',
          localField: 'prod.category',
          foreignField: '_id',
          as: 'cat',
        },
      },
      { $unwind: { path: '$cat', preserveNullAndEmptyArrays: true } },
      {
        $group: {
          _id: { $ifNull: ['$cat.name', 'Uncategorized'] },
          unitsSold: { $sum: '$items.quantity' },
          revenue: { $sum: '$items.lineTotal' },
        },
      },
      { $sort: { revenue: -1 } },
    ]);
    columns = ['Category', 'Units Sold', 'Revenue (INR)'];
    rows = agg.map((a) => ({
      Category: a._id,
      'Units Sold': a.unitsSold,
      'Revenue (INR)': a.revenue,
    }));
  } else if (type === 'inventory') {
    const products = await Product.find().populate('category', 'name').sort({ stockQuantity: 1 });
    columns = ['SKU', 'Product Name', 'Category', 'Total Stock', 'Reserved', 'Available', 'Threshold', 'Status'];
    rows = products.map((p) => {
      const avail = Math.max(0, p.stockQuantity - p.reservedStock);
      return {
        SKU: p.sku,
        'Product Name': p.name,
        Category: p.category?.name || '',
        'Total Stock': p.stockQuantity,
        Reserved: p.reservedStock,
        Available: avail,
        Threshold: p.lowStockThreshold,
        Status: avail === 0 ? 'OUT OF STOCK' : avail <= p.lowStockThreshold ? 'LOW STOCK' : 'IN STOCK',
      };
    });
  } else if (type === 'customers') {
    const customers = await User.find({ role: 'customer' }).sort({ createdAt: -1 });
    columns = ['Name', 'Email', 'Phone', 'Auth Provider', 'Verified', 'Blocked', 'Joined Date'];
    rows = customers.map((c) => ({
      Name: c.name,
      Email: c.email,
      Phone: c.phone || '-',
      'Auth Provider': c.authProvider,
      Verified: c.isEmailVerified ? 'Yes' : 'No',
      Blocked: c.isBlocked ? 'Yes' : 'No',
      'Joined Date': new Date(c.createdAt).toISOString().slice(0, 10),
    }));
  } else if (type === 'payments') {
    const payments = await Payment.find().populate('order', 'orderNumber').sort({ createdAt: -1 });
    columns = ['Receipt #', 'Order #', 'Method', 'Amount (INR)', 'Status', 'UTR / Ref #', 'Customer UPI ID', 'Date'];
    rows = payments.map((p) => ({
      'Receipt #': p.receiptNumber,
      'Order #': p.order?.orderNumber || '',
      Method: p.method.toUpperCase(),
      'Amount (INR)': p.amount,
      Status: p.status,
      'UTR / Ref #': p.utrNumber || '-',
      'Customer UPI ID': p.customerUpiId || '-',
      Date: new Date(p.createdAt).toISOString().slice(0, 10),
    }));
  } else {
    throw new AppError('Unsupported report type.', 400);
  }

  if (format === 'csv') {
    const escapeCsv = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const csvLines = [
      columns.map(escapeCsv).join(','),
      ...rows.map((r) => columns.map((c) => escapeCsv(r[c])).join(',')),
    ];
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="${type}-report.csv"`);
    return res.send(csvLines.join('\n'));
  }

  if (format === 'xlsx') {
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet(`${type.toUpperCase()} Report`);
    sheet.columns = columns.map((c) => ({ header: c, key: c, width: 20 }));
    sheet.getRow(1).font = { bold: true };
    rows.forEach((r) => sheet.addRow(r));

    const buffer = await workbook.xlsx.writeBuffer();
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader('Content-Disposition', `attachment; filename="${type}-report.xlsx"`);
    return res.send(Buffer.from(buffer));
  }

  res.json({ success: true, type, columns, rows });
});

export const getAdminSettings = asyncHandler(async (_req, res) => {
  let settings = await AdminSetting.findOne({ key: 'global' });
  if (!settings) {
    settings = await AdminSetting.create({ key: 'global' });
  }
  res.json({ success: true, settings });
});

export const updateAdminSettings = asyncHandler(async (req, res) => {
  let settings = await AdminSetting.findOne({ key: 'global' });
  if (!settings) settings = new AdminSetting({ key: 'global' });

  const body = { ...req.body };
  if (req.files?.storeLogo?.[0]) {
    const uploaded = await uploadImageBuffer(req.files.storeLogo[0], 'cotton-wicks-store/branding');
    body.storeLogo = uploaded.url;
  }
  if (req.files?.upiQrImage?.[0]) {
    const uploadedQr = await uploadImageBuffer(req.files.upiQrImage[0], 'cotton-wicks-store/upi-qr');
    body.upiQrImage = uploadedQr.url;
  }
  if (req.file) {
    const uploaded = await uploadImageBuffer(req.file, 'cotton-wicks-store/branding');
    body.storeLogo = uploaded.url;
  }

  Object.assign(settings, body);
  await settings.save();

  await logAdminAction({
    req,
    action: 'UPDATE_SETTINGS',
    entityType: 'AdminSetting',
    entityId: settings._id,
    details: { updatedFields: Object.keys(body) },
  });

  res.json({ success: true, message: 'Store settings updated.', settings });
});

export const getAuditLogs = asyncHandler(async (_req, res) => {
  const logs = await AuditLog.find()
    .populate('actor', 'name email')
    .sort({ createdAt: -1 })
    .limit(100);
  res.json({ success: true, logs });
});

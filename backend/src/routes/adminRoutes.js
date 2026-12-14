import { Router } from 'express';
import { protect, authorize } from '../middleware/auth.js';
import { upload } from '../middleware/upload.js';
import * as adminCtrl from '../controllers/adminController.js';
import * as invCtrl from '../controllers/inventoryController.js';
import * as orderCtrl from '../controllers/orderController.js';
import * as couponCtrl from '../controllers/couponController.js';
import * as bannerCtrl from '../controllers/bannerController.js';
import * as revCtrl from '../controllers/reviewController.js';
import * as payCtrl from '../controllers/paymentController.js';

const router = Router();
router.use(protect, authorize('admin'));

// Analytics & Reports
router.get('/dashboard', adminCtrl.getDashboardAnalytics);
router.get('/reports', adminCtrl.generateReport);
router.get('/audit-logs', adminCtrl.getAuditLogs);

// Settings
router.get('/settings', adminCtrl.getAdminSettings);
router.put(
  '/settings',
  upload.fields([
    { name: 'storeLogo', maxCount: 1 },
    { name: 'upiQrImage', maxCount: 1 },
  ]),
  adminCtrl.updateAdminSettings
);

// Inventory
router.get('/inventory', invCtrl.getInventoryList);
router.post('/inventory/update', invCtrl.updateStock);
router.get('/inventory/transactions', invCtrl.getStockTransactions);

// Orders, Payments & Returns
router.get('/orders', orderCtrl.adminGetOrders);
router.put('/orders/:id/status', orderCtrl.adminUpdateOrderStatus);
router.post('/payments/:orderId/verify', payCtrl.adminVerifyUpiPayment);
router.put('/returns/:returnId', orderCtrl.adminHandleReturn);

// Customers
router.get('/customers', adminCtrl.adminGetCustomers);
router.get('/customers/:id', adminCtrl.adminGetCustomerDetails);
router.patch('/customers/:id/toggle-block', adminCtrl.adminToggleBlockCustomer);

// Coupons
router.get('/coupons', couponCtrl.adminGetCoupons);
router.post('/coupons', couponCtrl.createCoupon);
router.put('/coupons/:id', couponCtrl.updateCoupon);
router.delete('/coupons/:id', couponCtrl.deleteCoupon);

// Banners
router.get('/banners', bannerCtrl.adminGetBanners);
router.post('/banners', upload.single('image'), bannerCtrl.createBanner);
router.put('/banners/:id', upload.single('image'), bannerCtrl.updateBanner);
router.delete('/banners/:id', bannerCtrl.deleteBanner);

// Reviews
router.get('/reviews', revCtrl.adminGetReviews);
router.put('/reviews/:id', revCtrl.adminModerateReview);

export default router;

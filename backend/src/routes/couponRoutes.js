import { Router } from 'express';
import * as couponCtrl from '../controllers/couponController.js';
import { protect, optionalAuth } from '../middleware/auth.js';

const router = Router();

router.get('/active', couponCtrl.getPublicCoupons);
router.post('/validate', optionalAuth, couponCtrl.validateCoupon);

export default router;

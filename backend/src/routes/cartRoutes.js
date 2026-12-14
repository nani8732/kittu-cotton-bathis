import { Router } from 'express';
import * as cartCtrl from '../controllers/cartController.js';
import { protect } from '../middleware/auth.js';

const router = Router();
router.use(protect);

router.get('/', cartCtrl.getCart);
router.post('/items', cartCtrl.addToCart);
router.put('/items/:productId', cartCtrl.updateCartItem);
router.delete('/items/:productId', cartCtrl.removeFromCart);
router.post('/coupon', cartCtrl.applyCouponToCart);
router.delete('/coupon', cartCtrl.removeCouponFromCart);
router.delete('/', cartCtrl.clearCart);

export default router;

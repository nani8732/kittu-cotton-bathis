import { Router } from 'express';
import * as wishCtrl from '../controllers/wishlistController.js';
import { protect } from '../middleware/auth.js';

const router = Router();
router.use(protect);

router.get('/', wishCtrl.getWishlist);
router.post('/toggle', wishCtrl.toggleWishlist);
router.post('/move-to-cart/:productId', wishCtrl.moveWishlistToCart);
router.delete('/:productId', wishCtrl.removeFromWishlist);

export default router;

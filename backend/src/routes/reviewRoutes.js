import { Router } from 'express';
import * as revCtrl from '../controllers/reviewController.js';
import { protect } from '../middleware/auth.js';
import { upload } from '../middleware/upload.js';

const router = Router();

router.get('/featured', revCtrl.getFeaturedReviews);
router.get('/product/:productId', revCtrl.getProductReviews);
router.post('/product/:productId', protect, upload.array('images', 4), revCtrl.upsertReview);
router.post('/:id/report', protect, revCtrl.reportReview);

export default router;

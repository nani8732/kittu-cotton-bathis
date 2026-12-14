import { Router } from 'express';
import * as payCtrl from '../controllers/paymentController.js';
import { protect } from '../middleware/auth.js';
import { upload } from '../middleware/upload.js';

const router = Router();

router.get('/upi-config', payCtrl.getUpiConfig);
router.post('/create-upi', protect, payCtrl.initiateUpiPayment);
router.post('/submit-upi', protect, upload.single('screenshot'), payCtrl.submitUpiReference);
router.post('/cancelled', protect, payCtrl.cancelUpiPayment);

export default router;

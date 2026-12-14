import { Router } from 'express';
import * as inquiryCtrl from '../controllers/inquiryController.js';

const router = Router();

router.get('/store-info', inquiryCtrl.getPublicStoreInfo);
router.post('/inquiries', inquiryCtrl.submitInquiry);

export default router;

import { Router } from 'express';
import * as bannerCtrl from '../controllers/bannerController.js';

const router = Router();

router.get('/', bannerCtrl.getActiveBanners);

export default router;

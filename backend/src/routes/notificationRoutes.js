import { Router } from 'express';
import * as notifCtrl from '../controllers/notificationController.js';
import { protect } from '../middleware/auth.js';

const router = Router();
router.use(protect);

router.get('/', notifCtrl.getMyNotifications);
router.patch('/:id/read', notifCtrl.markNotificationRead);
router.patch('/read-all', notifCtrl.markAllNotificationsRead);

export default router;

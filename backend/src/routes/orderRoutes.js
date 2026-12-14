import { Router } from 'express';
import * as orderCtrl from '../controllers/orderController.js';
import { protect } from '../middleware/auth.js';

const router = Router();
router.use(protect);

router.post('/', orderCtrl.createOrder);
router.get('/my-orders', orderCtrl.getMyOrders);
router.get('/:id', orderCtrl.getOrderDetails);
router.post('/:id/cancel', orderCtrl.cancelMyOrder);
router.post('/:id/return', orderCtrl.requestOrderReturn);
router.post('/:id/reorder', orderCtrl.reorderItems);
router.get('/:id/invoice', orderCtrl.downloadInvoice);
router.get('/:id/receipt', orderCtrl.getPaymentReceipt);

export default router;

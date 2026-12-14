import { Router } from 'express';
import * as addrCtrl from '../controllers/addressController.js';
import { protect } from '../middleware/auth.js';

const router = Router();
router.use(protect);

router.get('/', addrCtrl.getMyAddresses);
router.post('/', addrCtrl.createAddress);
router.put('/:id', addrCtrl.updateAddress);
router.patch('/:id/default', addrCtrl.setDefaultAddress);
router.delete('/:id', addrCtrl.deleteAddress);

export default router;

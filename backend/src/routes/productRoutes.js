import { Router } from 'express';
import * as prodCtrl from '../controllers/productController.js';
import { protect, optionalAuth, authorize } from '../middleware/auth.js';
import { upload } from '../middleware/upload.js';

const router = Router();

router.get('/', optionalAuth, prodCtrl.getProducts);
router.get('/home/sections', prodCtrl.getHomeCatalog);
router.get('/search/autocomplete', prodCtrl.autocompleteSearch);
router.get('/:id', optionalAuth, prodCtrl.getProductDetails);

router.post('/', protect, authorize('admin'), upload.array('images'), prodCtrl.createProduct);
router.put('/:id', protect, authorize('admin'), upload.array('images'), prodCtrl.updateProduct);
router.delete('/:id', protect, authorize('admin'), prodCtrl.deleteProduct);

export default router;

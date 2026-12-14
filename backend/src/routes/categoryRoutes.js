import { Router } from 'express';
import * as catCtrl from '../controllers/categoryController.js';
import { protect, optionalAuth, authorize } from '../middleware/auth.js';
import { upload } from '../middleware/upload.js';

const router = Router();

router.get('/', optionalAuth, catCtrl.getCategories);
router.get('/:slug', catCtrl.getCategoryBySlug);

router.post('/', protect, authorize('admin'), upload.single('image'), catCtrl.createCategory);
router.put('/:id', protect, authorize('admin'), upload.single('image'), catCtrl.updateCategory);
router.delete('/:id', protect, authorize('admin'), catCtrl.deleteCategory);

export default router;

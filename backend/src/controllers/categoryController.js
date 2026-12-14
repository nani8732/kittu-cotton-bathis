import { Category } from '../models/Category.js';
import { Product } from '../models/Product.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import { slugify } from '../utils/sanitize.js';
import { uploadImageBuffer } from '../middleware/upload.js';
import { logAdminAction } from '../services/auditService.js';

export const getCategories = asyncHandler(async (req, res) => {
  const includeInactive = req.query.all === 'true' && req.user?.role === 'admin';
  const filter = includeInactive ? {} : { isActive: true };
  const categories = await Category.find(filter).sort({ sortOrder: 1, name: 1 });

  // Attach product count per category
  const counts = await Product.aggregate([
    { $match: { status: 'active' } },
    { $group: { _id: '$category', count: { $sum: 1 } } },
  ]);
  const countMap = new Map(counts.map((c) => [c._id.toString(), c.count]));

  const enriched = categories.map((c) => ({
    ...c.toObject(),
    productCount: countMap.get(c._id.toString()) || 0,
  }));

  res.json({ success: true, categories: enriched });
});

export const getCategoryBySlug = asyncHandler(async (req, res) => {
  const category = await Category.findOne({
    $or: [{ slug: req.params.slug }, ...(req.params.slug.match(/^[0-9a-fA-F]{24}$/) ? [{ _id: req.params.slug }] : [])],
  });
  if (!category) throw new AppError('Category not found.', 404);
  res.json({ success: true, category });
});

export const createCategory = asyncHandler(async (req, res) => {
  const { name, description, icon, sortOrder, isActive } = req.body;
  if (!name) throw new AppError('Category name is required.', 400);

  const slug = slugify(req.body.slug || name);
  let image = req.body.image || '';
  if (req.file) {
    const uploaded = await uploadImageBuffer(req.file, 'cotton-wicks-store/categories');
    image = uploaded.url;
  }

  const category = await Category.create({
    name,
    slug,
    description,
    image,
    icon: icon || 'Flame',
    sortOrder: Number(sortOrder) || 0,
    isActive: isActive !== undefined ? isActive !== 'false' && isActive !== false : true,
  });

  await logAdminAction({
    req,
    action: 'CREATE_CATEGORY',
    entityType: 'Category',
    entityId: category._id,
    details: { name: category.name },
  });

  res.status(201).json({ success: true, message: 'Category created.', category });
});

export const updateCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) throw new AppError('Category not found.', 404);

  if (req.body.name) {
    category.name = req.body.name;
    if (!req.body.slug) category.slug = slugify(req.body.name);
  }
  if (req.body.slug) category.slug = slugify(req.body.slug);
  if (req.body.description !== undefined) category.description = req.body.description;
  if (req.body.icon !== undefined) category.icon = req.body.icon;
  if (req.body.sortOrder !== undefined) category.sortOrder = Number(req.body.sortOrder);
  if (req.body.isActive !== undefined) {
    category.isActive = req.body.isActive !== 'false' && req.body.isActive !== false;
  }
  if (req.file) {
    const uploaded = await uploadImageBuffer(req.file, 'cotton-wicks-store/categories');
    category.image = uploaded.url;
  } else if (req.body.image) {
    category.image = req.body.image;
  }

  await category.save();

  await logAdminAction({
    req,
    action: 'UPDATE_CATEGORY',
    entityType: 'Category',
    entityId: category._id,
    details: { name: category.name },
  });

  res.json({ success: true, message: 'Category updated.', category });
});

export const deleteCategory = asyncHandler(async (req, res) => {
  const productCount = await Product.countDocuments({ category: req.params.id });
  if (productCount > 0) {
    throw new AppError(
      `Cannot delete category because ${productCount} product(s) belong to it. Reassign or delete those products first.`,
      400
    );
  }

  const category = await Category.findByIdAndDelete(req.params.id);
  if (!category) throw new AppError('Category not found.', 404);

  await logAdminAction({
    req,
    action: 'DELETE_CATEGORY',
    entityType: 'Category',
    entityId: category._id,
    details: { name: category.name },
  });

  res.json({ success: true, message: 'Category deleted.' });
});

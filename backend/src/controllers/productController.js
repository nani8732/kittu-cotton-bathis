import { Product } from '../models/Product.js';
import { Category } from '../models/Category.js';
import { Inventory } from '../models/Inventory.js';
import { StockTransaction } from '../models/StockTransaction.js';
import { User } from '../models/User.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import { slugify } from '../utils/sanitize.js';
import { uploadImageBuffer } from '../middleware/upload.js';
import { logAdminAction } from '../services/auditService.js';

export const getProducts = asyncHandler(async (req, res) => {
  const {
    search,
    category,
    productType,
    minPrice,
    maxPrice,
    minWeight,
    maxWeight,
    inStock,
    sort = 'newest',
    featured,
    bestSeller,
    newArrival,
    flashSale,
    status,
    page = 1,
    limit = 16,
  } = req.query;

  const filter = {};

  if (req.user?.role === 'admin' && status) {
    if (status !== 'all') filter.status = status;
  } else if (req.user?.role !== 'admin' || req.query.publicOnly === 'true') {
    filter.status = 'active';
  } else if (!status) {
    filter.status = 'active';
  }

  if (search) {
    const regex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: regex }, { shortDescription: regex }, { description: regex }, { sku: regex }];
  }

  if (category) {
    if (category.match(/^[0-9a-fA-F]{24}$/)) {
      filter.category = category;
    } else {
      const catDoc = await Category.findOne({ slug: category });
      if (catDoc) filter.category = catDoc._id;
      else return res.json({ success: true, products: [], total: 0, page: 1, pages: 0 });
    }
  }

  if (productType) filter.productType = productType;
  if (featured === 'true') filter.isFeatured = true;
  if (bestSeller === 'true') filter.isBestSeller = true;
  if (newArrival === 'true') filter.isNewArrival = true;
  if (flashSale === 'true') filter.isFlashSale = true;

  if (minPrice || maxPrice) {
    filter.sellingPrice = {};
    if (minPrice) filter.sellingPrice.$gte = Number(minPrice);
    if (maxPrice) filter.sellingPrice.$lte = Number(maxPrice);
  }

  if (minWeight || maxWeight) {
    filter.weightInGrams = {};
    if (minWeight) filter.weightInGrams.$gte = Number(minWeight);
    if (maxWeight) filter.weightInGrams.$lte = Number(maxWeight);
  }

  if (inStock === 'true') {
    filter.$expr = { $gt: [{ $subtract: ['$stockQuantity', '$reservedStock'] }, 0] };
  }

  let sortOption = { createdAt: -1 };
  switch (sort) {
    case 'price_asc':
      sortOption = { sellingPrice: 1 };
      break;
    case 'price_desc':
      sortOption = { sellingPrice: -1 };
      break;
    case 'popularity':
      sortOption = { soldCount: -1, reviewCount: -1 };
      break;
    case 'rating':
      sortOption = { averageRating: -1, reviewCount: -1 };
      break;
    case 'discount':
      sortOption = { discountPercentage: -1 };
      break;
    case 'newest':
    default:
      sortOption = { createdAt: -1 };
      break;
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(100, Math.max(1, Number(limit) || 16));
  const skip = (pageNum - 1) * limitNum;

  const [products, total] = await Promise.all([
    Product.find(filter)
      .populate('category', 'name slug')
      .sort(sortOption)
      .skip(skip)
      .limit(limitNum),
    Product.countDocuments(filter),
  ]);

  res.json({
    success: true,
    products,
    total,
    page: pageNum,
    pages: Math.ceil(total / limitNum),
  });
});

export const autocompleteSearch = asyncHandler(async (req, res) => {
  const q = (req.query.q || '').trim();
  if (!q) return res.json({ success: true, suggestions: [] });

  const regex = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  const [products, categories] = await Promise.all([
    Product.find({ status: 'active', $or: [{ name: regex }, { sku: regex }] })
      .select('name slug sellingPrice images weight packSize')
      .limit(6),
    Category.find({ isActive: true, name: regex }).select('name slug').limit(3),
  ]);

  res.json({
    success: true,
    suggestions: {
      products,
      categories,
    },
  });
});

export const getHomeCatalog = asyncHandler(async (_req, res) => {
  const baseFilter = { status: 'active' };
  const [featured, bestSellers, newArrivals, discounted, flashSales, categories] = await Promise.all([
    Product.find({ ...baseFilter, isFeatured: true }).populate('category', 'name slug').limit(8),
    Product.find({ ...baseFilter, isBestSeller: true })
      .populate('category', 'name slug')
      .sort({ soldCount: -1 })
      .limit(8),
    Product.find({ ...baseFilter, isNewArrival: true })
      .populate('category', 'name slug')
      .sort({ createdAt: -1 })
      .limit(8),
    Product.find({ ...baseFilter, discountPercentage: { $gte: 10 } })
      .populate('category', 'name slug')
      .sort({ discountPercentage: -1 })
      .limit(8),
    Product.find({ ...baseFilter, isFlashSale: true }).populate('category', 'name slug').limit(4),
    Category.find({ isActive: true }).sort({ sortOrder: 1 }),
  ]);

  res.json({
    success: true,
    featured,
    bestSellers,
    newArrivals,
    discounted,
    flashSales,
    categories,
  });
});

export const getProductDetails = asyncHandler(async (req, res) => {
  const idOrSlug = req.params.id;
  const query = idOrSlug.match(/^[0-9a-fA-F]{24}$/)
    ? { _id: idOrSlug }
    : { slug: idOrSlug };

  const product = await Product.findOne(query).populate('category', 'name slug');
  if (!product) throw new AppError('Product not found.', 404);

  // Track recently viewed for authenticated user
  if (req.user) {
    await User.findByIdAndUpdate(req.user._id, {
      $pull: { recentlyViewed: product._id },
    });
    await User.findByIdAndUpdate(req.user._id, {
      $push: { recentlyViewed: { $each: [product._id], $position: 0, $slice: 12 } },
    });
  }

  const [relatedProducts, frequentlyBought] = await Promise.all([
    Product.find({
      status: 'active',
      category: product.category?._id,
      _id: { $ne: product._id },
    })
      .populate('category', 'name slug')
      .limit(4),
    Product.find({
      status: 'active',
      _id: { $ne: product._id },
      isBestSeller: true,
    })
      .populate('category', 'name slug')
      .limit(4),
  ]);

  res.json({
    success: true,
    product,
    relatedProducts,
    frequentlyBought,
  });
});

export const createProduct = asyncHandler(async (req, res) => {
  const body = { ...req.body };
  const slug = slugify(body.slug || `${body.name}-${body.sku}`);

  let parsedSpecs = body.specifications;
  if (typeof parsedSpecs === 'string') {
    try {
      parsedSpecs = JSON.parse(parsedSpecs);
    } catch {
      parsedSpecs = undefined;
    }
  }

  let parsedWholesale = body.wholesaleTiers;
  if (typeof parsedWholesale === 'string') {
    try {
      parsedWholesale = JSON.parse(parsedWholesale);
    } catch {
      parsedWholesale = [];
    }
  }

  let images = [];
  if (Array.isArray(body.images)) {
    images = body.images;
  } else if (typeof body.images === 'string') {
    try {
      images = JSON.parse(body.images);
    } catch {
      if (body.images) images = [{ url: body.images, alt: body.name }];
    }
  }

  if (req.files && req.files.length > 0) {
    for (const file of req.files) {
      const uploaded = await uploadImageBuffer(file, 'cotton-wicks-store/products');
      images.push({ url: uploaded.url, publicId: uploaded.publicId, alt: body.name });
    }
  }

  const initialStock = Number(body.stockQuantity) || 0;

  const product = await Product.create({
    name: body.name,
    slug,
    sku: body.sku,
    category: body.category,
    productType: body.productType || 'Regular',
    shortDescription: body.shortDescription || '',
    description: body.description,
    images,
    regularPrice: Number(body.regularPrice),
    sellingPrice: Number(body.sellingPrice),
    weight: body.weight,
    weightInGrams: Number(body.weightInGrams) || 100,
    packSize: Number(body.packSize),
    hsnCode: body.hsnCode || '56012190',
    gstRate: body.gstRate !== undefined ? Number(body.gstRate) : 5,
    specifications: parsedSpecs,
    stockQuantity: initialStock,
    lowStockThreshold: Number(body.lowStockThreshold) || 20,
    status: body.status || 'active',
    isFeatured: body.isFeatured === true || body.isFeatured === 'true',
    isBestSeller: body.isBestSeller === true || body.isBestSeller === 'true',
    isNewArrival: body.isNewArrival === true || body.isNewArrival === 'true',
    isFlashSale: body.isFlashSale === true || body.isFlashSale === 'true',
    wholesaleTiers: parsedWholesale || [],
    deliveryEstimateDays: Number(body.deliveryEstimateDays) || 3,
  });

  const inv = await Inventory.create({
    product: product._id,
    sku: product.sku,
    totalStock: initialStock,
    reservedStock: 0,
    soldQuantity: 0,
    lowStockThreshold: product.lowStockThreshold,
    lastRestockedAt: new Date(),
  });

  if (initialStock > 0) {
    await StockTransaction.create({
      product: product._id,
      inventory: inv._id,
      type: 'RESTOCK',
      quantityChange: initialStock,
      previousStock: 0,
      newStock: initialStock,
      reason: 'Initial stock on product creation',
      performedBy: req.user._id,
    });
  }

  await product.save();
  await product.populate('category', 'name slug');

  await logAdminAction({
    req,
    action: 'CREATE_PRODUCT',
    entityType: 'Product',
    entityId: product._id,
    details: { name: product.name, sku: product.sku, stock: initialStock },
  });

  res.status(201).json({ success: true, message: 'Product created successfully.', product });
});

export const updateProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw new AppError('Product not found.', 404);

  const body = { ...req.body };
  const fields = [
    'name',
    'sku',
    'category',
    'productType',
    'shortDescription',
    'description',
    'weight',
    'hsnCode',
    'status',
  ];
  fields.forEach((f) => {
    if (body[f] !== undefined) product[f] = body[f];
  });

  if (body.name !== undefined || body.sku !== undefined) {
    product.slug = slugify(body.slug || `${product.name}-${product.sku}`);
  } else if (body.slug) {
    product.slug = slugify(body.slug);
  }

  ['regularPrice', 'sellingPrice', 'weightInGrams', 'packSize', 'gstRate', 'lowStockThreshold', 'deliveryEstimateDays'].forEach(
    (numField) => {
      if (body[numField] !== undefined) product[numField] = Number(body[numField]);
    }
  );

  ['isFeatured', 'isBestSeller', 'isNewArrival', 'isFlashSale'].forEach((boolField) => {
    if (body[boolField] !== undefined) {
      product[boolField] = body[boolField] === true || body[boolField] === 'true';
    }
  });

  if (body.specifications !== undefined) {
    const parsedSpecs =
      typeof body.specifications === 'string' ? JSON.parse(body.specifications) : body.specifications;
    product.specifications = parsedSpecs;
    product.markModified('specifications');
  }
  if (body.wholesaleTiers !== undefined) {
    product.wholesaleTiers =
      typeof body.wholesaleTiers === 'string' ? JSON.parse(body.wholesaleTiers) : body.wholesaleTiers;
    product.markModified('wholesaleTiers');
  }

  let updatedImages = Array.isArray(product.images) ? [...product.images] : [];
  if (body.replaceImages === true || body.replaceImages === 'true') {
    updatedImages = [];
  } else if (body.images !== undefined) {
    const parsedImages = typeof body.images === 'string' ? JSON.parse(body.images) : body.images;
    updatedImages = Array.isArray(parsedImages) ? parsedImages : [];
  }

  if (req.files && req.files.length > 0) {
    const uploadedList = [];
    for (const file of req.files) {
      const uploaded = await uploadImageBuffer(file, 'cotton-wicks-store/products');
      uploadedList.push({ url: uploaded.url, publicId: uploaded.publicId, alt: product.name });
    }
    if (body.newImagesFirst === true || body.newImagesFirst === 'true') {
      updatedImages = [...uploadedList, ...updatedImages];
    } else {
      updatedImages = [...updatedImages, ...uploadedList];
    }
  }
  product.images = updatedImages;
  product.markModified('images');

  if (body.stockQuantity !== undefined && Number(body.stockQuantity) !== product.stockQuantity) {
    const prev = product.stockQuantity;
    const next = Math.max(0, Number(body.stockQuantity));
    product.stockQuantity = next;
    const inv = await Inventory.findOneAndUpdate(
      { product: product._id },
      { totalStock: next, lowStockThreshold: product.lowStockThreshold, sku: product.sku },
      { new: true, upsert: true }
    );
    await StockTransaction.create({
      product: product._id,
      inventory: inv._id,
      type: 'ADJUSTMENT',
      quantityChange: next - prev,
      previousStock: prev,
      newStock: next,
      reason: 'Updated via Product Edit',
      performedBy: req.user._id,
    });
  }

  await product.save();
  await product.populate('category', 'name slug');

  await logAdminAction({
    req,
    action: 'UPDATE_PRODUCT',
    entityType: 'Product',
    entityId: product._id,
    details: { name: product.name, sku: product.sku, imageCount: product.images.length },
  });

  res.json({ success: true, message: 'Product updated successfully.', product });
});

export const deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findByIdAndDelete(req.params.id);
  if (!product) throw new AppError('Product not found.', 404);

  await Inventory.deleteOne({ product: product._id });

  await logAdminAction({
    req,
    action: 'DELETE_PRODUCT',
    entityType: 'Product',
    entityId: product._id,
    details: { name: product.name, sku: product.sku },
  });

  res.json({ success: true, message: 'Product deleted.' });
});

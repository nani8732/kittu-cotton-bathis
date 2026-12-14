import { Review } from '../models/Review.js';
import { Product } from '../models/Product.js';
import { Order } from '../models/Order.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import { uploadImageBuffer } from '../middleware/upload.js';
import { logAdminAction } from '../services/auditService.js';

async function recalculateProductRating(productId) {
  const stats = await Review.aggregate([
    { $match: { product: productId, isHidden: false } },
    {
      $group: {
        _id: '$product',
        avgRating: { $avg: '$rating' },
        count: { $sum: 1 },
      },
    },
  ]);

  const avg = stats[0] ? Number(stats[0].avgRating.toFixed(1)) : 0;
  const count = stats[0] ? stats[0].count : 0;
  await Product.findByIdAndUpdate(productId, {
    averageRating: avg,
    reviewCount: count,
  });
}

export const getProductReviews = asyncHandler(async (req, res) => {
  const reviews = await Review.find({
    product: req.params.productId,
    isHidden: false,
  })
    .populate('user', 'name avatar')
    .sort({ createdAt: -1 });

  res.json({ success: true, reviews });
});

export const getFeaturedReviews = asyncHandler(async (_req, res) => {
  const reviews = await Review.find({ isHidden: false, rating: { $gte: 4 } })
    .populate('user', 'name avatar')
    .populate('product', 'name slug')
    .sort({ createdAt: -1 })
    .limit(6);

  res.json({ success: true, reviews });
});

export const upsertReview = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  const { rating, title = '', comment } = req.body;

  if (!rating || Number(rating) < 1 || Number(rating) > 5) {
    throw new AppError('Rating must be between 1 and 5.', 400);
  }
  if (!comment || !comment.trim()) {
    throw new AppError('Review comment is required.', 400);
  }

  const product = await Product.findById(productId);
  if (!product) throw new AppError('Product not found.', 404);

  // Check verified purchase (customer must have a non-cancelled order containing this product)
  const verifiedOrder = await Order.findOne({
    user: req.user._id,
    'items.product': productId,
    orderStatus: { $in: ['Order Confirmed', 'Processing', 'Packed', 'Shipped', 'Out for Delivery', 'Delivered'] },
  });

  if (!verifiedOrder) {
    throw new AppError('Only verified purchasers can submit a review for this product.', 403);
  }

  let images = [];
  if (req.files && req.files.length > 0) {
    for (const file of req.files) {
      const uploaded = await uploadImageBuffer(file, 'cotton-wicks-store/reviews');
      images.push(uploaded.url);
    }
  }

  let review = await Review.findOne({ product: productId, user: req.user._id });
  if (review) {
    review.rating = Number(rating);
    review.title = title;
    review.comment = comment;
    if (images.length > 0) review.images = [...review.images, ...images];
    await review.save();
  } else {
    review = await Review.create({
      product: productId,
      user: req.user._id,
      order: verifiedOrder._id,
      rating: Number(rating),
      title,
      comment,
      images,
      isVerifiedPurchase: true,
    });
  }

  await recalculateProductRating(product._id);
  await review.populate('user', 'name avatar');

  res.status(201).json({ success: true, message: 'Review saved.', review });
});

export const reportReview = asyncHandler(async (req, res) => {
  const { reason = 'Inappropriate content' } = req.body;
  const review = await Review.findByIdAndUpdate(
    req.params.id,
    {
      $inc: { reportCount: 1 },
      $push: { reportedReasons: reason },
    },
    { new: true }
  );
  if (!review) throw new AppError('Review not found.', 404);
  res.json({ success: true, message: 'Review reported for moderation.' });
});

export const adminGetReviews = asyncHandler(async (_req, res) => {
  const reviews = await Review.find()
    .populate('user', 'name email')
    .populate('product', 'name sku slug')
    .sort({ reportCount: -1, createdAt: -1 });
  res.json({ success: true, reviews });
});

export const adminModerateReview = asyncHandler(async (req, res) => {
  const { isHidden, adminReply } = req.body;
  const review = await Review.findById(req.params.id);
  if (!review) throw new AppError('Review not found.', 404);

  if (isHidden !== undefined) review.isHidden = Boolean(isHidden);
  if (adminReply !== undefined) {
    review.adminReply = {
      comment: adminReply,
      repliedAt: new Date(),
      repliedBy: req.user._id,
    };
  }
  await review.save();
  await recalculateProductRating(review.product);

  await logAdminAction({
    req,
    action: 'MODERATE_REVIEW',
    entityType: 'Review',
    entityId: review._id,
    details: { isHidden: review.isHidden, hasReply: Boolean(adminReply) },
  });

  res.json({ success: true, message: 'Review updated.', review });
});

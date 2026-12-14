import { Wishlist } from '../models/Wishlist.js';
import { Cart } from '../models/Cart.js';
import { Product } from '../models/Product.js';
import { AppError, asyncHandler } from '../utils/errors.js';

export const getWishlist = asyncHandler(async (req, res) => {
  let wishlist = await Wishlist.findOne({ user: req.user._id }).populate({
    path: 'products',
    populate: { path: 'category', select: 'name slug' },
  });
  if (!wishlist) {
    wishlist = await Wishlist.create({ user: req.user._id, products: [] });
  }
  const products = (wishlist.products || []).filter((p) => p && p.status === 'active');
  res.json({ success: true, products });
});

export const toggleWishlist = asyncHandler(async (req, res) => {
  const { productId } = req.body;
  if (!productId) throw new AppError('productId is required.', 400);

  const product = await Product.findById(productId);
  if (!product) throw new AppError('Product not found.', 404);

  let wishlist = await Wishlist.findOne({ user: req.user._id });
  if (!wishlist) {
    wishlist = new Wishlist({ user: req.user._id, products: [] });
  }

  const idx = wishlist.products.findIndex((id) => id.toString() === productId);
  let action = 'added';
  if (idx >= 0) {
    wishlist.products.splice(idx, 1);
    action = 'removed';
  } else {
    wishlist.products.push(productId);
  }
  await wishlist.save();
  await wishlist.populate({
    path: 'products',
    populate: { path: 'category', select: 'name slug' },
  });

  res.json({
    success: true,
    action,
    message: action === 'added' ? 'Added to wishlist.' : 'Removed from wishlist.',
    products: wishlist.products,
  });
});

export const removeFromWishlist = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  const wishlist = await Wishlist.findOneAndUpdate(
    { user: req.user._id },
    { $pull: { products: productId } },
    { new: true }
  ).populate('products');

  res.json({
    success: true,
    message: 'Removed from wishlist.',
    products: wishlist?.products || [],
  });
});

export const moveWishlistToCart = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  const product = await Product.findById(productId);
  if (!product || product.status !== 'active') {
    throw new AppError('Product is unavailable.', 404);
  }

  const available = Math.max(0, product.stockQuantity - product.reservedStock);
  if (available < 1) {
    throw new AppError('Product is out of stock.', 400);
  }

  let cart = await Cart.findOne({ user: req.user._id });
  if (!cart) cart = new Cart({ user: req.user._id, items: [] });

  const existing = cart.items.find((i) => i.product.toString() === productId);
  if (existing) {
    if (existing.quantity + 1 <= available) existing.quantity += 1;
  } else {
    cart.items.push({ product: productId, quantity: 1 });
  }
  await cart.save();

  const wishlist = await Wishlist.findOneAndUpdate(
    { user: req.user._id },
    { $pull: { products: productId } },
    { new: true }
  ).populate('products');

  res.json({
    success: true,
    message: 'Moved to shopping cart.',
    products: wishlist?.products || [],
  });
});

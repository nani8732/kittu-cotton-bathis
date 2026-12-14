import { Cart } from '../models/Cart.js';
import { Product } from '../models/Product.js';
import { AdminSetting } from '../models/AdminSetting.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import { calculateOrderPricing, validateCouponForUser } from '../services/pricingService.js';

async function buildCartResponse(cart) {
  await cart.populate({
    path: 'items.product',
    select:
      'name slug sku images regularPrice sellingPrice discountPercentage weight packSize stockQuantity reservedStock status gstRate hsnCode wholesaleTiers',
  });

  // Remove deleted or inactive products automatically
  const validItems = cart.items.filter((item) => item.product && item.product.status === 'active');
  if (validItems.length !== cart.items.length) {
    cart.items = validItems.map((i) => ({ product: i.product._id, quantity: i.quantity, addedAt: i.addedAt }));
    await cart.save();
  }

  if (validItems.length === 0) {
    const settings = await AdminSetting.findOne({ key: 'global' });
    return {
      items: [],
      appliedCouponCode: '',
      pricing: {
        itemsSubtotal: 0,
        productDiscount: 0,
        couponCode: '',
        couponDiscount: 0,
        sellingTotal: 0,
        taxableTotal: 0,
        gstTotal: 0,
        cgstTotal: 0,
        sgstTotal: 0,
        deliveryCharges: 0,
        freeShippingThreshold: settings?.freeShippingThreshold ?? 499,
        grandTotal: 0,
      },
    };
  }

  // Clamp quantities to available stock if stock changed
  let clamped = false;
  for (const item of validItems) {
    const avail = Math.max(0, item.product.stockQuantity - item.product.reservedStock);
    if (avail > 0 && item.quantity > avail) {
      item.quantity = avail;
      clamped = true;
    }
  }
  if (clamped) await cart.save();

  let couponCode = cart.appliedCouponCode || '';
  let pricingResult;
  try {
    pricingResult = await calculateOrderPricing(validItems, couponCode, cart.user);
  } catch {
    // If coupon became invalid, clear coupon and recalculate
    cart.appliedCouponCode = '';
    await cart.save();
    pricingResult = await calculateOrderPricing(validItems, '', cart.user);
  }

  return {
    items: validItems.map((item) => ({
      product: item.product,
      quantity: item.quantity,
      addedAt: item.addedAt,
    })),
    appliedCouponCode: pricingResult.pricing.couponCode,
    pricing: pricingResult.pricing,
  };
}

export const getCart = asyncHandler(async (req, res) => {
  let cart = await Cart.findOne({ user: req.user._id });
  if (!cart) {
    cart = await Cart.create({ user: req.user._id, items: [] });
  }
  const data = await buildCartResponse(cart);
  res.json({ success: true, ...data });
});

export const addToCart = asyncHandler(async (req, res) => {
  const { productId, quantity = 1 } = req.body;
  const qty = Number(quantity);
  if (!productId || !Number.isInteger(qty) || qty < 1) {
    throw new AppError('Valid productId and positive quantity are required.', 400);
  }

  const product = await Product.findById(productId);
  if (!product || product.status !== 'active') {
    throw new AppError('Product not found or unavailable.', 404);
  }

  const available = Math.max(0, product.stockQuantity - product.reservedStock);
  if (available <= 0) {
    throw new AppError('This product is currently out of stock.', 400);
  }

  let cart = await Cart.findOne({ user: req.user._id });
  if (!cart) {
    cart = new Cart({ user: req.user._id, items: [] });
  }

  const existing = cart.items.find((i) => i.product.toString() === productId);
  const newQty = (existing ? existing.quantity : 0) + qty;
  if (newQty > available) {
    throw new AppError(`Cannot add more than ${available} available pack(s) to cart.`, 400);
  }

  if (existing) {
    existing.quantity = newQty;
  } else {
    cart.items.push({ product: productId, quantity: qty });
  }

  await cart.save();
  const data = await buildCartResponse(cart);
  res.json({ success: true, message: 'Added to cart.', ...data });
});

export const updateCartItem = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  const qty = Number(req.body.quantity);

  const cart = await Cart.findOne({ user: req.user._id });
  if (!cart) throw new AppError('Cart not found.', 404);

  if (!Number.isInteger(qty) || qty < 0) {
    throw new AppError('Quantity must be a non-negative integer.', 400);
  }

  if (qty === 0) {
    cart.items = cart.items.filter((i) => i.product.toString() !== productId);
  } else {
    const product = await Product.findById(productId);
    if (!product || product.status !== 'active') {
      throw new AppError('Product unavailable.', 404);
    }
    const available = Math.max(0, product.stockQuantity - product.reservedStock);
    if (qty > available) {
      throw new AppError(`Only ${available} pack(s) available in stock.`, 400);
    }
    const item = cart.items.find((i) => i.product.toString() === productId);
    if (!item) throw new AppError('Item not found in cart.', 404);
    item.quantity = qty;
  }

  await cart.save();
  const data = await buildCartResponse(cart);
  res.json({ success: true, message: 'Cart updated.', ...data });
});

export const removeFromCart = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  const cart = await Cart.findOne({ user: req.user._id });
  if (!cart) throw new AppError('Cart not found.', 404);

  cart.items = cart.items.filter((i) => i.product.toString() !== productId);
  await cart.save();

  const data = await buildCartResponse(cart);
  res.json({ success: true, message: 'Item removed from cart.', ...data });
});

export const applyCouponToCart = asyncHandler(async (req, res) => {
  const { code } = req.body;
  if (!code) throw new AppError('Coupon code is required.', 400);

  const cart = await Cart.findOne({ user: req.user._id });
  if (!cart || cart.items.length === 0) {
    throw new AppError('Add items to your cart before applying a coupon.', 400);
  }

  const basePricing = await calculateOrderPricing(cart.items, '', req.user._id);
  await validateCouponForUser(code, basePricing.pricing.sellingTotal, req.user._id);

  cart.appliedCouponCode = code.toUpperCase().trim();
  await cart.save();

  const data = await buildCartResponse(cart);
  res.json({ success: true, message: `Coupon ${cart.appliedCouponCode} applied!`, ...data });
});

export const removeCouponFromCart = asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({ user: req.user._id });
  if (cart) {
    cart.appliedCouponCode = '';
    await cart.save();
  }
  const data = cart ? await buildCartResponse(cart) : { items: [], pricing: {} };
  res.json({ success: true, message: 'Coupon removed.', ...data });
});

export const clearCart = asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({ user: req.user._id });
  if (cart) {
    cart.items = [];
    cart.appliedCouponCode = '';
    await cart.save();
  }
  res.json({ success: true, message: 'Cart cleared.', items: [] });
});

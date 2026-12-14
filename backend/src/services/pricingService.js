import { Product } from '../models/Product.js';
import { Coupon } from '../models/Coupon.js';
import { AdminSetting } from '../models/AdminSetting.js';
import { AppError } from '../utils/errors.js';

export function getUnitPriceForQuantity(product, quantity) {
  let unitPrice = product.sellingPrice;
  if (Array.isArray(product.wholesaleTiers) && product.wholesaleTiers.length > 0) {
    const eligibleTiers = product.wholesaleTiers
      .filter((t) => quantity >= t.minQty)
      .sort((a, b) => b.minQty - a.minQty);
    if (eligibleTiers.length > 0 && eligibleTiers[0].pricePerUnit < unitPrice) {
      unitPrice = eligibleTiers[0].pricePerUnit;
    }
  }
  return unitPrice;
}

export async function validateCouponForUser(code, orderAmount, userId) {
  if (!code) return null;
  const coupon = await Coupon.findOne({ code: code.toUpperCase().trim(), isActive: true });
  if (!coupon) {
    throw new AppError('Invalid or inactive coupon code.', 400);
  }
  const now = new Date();
  if (coupon.validFrom && now < coupon.validFrom) {
    throw new AppError('This coupon is not active yet.', 400);
  }
  if (coupon.validUntil && now > coupon.validUntil) {
    throw new AppError('This coupon has expired.', 400);
  }
  if (coupon.usedCount >= coupon.usageLimit) {
    throw new AppError('This coupon has reached its maximum usage limit.', 400);
  }
  if (orderAmount < coupon.minOrderValue) {
    throw new AppError(
      `Minimum order value of ₹${coupon.minOrderValue} is required for coupon ${coupon.code}.`,
      400
    );
  }

  if (userId) {
    const userUsage = coupon.usedBy.find((u) => u.user?.toString() === userId.toString());
    if (userUsage && userUsage.count >= coupon.perUserLimit) {
      throw new AppError('You have already used this coupon the maximum number of times.', 400);
    }
  }

  let discount = 0;
  if (coupon.discountType === 'percentage') {
    discount = Math.round((orderAmount * coupon.discountValue) / 100);
    if (coupon.maxDiscountAmount > 0) {
      discount = Math.min(discount, coupon.maxDiscountAmount);
    }
  } else {
    discount = coupon.discountValue;
  }

  discount = Math.min(discount, orderAmount);
  return { coupon, discount };
}

export async function calculateOrderPricing(rawItems, couponCode = '', userId = null) {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    throw new AppError('Your cart is empty.', 400);
  }

  const settings = await AdminSetting.findOne({ key: 'global' });
  const shippingFee = settings?.shippingCharges ?? 49;
  const freeShippingThreshold = settings?.freeShippingThreshold ?? 499;

  const productIds = rawItems.map((i) => i.product?._id || i.product);
  const products = await Product.find({ _id: { $in: productIds } });
  const productMap = new Map(products.map((p) => [p._id.toString(), p]));

  const computedItems = [];
  let itemsSubtotal = 0;
  let productDiscount = 0;
  let sellingTotal = 0;

  for (const raw of rawItems) {
    const pid = String(raw.product?._id || raw.product);
    const qty = Number(raw.quantity);
    if (!Number.isInteger(qty) || qty < 1) {
      throw new AppError('Quantity must be a positive integer.', 400);
    }
    const product = productMap.get(pid);
    if (!product || product.status !== 'active') {
      throw new AppError(`Product is unavailable or discontinued.`, 400);
    }
    const available = Math.max(0, product.stockQuantity - product.reservedStock);
    if (qty > available) {
      throw new AppError(
        `Only ${available} pack(s) of "${product.name}" available in stock.`,
        400
      );
    }

    const unitPrice = getUnitPriceForQuantity(product, qty);
    const regularTotal = product.regularPrice * qty;
    const lineSellingTotal = unitPrice * qty;
    const lineDiscount = Math.max(0, regularTotal - lineSellingTotal);

    const gstRate = product.gstRate ?? settings?.defaultGstRate ?? 5;
    // Selling price is GST-inclusive or GST-exclusive? Let's compute transparent tax breakdown:
    // Taxable value = lineSellingTotal / (1 + gstRate/100), GST = lineSellingTotal - Taxable
    const taxableAmount = Number((lineSellingTotal / (1 + gstRate / 100)).toFixed(2));
    const gstAmount = Number((lineSellingTotal - taxableAmount).toFixed(2));

    itemsSubtotal += regularTotal;
    productDiscount += lineDiscount;
    sellingTotal += lineSellingTotal;

    computedItems.push({
      product: product._id,
      name: product.name,
      sku: product.sku,
      image: product.images?.[0]?.url || '',
      weight: product.weight,
      packSize: product.packSize,
      hsnCode: product.hsnCode || '56012190',
      gstRate,
      quantity: qty,
      regularPrice: product.regularPrice,
      unitPrice,
      discountAmount: lineDiscount,
      taxableAmount,
      gstAmount,
      lineTotal: lineSellingTotal,
    });
  }

  let couponDiscount = 0;
  let appliedCoupon = null;
  if (couponCode) {
    const result = await validateCouponForUser(couponCode, sellingTotal, userId);
    appliedCoupon = result.coupon;
    couponDiscount = result.discount;
  }

  const afterCouponTotal = Math.max(0, sellingTotal - couponDiscount);
  const deliveryCharges = afterCouponTotal >= freeShippingThreshold || afterCouponTotal === 0 ? 0 : shippingFee;

  // Adjust taxable & GST proportionally if coupon applied
  const ratio = sellingTotal > 0 ? afterCouponTotal / sellingTotal : 1;
  const taxableTotal = Number(
    computedItems.reduce((acc, item) => acc + item.taxableAmount * ratio, 0).toFixed(2)
  );
  const gstTotal = Number((afterCouponTotal - taxableTotal).toFixed(2));
  const cgstTotal = Number((gstTotal / 2).toFixed(2));
  const sgstTotal = Number((gstTotal - cgstTotal).toFixed(2));
  const grandTotal = Math.round((afterCouponTotal + deliveryCharges) * 100) / 100;

  return {
    items: computedItems,
    appliedCoupon,
    pricing: {
      itemsSubtotal,
      productDiscount,
      couponCode: appliedCoupon ? appliedCoupon.code : '',
      couponDiscount,
      sellingTotal,
      taxableTotal,
      gstTotal,
      cgstTotal,
      sgstTotal,
      deliveryCharges,
      freeShippingThreshold,
      grandTotal,
    },
  };
}

import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Trash2, Minus, Plus, Tag, ShoppingBag, ArrowRight, X } from 'lucide-react';
import {
  fetchCart,
  updateCartQty,
  removeFromCart,
  applyCoupon,
  removeCoupon,
} from '../../store/slices/cartSlice';
import { addToast } from '../../store/slices/uiSlice';
import api from '../../lib/api';

export default function CartPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { items, pricing, appliedCouponCode } = useSelector((state) => state.cart);
  const [couponInput, setCouponInput] = useState('');
  const [activeCoupons, setActiveCoupons] = useState([]);

  useEffect(() => {
    dispatch(fetchCart());
    api.get('/coupons/active').then((res) => setActiveCoupons(res.data.coupons || [])).catch(() => {});
  }, [dispatch]);

  const handleQty = async (productId, qty) => {
    const res = await dispatch(updateCartQty({ productId, quantity: qty }));
    if (res.meta.requestStatus === 'rejected') {
      dispatch(addToast({ type: 'error', message: res.payload }));
    }
  };

  const handleApplyCoupon = async (codeToApply) => {
    const code = (codeToApply || couponInput).trim();
    if (!code) return;
    const res = await dispatch(applyCoupon(code));
    if (res.meta.requestStatus === 'fulfilled') {
      dispatch(addToast({ message: `Coupon ${code.toUpperCase()} applied!` }));
      setCouponInput('');
    } else {
      dispatch(addToast({ type: 'error', message: res.payload }));
    }
  };

  if (items.length === 0) {
    return (
      <div className="card p-12 text-center">
        <ShoppingBag className="mx-auto mb-4 h-16 w-16 text-orange-300" />
        <h1 className="font-display text-2xl font-bold text-gray-900">Your Shopping Cart is Empty</h1>
        <p className="mt-2 text-sm text-gray-500">
          Add pure unbleached cotton wicks, ghee battis, or festival combos to begin checkout.
        </p>
        <Link to="/products" className="btn-primary mt-6">
          Browse Cotton Wicks
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold text-gray-900">
        Shopping Cart ({items.reduce((s, i) => s + i.quantity, 0)} items)
      </h1>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Cart Items */}
        <div className="space-y-4 lg:col-span-8">
          {items.map(({ product, quantity }) => {
            const avail = Math.max(0, (product.stockQuantity || 0) - (product.reservedStock || 0));
            return (
              <div key={product._id} className="card flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
                <Link to={`/products/${product._id}`} className="shrink-0">
                  <img
                    src={product.images?.[0]?.url || '/images/wicks/regular.svg'}
                    alt={product.name}
                    className="h-24 w-24 rounded-xl bg-orange-50 object-contain p-2"
                  />
                </Link>

                <div className="flex-1 min-w-0">
                  <Link
                    to={`/products/${product._id}`}
                    className="text-sm font-bold text-gray-900 hover:text-orange-600"
                  >
                    {product.name}
                  </Link>
                  <p className="mt-0.5 text-xs text-gray-500">
                    {product.packSize} wicks • {product.weight} • Stock: {avail}
                  </p>
                  <div className="mt-2 flex items-baseline gap-2">
                    <span className="text-base font-extrabold text-gray-900">
                      ₹{product.sellingPrice}
                    </span>
                    {product.regularPrice > product.sellingPrice && (
                      <span className="text-xs text-gray-400 line-through">
                        ₹{product.regularPrice}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4 sm:justify-end">
                  <div className="flex items-center rounded-xl border border-gray-200">
                    <button
                      onClick={() => handleQty(product._id, quantity - 1)}
                      className="p-2 text-gray-600 hover:text-orange-600"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-8 text-center text-sm font-bold">{quantity}</span>
                    <button
                      onClick={() => handleQty(product._id, quantity + 1)}
                      disabled={quantity >= avail}
                      className="p-2 text-gray-600 hover:text-orange-600 disabled:opacity-30"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <p className="w-20 text-right text-sm font-extrabold text-gray-900">
                    ₹{product.sellingPrice * quantity}
                  </p>

                  <button
                    onClick={() => dispatch(removeFromCart(product._id))}
                    className="rounded-lg p-2 text-gray-400 hover:bg-red-50 hover:text-red-600"
                    title="Remove item"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Summary & Coupons */}
        <div className="space-y-4 lg:col-span-4">
          {/* Coupon Box */}
          <div className="card p-4">
            <h3 className="mb-2 flex items-center gap-1.5 text-sm font-bold text-gray-900">
              <Tag className="h-4 w-4 text-orange-600" /> Apply Coupon Code
            </h3>
            {appliedCouponCode ? (
              <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800">
                <span>Applied: {appliedCouponCode} (-₹{pricing.couponDiscount})</span>
                <button onClick={() => dispatch(removeCoupon())} className="text-red-600">
                  <X className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <div className="flex gap-2">
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  placeholder="Enter code (e.g. SACRED10)"
                  className="input-field !py-2 text-xs uppercase"
                />
                <button
                  onClick={() => handleApplyCoupon()}
                  className="btn-secondary !px-3 !py-2 text-xs"
                >
                  Apply
                </button>
              </div>
            )}

            {activeCoupons.length > 0 && !appliedCouponCode && (
              <div className="mt-3 space-y-1.5">
                <p className="text-[11px] font-semibold text-gray-500">Available Offers:</p>
                {activeCoupons.map((c) => (
                  <button
                    key={c._id}
                    onClick={() => handleApplyCoupon(c.code)}
                    className="flex w-full items-center justify-between rounded-lg border border-dashed border-orange-300 bg-orange-50/50 px-2.5 py-1.5 text-left text-[11px] hover:bg-orange-50"
                  >
                    <span>
                      <strong className="text-orange-700">{c.code}</strong> — {c.description}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Price Details */}
          <div className="card p-5">
            <h3 className="mb-4 text-base font-bold text-gray-900">Price Details</h3>
            <div className="space-y-2.5 text-sm">
              <div className="flex justify-between text-gray-600">
                <span>MRP Subtotal</span>
                <span>₹{pricing.itemsSubtotal}</span>
              </div>
              <div className="flex justify-between text-emerald-700">
                <span>Product Discount</span>
                <span>-₹{pricing.productDiscount}</span>
              </div>
              {pricing.couponDiscount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Coupon ({pricing.couponCode})</span>
                  <span>-₹{pricing.couponDiscount}</span>
                </div>
              )}
              <div className="flex justify-between text-xs text-gray-500">
                <span>Included GST (CGST + SGST)</span>
                <span>₹{pricing.gstTotal}</span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span>Delivery Charges</span>
                <span className={pricing.deliveryCharges === 0 ? 'font-bold text-emerald-700' : ''}>
                  {pricing.deliveryCharges === 0 ? 'FREE' : `₹${pricing.deliveryCharges}`}
                </span>
              </div>

              <div className="border-t border-gray-100 pt-3 flex justify-between text-base font-extrabold text-gray-900">
                <span>Total Payable</span>
                <span className="text-orange-600">₹{pricing.grandTotal}</span>
              </div>
            </div>

            {pricing.deliveryCharges > 0 && (
              <p className="mt-3 rounded-lg bg-orange-50 px-3 py-2 text-[11px] font-medium text-orange-800">
                Add ₹{Math.max(0, pricing.freeShippingThreshold - pricing.sellingTotal)} more for FREE shipping!
              </p>
            )}

            <button
              onClick={() => navigate('/customer/checkout')}
              className="btn-primary mt-5 w-full py-3"
            >
              Proceed to Checkout <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

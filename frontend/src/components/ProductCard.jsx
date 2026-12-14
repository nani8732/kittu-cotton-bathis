import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Heart, ShoppingCart, Star, Scale, Zap, Package } from 'lucide-react';
import { addToCart } from '../store/slices/cartSlice';
import { toggleWishlist } from '../store/slices/wishlistSlice';
import { addToast, toggleCompareItem } from '../store/slices/uiSlice';

export default function ProductCard({ product }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);
  const wishlist = useSelector((state) => state.wishlist.products);
  const compareItems = useSelector((state) => state.ui.compareItems);

  const isWishlisted = wishlist.some((p) => p._id === product._id);
  const isCompared = compareItems.some((p) => p._id === product._id);
  const available = Math.max(0, (product.stockQuantity || 0) - (product.reservedStock || 0));
  const outOfStock = available <= 0;
  const imageUrl = product.images?.[0]?.url || '/images/wicks/regular.svg';

  const handleAddToCart = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      dispatch(addToast({ type: 'info', message: 'Please sign in to add items to your cart.' }));
      navigate('/login');
      return;
    }
    const res = await dispatch(addToCart({ productId: product._id, quantity: 1 }));
    if (res.meta.requestStatus === 'fulfilled') {
      dispatch(addToast({ message: `Added "${product.name}" to cart!` }));
    } else {
      dispatch(addToast({ type: 'error', message: res.payload || 'Could not add to cart' }));
    }
  };

  const handleBuyNow = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      navigate('/login');
      return;
    }
    const res = await dispatch(addToCart({ productId: product._id, quantity: 1 }));
    if (res.meta.requestStatus === 'fulfilled') {
      navigate('/customer/checkout');
    } else {
      dispatch(addToast({ type: 'error', message: res.payload || 'Unable to proceed' }));
    }
  };

  const handleWishlist = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      dispatch(addToast({ type: 'info', message: 'Please sign in to save to wishlist.' }));
      navigate('/login');
      return;
    }
    const res = await dispatch(toggleWishlist(product._id));
    if (res.meta.requestStatus === 'fulfilled') {
      dispatch(
        addToast({
          message: res.payload.action === 'added' ? 'Saved to wishlist' : 'Removed from wishlist',
        })
      );
    }
  };

  const handleCompare = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isCompared && compareItems.length >= 3) {
      dispatch(addToast({ type: 'info', message: 'You can compare up to 3 products at once.' }));
      return;
    }
    dispatch(toggleCompareItem(product));
  };

  return (
    <div className="card group relative flex flex-col overflow-hidden hover:-translate-y-0.5 hover:border-orange-200 hover:shadow-soft">
      {/* Badges */}
      <div className="absolute left-3 top-3 z-10 flex flex-col gap-1.5">
        {product.discountPercentage > 0 && (
          <span className="rounded-lg bg-orange-600 px-2.5 py-0.5 text-xs font-bold text-white shadow-sm">
            {product.discountPercentage}% OFF
          </span>
        )}
        {product.isFlashSale && (
          <span className="inline-flex items-center gap-1 rounded-lg bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800">
            <Zap className="h-3 w-3 fill-amber-500 text-amber-600" /> Flash Deal
          </span>
        )}
      </div>

      {/* Quick Actions */}
      <div className="absolute right-3 top-3 z-10 flex flex-col gap-1.5">
        <button
          onClick={handleWishlist}
          title={isWishlisted ? 'Remove from Wishlist' : 'Add to Wishlist'}
          className={`flex h-8 w-8 items-center justify-center rounded-full border bg-white/95 shadow-sm transition hover:scale-105 ${
            isWishlisted ? 'border-red-200 text-red-500' : 'border-gray-200 text-gray-500 hover:text-red-500'
          }`}
        >
          <Heart className={`h-4 w-4 ${isWishlisted ? 'fill-red-500' : ''}`} />
        </button>
        <button
          onClick={handleCompare}
          title="Compare Product"
          className={`flex h-8 w-8 items-center justify-center rounded-full border bg-white/95 shadow-sm transition hover:scale-105 ${
            isCompared
              ? 'border-orange-300 bg-orange-50 text-orange-600'
              : 'border-gray-200 text-gray-500 hover:text-orange-600'
          }`}
        >
          <Scale className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Image */}
      <Link to={`/products/${product._id}`} className="relative block overflow-hidden bg-orange-50/40 p-4">
        <img
          src={imageUrl}
          alt={product.name}
          className="mx-auto h-48 w-full object-contain transition-transform duration-300 group-hover:scale-105"
          loading="lazy"
        />
        {outOfStock && (
          <div className="absolute inset-0 flex items-center justify-center bg-white/75 backdrop-blur-[1px]">
            <span className="rounded-full bg-red-600 px-3 py-1 text-xs font-bold text-white">
              Out of Stock
            </span>
          </div>
        )}
      </Link>

      {/* Details */}
      <div className="flex flex-1 flex-col p-4">
        <div className="mb-1 flex items-center justify-between gap-2 text-xs text-gray-500">
          <span className="truncate font-medium text-orange-700">
            {product.category?.name || product.productType}
          </span>
          <span className="inline-flex shrink-0 items-center gap-1 rounded bg-emerald-50 px-1.5 py-0.5 font-semibold text-emerald-700">
            {product.averageRating || 4.7} <Star className="h-3 w-3 fill-emerald-600 text-emerald-600" />
          </span>
        </div>

        <Link
          to={`/products/${product._id}`}
          className="mb-1.5 line-clamp-2 text-sm font-bold text-gray-900 transition hover:text-orange-600"
        >
          {product.name}
        </Link>

        <p className="mb-3 line-clamp-2 text-xs text-gray-500">{product.shortDescription}</p>

        {/* Pack specs pills */}
        <div className="mb-3 flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-gray-600">
          <span className="inline-flex items-center gap-1 rounded-md bg-gray-100 px-2 py-0.5">
            <Package className="h-3 w-3 text-orange-600" /> {product.packSize} wicks
          </span>
          <span className="rounded-md bg-gray-100 px-2 py-0.5">{product.weight}</span>
          {available > 0 && available <= (product.lowStockThreshold || 20) && (
            <span className="rounded-md bg-amber-50 px-2 py-0.5 text-amber-700">
              Only {available} left
            </span>
          )}
        </div>

        {/* Price & Actions */}
        <div className="mt-auto border-t border-gray-100 pt-3">
          <div className="mb-3 flex items-baseline gap-2">
            <span className="text-lg font-extrabold text-gray-900">₹{product.sellingPrice}</span>
            {product.regularPrice > product.sellingPrice && (
              <span className="text-xs text-gray-400 line-through">₹{product.regularPrice}</span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={handleAddToCart}
              disabled={outOfStock}
              className="btn-secondary !px-2.5 !py-2 text-xs"
            >
              <ShoppingCart className="h-3.5 w-3.5" /> Add
            </button>
            <button
              onClick={handleBuyNow}
              disabled={outOfStock}
              className="btn-primary !px-2.5 !py-2 text-xs"
            >
              Buy Now
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

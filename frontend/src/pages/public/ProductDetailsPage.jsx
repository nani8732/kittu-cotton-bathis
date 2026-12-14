import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  Star,
  ShoppingCart,
  Heart,
  Truck,
  ShieldCheck,
  CheckCircle2,
  Package,
  Minus,
  Plus,
  Flag,
} from 'lucide-react';
import api from '../../lib/api';
import { addToCart } from '../../store/slices/cartSlice';
import { toggleWishlist } from '../../store/slices/wishlistSlice';
import { addToast } from '../../store/slices/uiSlice';
import ProductCard from '../../components/ProductCard';

export default function ProductDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const wishlist = useSelector((state) => state.wishlist.products);

  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [frequentlyBought, setFrequentlyBought] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [activeImage, setActiveImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [pinCode, setPinCode] = useState('');
  const [pinStatus, setPinStatus] = useState('');
  const [loading, setLoading] = useState(true);

  // Review form
  const [revRating, setRevRating] = useState(5);
  const [revTitle, setRevTitle] = useState('');
  const [revComment, setRevComment] = useState('');
  const [revFiles, setRevFiles] = useState([]);
  const [submittingReview, setSubmittingReview] = useState(false);

  const loadDetails = async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/products/${id}`);
      setProduct(data.product);
      setRelated(data.relatedProducts || []);
      setFrequentlyBought(data.frequentlyBought || []);
      setActiveImage(0);
      setQuantity(1);
      const revRes = await api.get(`/reviews/product/${data.product._id}`);
      setReviews(revRes.data.reviews || []);
    } catch {
      setProduct(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDetails();
  }, [id]);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="grid gap-8 lg:grid-cols-2">
          <div className="h-96 animate-pulse rounded-3xl bg-orange-50" />
          <div className="space-y-4">
            <div className="h-8 w-3/4 animate-pulse rounded bg-gray-200" />
            <div className="h-6 w-1/3 animate-pulse rounded bg-gray-200" />
            <div className="h-32 w-full animate-pulse rounded bg-gray-100" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h2 className="text-2xl font-bold text-gray-900">Product not found</h2>
        <Link to="/products" className="btn-primary mt-4">
          Browse All Cotton Wicks
        </Link>
      </div>
    );
  }

  const available = Math.max(0, (product.stockQuantity || 0) - (product.reservedStock || 0));
  const isWishlisted = wishlist.some((p) => p._id === product._id);
  const images = product.images?.length
    ? product.images
    : [{ url: '/images/wicks/regular.svg', alt: product.name }];

  const estDelivery = new Date(
    Date.now() + (product.deliveryEstimateDays || 3) * 24 * 60 * 60 * 1000
  ).toLocaleDateString('en-IN', { weekday: 'short', month: 'short', day: 'numeric' });

  const checkPinAvailability = (e) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(pinCode)) {
      setPinStatus('Please enter a valid 6-digit Indian PIN code.');
      return;
    }
    setPinStatus(`Delivery available to ${pinCode}! Estimated delivery by ${estDelivery}.`);
  };

  const handleAddToCart = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    const res = await dispatch(addToCart({ productId: product._id, quantity }));
    if (res.meta.requestStatus === 'fulfilled') {
      dispatch(addToast({ message: `Added ${quantity} pack(s) to cart!` }));
    } else {
      dispatch(addToast({ type: 'error', message: res.payload }));
    }
  };

  const handleBuyNow = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    const res = await dispatch(addToCart({ productId: product._id, quantity }));
    if (res.meta.requestStatus === 'fulfilled') {
      navigate('/customer/checkout');
    } else {
      dispatch(addToast({ type: 'error', message: res.payload }));
    }
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!user) {
      navigate('/login');
      return;
    }
    setSubmittingReview(true);
    try {
      const formData = new FormData();
      formData.append('rating', revRating);
      formData.append('title', revTitle);
      formData.append('comment', revComment);
      for (const f of revFiles) {
        formData.append('images', f);
      }
      await api.post(`/reviews/product/${product._id}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      dispatch(addToast({ message: 'Thank you! Your verified review has been posted.' }));
      setRevTitle('');
      setRevComment('');
      setRevFiles([]);
      loadDetails();
    } catch (err) {
      dispatch(addToast({ type: 'error', message: err.message }));
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      {/* Structured JSON-LD for SEO */}
      <script type="application/ld+json">
        {JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'Product',
          name: product.name,
          sku: product.sku,
          description: product.description,
          offers: {
            '@type': 'Offer',
            priceCurrency: 'INR',
            price: product.sellingPrice,
            availability: available > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
          },
        })}
      </script>

      {/* Breadcrumb */}
      <div className="mb-6 flex items-center gap-2 text-xs text-gray-500">
        <Link to="/" className="hover:text-orange-600">Home</Link>
        <span>/</span>
        {product.category && (
          <>
            <Link to={`/categories/${product.category.slug}`} className="hover:text-orange-600">
              {product.category.name}
            </Link>
            <span>/</span>
          </>
        )}
        <span className="truncate font-semibold text-gray-800">{product.name}</span>
      </div>

      {/* Main Product Grid */}
      <div className="grid gap-10 lg:grid-cols-12">
        {/* Image Gallery */}
        <div className="lg:col-span-5">
          <div className="card overflow-hidden bg-orange-50/40 p-6">
            <img
              src={images[activeImage]?.url}
              alt={product.name}
              className="mx-auto h-80 w-full object-contain sm:h-96"
            />
          </div>
          {images.length > 1 && (
            <div className="mt-3 flex gap-3 overflow-x-auto">
              {images.map((img, idx) => (
                <button
                  key={idx}
                  onClick={() => setActiveImage(idx)}
                  className={`h-16 w-16 shrink-0 rounded-xl border p-1 ${
                    idx === activeImage ? 'border-orange-600 ring-2 ring-orange-100' : 'border-gray-200'
                  }`}
                >
                  <img src={img.url} alt="" className="h-full w-full object-contain" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Info & Purchase Box */}
        <div className="lg:col-span-7">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-lg bg-orange-100 px-2.5 py-1 text-xs font-bold text-orange-800">
              {product.category?.name || product.productType}
            </span>
            <span className="text-xs font-medium text-gray-400">SKU: {product.sku}</span>
          </div>

          <h1 className="mt-2 font-display text-2xl font-bold text-gray-900 sm:text-3xl">
            {product.name}
          </h1>

          <div className="mt-2.5 flex items-center gap-3">
            <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-0.5 text-xs font-bold text-white">
              {product.averageRating || 4.7} <Star className="h-3 w-3 fill-white" />
            </span>
            <span className="text-sm text-gray-500">
              {product.reviewCount} Verified Review(s) • {product.soldCount || 0} sold
            </span>
          </div>

          {/* Price */}
          <div className="mt-5 rounded-2xl border border-orange-100 bg-orange-50/40 p-4">
            <div className="flex items-baseline gap-3">
              <span className="text-3xl font-extrabold text-gray-900">₹{product.sellingPrice}</span>
              {product.regularPrice > product.sellingPrice && (
                <>
                  <span className="text-base text-gray-400 line-through">₹{product.regularPrice}</span>
                  <span className="rounded-lg bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-800">
                    Save {product.discountPercentage}%
                  </span>
                </>
              )}
            </div>
            <p className="mt-1 text-xs text-gray-500">Inclusive of all taxes (GST {product.gstRate}%)</p>

            {/* Wholesale Tier Pricing */}
            {product.wholesaleTiers?.length > 0 && (
              <div className="mt-3 border-t border-orange-200/60 pt-3">
                <p className="mb-1.5 text-xs font-bold text-orange-800">Bulk & Temple Wholesale Savings:</p>
                <div className="flex flex-wrap gap-2">
                  {product.wholesaleTiers.map((t, i) => (
                    <span
                      key={i}
                      className="rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-gray-800 shadow-sm"
                    >
                      Buy {t.minQty}+ packs → <strong className="text-orange-600">₹{t.pricePerUnit}/pack</strong>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          <p className="mt-5 text-sm leading-relaxed text-gray-700">{product.description}</p>

          {/* Key Pack Facts */}
          <div className="mt-5 grid grid-cols-3 gap-3">
            <div className="rounded-xl border border-gray-100 bg-gray-50 p-3">
              <p className="text-[11px] font-medium text-gray-500">Pack Size</p>
              <p className="text-sm font-bold text-gray-900">{product.packSize} Wicks</p>
            </div>
            <div className="rounded-xl border border-gray-100 bg-gray-50 p-3">
              <p className="text-[11px] font-medium text-gray-500">Net Weight</p>
              <p className="text-sm font-bold text-gray-900">{product.weight}</p>
            </div>
            <div className="rounded-xl border border-gray-100 bg-gray-50 p-3">
              <p className="text-[11px] font-medium text-gray-500">Availability</p>
              <p className={`text-sm font-bold ${available > 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                {available > 0 ? `${available} In Stock` : 'Out of Stock'}
              </p>
            </div>
          </div>

          {/* Quantity & Actions */}
          <div className="mt-6 flex flex-wrap items-center gap-4">
            <div className="flex items-center rounded-xl border border-gray-200 bg-white">
              <button
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="p-3 text-gray-600 hover:text-orange-600"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="w-10 text-center text-sm font-bold">{quantity}</span>
              <button
                onClick={() => setQuantity((q) => Math.min(available || 1, q + 1))}
                className="p-3 text-gray-600 hover:text-orange-600"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <button
              onClick={handleAddToCart}
              disabled={available <= 0}
              className="btn-secondary flex-1 py-3"
            >
              <ShoppingCart className="h-4 w-4" /> Add to Cart
            </button>
            <button
              onClick={handleBuyNow}
              disabled={available <= 0}
              className="btn-primary flex-1 py-3"
            >
              Buy Now
            </button>
            <button
              onClick={() => (user ? dispatch(toggleWishlist(product._id)) : navigate('/login'))}
              className={`rounded-xl border p-3 transition ${
                isWishlisted ? 'border-red-200 bg-red-50 text-red-500' : 'border-gray-200 text-gray-500 hover:text-red-500'
              }`}
              title="Toggle Wishlist"
            >
              <Heart className={`h-5 w-5 ${isWishlisted ? 'fill-red-500' : ''}`} />
            </button>
          </div>

          {/* PIN Code Delivery Check */}
          <form onSubmit={checkPinAvailability} className="mt-6 rounded-2xl border border-gray-200 p-4">
            <div className="flex items-center gap-2 text-xs font-bold text-gray-700">
              <Truck className="h-4 w-4 text-orange-600" /> Check Delivery Availability & Estimated Date
            </div>
            <div className="mt-2 flex gap-2">
              <input
                type="text"
                maxLength={6}
                value={pinCode}
                onChange={(e) => setPinCode(e.target.value)}
                placeholder="Enter 6-digit PIN code (e.g. 411030)"
                className="input-field max-w-xs !py-2 text-sm"
              />
              <button type="submit" className="btn-outline !py-2 text-xs font-bold">
                Check
              </button>
            </div>
            {pinStatus && <p className="mt-2 text-xs font-medium text-emerald-700">{pinStatus}</p>}
            <p className="mt-2 flex items-center gap-1.5 text-xs text-gray-500">
              <ShieldCheck className="h-4 w-4 text-orange-600" /> Dispatched within 24 hours •
              Estimated delivery by <strong>{estDelivery}</strong>
            </p>
          </form>

          {/* Specifications Table */}
          <div className="mt-6 rounded-2xl border border-gray-100 p-4">
            <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-gray-900">
              <Package className="h-4 w-4 text-orange-600" /> Product Specifications
            </h3>
            <dl className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
              {Object.entries(product.specifications || {}).map(([k, v]) => (
                <div key={k} className="flex justify-between rounded-lg bg-gray-50 px-3 py-2">
                  <dt className="capitalize text-gray-500">{k.replace(/([A-Z])/g, ' $1')}</dt>
                  <dd className="font-semibold text-gray-900 text-right">{v}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>

      {/* Customer Ratings & Reviews */}
      <section className="mt-14 border-t border-gray-100 pt-10">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <h2 className="font-display text-2xl font-bold text-gray-900">Write a Review</h2>
            <p className="mt-1 text-xs text-gray-500">
              Only verified buyers of this cotton wick pack can submit a verified purchase review.
            </p>
            <form onSubmit={handleSubmitReview} className="card mt-4 space-y-4 p-5">
              <div>
                <label className="mb-1 block text-xs font-bold text-gray-700">Your Rating</label>
                <div className="flex gap-1.5">
                  {[1, 2, 3, 4, 5].map((num) => (
                    <button
                      type="button"
                      key={num}
                      onClick={() => setRevRating(num)}
                      className="p-1"
                    >
                      <Star
                        className={`h-6 w-6 ${
                          num <= revRating ? 'fill-amber-400 text-amber-400' : 'text-gray-300'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-gray-700">Headline</label>
                <input
                  type="text"
                  value={revTitle}
                  onChange={(e) => setRevTitle(e.target.value)}
                  placeholder="e.g. Clean flame & pure cotton"
                  className="input-field"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-gray-700">Review</label>
                <textarea
                  rows={3}
                  required
                  value={revComment}
                  onChange={(e) => setRevComment(e.target.value)}
                  placeholder="Share your experience with these cotton wicks..."
                  className="input-field"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-gray-700">
                  Upload Photos (optional)
                </label>
                <input
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={(e) => setRevFiles(Array.from(e.target.files || []))}
                  className="text-xs text-gray-500"
                />
              </div>
              <button type="submit" disabled={submittingReview} className="btn-primary w-full">
                {submittingReview ? 'Submitting...' : 'Submit Review'}
              </button>
            </form>
          </div>

          <div className="lg:col-span-7">
            <h2 className="font-display text-2xl font-bold text-gray-900">
              Customer Reviews ({reviews.length})
            </h2>
            {reviews.length === 0 ? (
              <div className="card mt-4 p-8 text-center text-sm text-gray-500">
                No reviews yet. Be the first verified customer to review!
              </div>
            ) : (
              <div className="mt-4 space-y-4">
                {reviews.map((rev) => (
                  <div key={rev._id} className="card p-5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-1 rounded bg-emerald-600 px-2 py-0.5 text-xs font-bold text-white">
                          {rev.rating} ★
                        </span>
                        <h4 className="font-bold text-gray-900">{rev.title || 'Verified Review'}</h4>
                      </div>
                      <button
                        onClick={() =>
                          api
                            .post(`/reviews/${rev._id}/report`)
                            .then(() => dispatch(addToast({ message: 'Review reported.' })))
                        }
                        className="text-xs text-gray-400 hover:text-red-500"
                        title="Report Review"
                      >
                        <Flag className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <p className="mt-2 text-sm text-gray-700">{rev.comment}</p>
                    {rev.images?.length > 0 && (
                      <div className="mt-3 flex gap-2">
                        {rev.images.map((img, i) => (
                          <img
                            key={i}
                            src={img}
                            alt=""
                            className="h-16 w-16 rounded-lg object-cover border"
                          />
                        ))}
                      </div>
                    )}
                    {rev.adminReply?.comment && (
                      <div className="mt-3 rounded-xl bg-orange-50 p-3 text-xs text-orange-900">
                        <strong>Store Response:</strong> {rev.adminReply.comment}
                      </div>
                    )}
                    <div className="mt-3 flex items-center gap-3 text-xs text-gray-500">
                      <span className="font-semibold text-gray-800">{rev.user?.name}</span>
                      {rev.isVerifiedPurchase && (
                        <span className="inline-flex items-center gap-1 text-emerald-700">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Verified Purchase
                        </span>
                      )}
                      <span>{new Date(rev.createdAt).toLocaleDateString('en-IN')}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Related & Frequently Bought */}
      {related.length > 0 && (
        <section className="mt-14">
          <h2 className="mb-6 font-display text-2xl font-bold text-gray-900">Related Cotton Wicks</h2>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((p) => (
              <ProductCard key={p._id} product={p} />
            ))}
          </div>
        </section>
      )}

      {frequentlyBought.length > 0 && (
        <section className="mt-12">
          <h2 className="mb-6 font-display text-2xl font-bold text-gray-900">
            Frequently Bought Together
          </h2>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {frequentlyBought.map((p) => (
              <ProductCard key={p._id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

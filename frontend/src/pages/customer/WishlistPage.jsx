import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Heart, ShoppingCart, Trash2 } from 'lucide-react';
import { fetchWishlist, toggleWishlist, moveWishlistToCart } from '../../store/slices/wishlistSlice';
import { fetchCart } from '../../store/slices/cartSlice';
import { addToast } from '../../store/slices/uiSlice';

export default function WishlistPage() {
  const dispatch = useDispatch();
  const products = useSelector((state) => state.wishlist.products);

  useEffect(() => {
    dispatch(fetchWishlist());
  }, [dispatch]);

  const handleMoveToCart = async (productId) => {
    const res = await dispatch(moveWishlistToCart(productId));
    if (res.meta.requestStatus === 'fulfilled') {
      dispatch(fetchCart());
      dispatch(addToast({ message: 'Moved item to shopping cart!' }));
    } else {
      dispatch(addToast({ type: 'error', message: res.payload }));
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold text-gray-900">
        My Wishlist ({products.length})
      </h1>

      {products.length === 0 ? (
        <div className="card p-12 text-center">
          <Heart className="mx-auto mb-3 h-14 w-14 text-orange-200" />
          <p className="text-lg font-bold text-gray-900">Your Wishlist is Empty</p>
          <p className="mt-1 text-sm text-gray-500">
            Save your favourite pooja cotton wicks here for quick reordering.
          </p>
          <Link to="/products" className="btn-primary mt-5">
            Explore Products
          </Link>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((product) => (
            <div key={product._id} className="card flex flex-col p-4">
              <Link to={`/products/${product._id}`} className="mb-3 rounded-xl bg-orange-50/40 p-4">
                <img
                  src={product.images?.[0]?.url || '/images/wicks/regular.svg'}
                  alt={product.name}
                  className="mx-auto h-36 w-full object-contain"
                />
              </Link>
              <Link
                to={`/products/${product._id}`}
                className="text-sm font-bold text-gray-900 hover:text-orange-600"
              >
                {product.name}
              </Link>
              <p className="mt-1 text-xs text-gray-500">
                {product.packSize} wicks • {product.weight}
              </p>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-base font-extrabold text-gray-900">₹{product.sellingPrice}</span>
                {product.regularPrice > product.sellingPrice && (
                  <span className="text-xs text-gray-400 line-through">₹{product.regularPrice}</span>
                )}
              </div>

              <div className="mt-auto flex gap-2 pt-4">
                <button
                  onClick={() => handleMoveToCart(product._id)}
                  className="btn-primary flex-1 !py-2 text-xs"
                >
                  <ShoppingCart className="h-3.5 w-3.5" /> Move to Cart
                </button>
                <button
                  onClick={() => dispatch(toggleWishlist(product._id))}
                  className="btn-outline !px-3 !py-2 text-red-600 hover:bg-red-50"
                  title="Remove"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

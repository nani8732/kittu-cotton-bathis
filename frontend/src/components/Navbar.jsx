import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  Search,
  ShoppingCart,
  Heart,
  User,
  Bell,
  Menu,
  X,
  LogOut,
  ShieldCheck,
  Package,
  ChevronDown,
  Flame,
} from 'lucide-react';
import api from '../lib/api';
import { logoutUser } from '../store/slices/authSlice';
import { resetLocalCart } from '../store/slices/cartSlice';
import { resetLocalWishlist } from '../store/slices/wishlistSlice';

export default function Navbar() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);
  const cartItems = useSelector((state) => state.cart.items);
  const wishlist = useSelector((state) => state.wishlist.products);

  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState({ products: [], categories: [] });
  const [showDropdown, setShowDropdown] = useState(false);
  const [categories, setCategories] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const searchRef = useRef(null);

  const cartCount = cartItems.reduce((sum, item) => sum + (item.quantity || 0), 0);

  useEffect(() => {
    api
      .get('/categories')
      .then((res) => setCategories(res.data.categories || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!user) {
      setUnreadCount(0);
      return;
    }
    api
      .get('/notifications')
      .then((res) => setUnreadCount(res.data.unreadCount || 0))
      .catch(() => {});
  }, [user]);

  useEffect(() => {
    const handler = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  useEffect(() => {
    const q = searchQuery.trim();
    if (!q) {
      setSuggestions({ products: [], categories: [] });
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const { data } = await api.get(`/products/search/autocomplete?q=${encodeURIComponent(q)}`);
        setSuggestions(data.suggestions || { products: [], categories: [] });
        setShowDropdown(true);
      } catch {
        // ignore
      }
    }, 220);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setShowDropdown(false);
    if (searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
    } else {
      navigate('/products');
    }
  };

  const handleLogout = async () => {
    await dispatch(logoutUser());
    dispatch(resetLocalCart());
    dispatch(resetLocalWishlist());
    setAccountMenuOpen(false);
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40 border-b border-orange-100 bg-white/95 backdrop-blur-md">
      {/* Top Saffron Announcement Strip */}
      <div className="bg-gradient-to-r from-orange-700 via-orange-600 to-saffron-500 px-4 py-1.5 text-center text-xs font-medium text-white">
        <span>Free Delivery on orders above ₹499 • Use code </span>
        <span className="mx-1 rounded bg-white/20 px-1.5 py-0.5 font-bold">SACRED10</span>
        <span> for 10% OFF • Pure Unbleached Pooja Wicks</span>
      </div>

      {/* Main Nav Row */}
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="rounded-xl p-2 text-gray-700 hover:bg-orange-50 lg:hidden"
            aria-label="Toggle Menu"
          >
            {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>

          <Link to="/" className="flex items-center gap-2.5 shrink-0">
            <img src="/logo.svg" alt="Cotton Wicks Store" className="h-10 w-auto" />
          </Link>
        </div>

        {/* Autocomplete Search Bar */}
        <div ref={searchRef} className="relative hidden flex-1 max-w-2xl md:block">
          <form onSubmit={handleSearchSubmit} className="flex">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onFocus={() => searchQuery.trim() && setShowDropdown(true)}
              placeholder="Search cotton wicks, gol batti, phool batti, ghee wicks..."
              className="w-full rounded-l-xl border border-r-0 border-orange-200 bg-orange-50/30 px-4 py-2.5 text-sm outline-none transition focus:border-orange-500 focus:bg-white"
            />
            <button
              type="submit"
              className="flex items-center gap-1.5 rounded-r-xl bg-orange-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-700"
            >
              <Search className="h-4 w-4" />
              <span className="hidden lg:inline">Search</span>
            </button>
          </form>

          {showDropdown &&
            (suggestions.products?.length > 0 || suggestions.categories?.length > 0) && (
              <div className="absolute left-0 right-0 top-full z-50 mt-1.5 overflow-hidden rounded-2xl border border-orange-100 bg-white shadow-xl">
                {suggestions.categories?.length > 0 && (
                  <div className="border-b border-gray-100 bg-orange-50/40 px-4 py-2">
                    <p className="mb-1 text-[11px] font-bold uppercase tracking-wider text-orange-700">
                      Categories
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {suggestions.categories.map((cat) => (
                        <Link
                          key={cat._id}
                          to={`/categories/${cat.slug}`}
                          onClick={() => setShowDropdown(false)}
                          className="rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-gray-700 shadow-sm hover:text-orange-600"
                        >
                          {cat.name}
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
                <div className="divide-y divide-gray-50">
                  {suggestions.products?.map((p) => (
                    <Link
                      key={p._id}
                      to={`/products/${p._id}`}
                      onClick={() => setShowDropdown(false)}
                      className="flex items-center gap-3 px-4 py-2.5 hover:bg-orange-50/50"
                    >
                      <img
                        src={p.images?.[0]?.url || '/images/wicks/regular.svg'}
                        alt={p.name}
                        className="h-10 w-10 rounded-lg object-contain bg-orange-50"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="truncate text-sm font-semibold text-gray-900">{p.name}</p>
                        <p className="text-xs text-gray-500">
                          {p.packSize} wicks • {p.weight}
                        </p>
                      </div>
                      <span className="text-sm font-bold text-orange-600">₹{p.sellingPrice}</span>
                    </Link>
                  ))}
                </div>
              </div>
            )}
        </div>

        {/* Action Icons */}
        <div className="flex items-center gap-1.5 sm:gap-3">
          {user && (
            <Link
              to={user.role === 'admin' ? '/admin/dashboard' : '/customer/notifications'}
              className="relative rounded-xl p-2 text-gray-600 hover:bg-orange-50 hover:text-orange-600"
              title="Notifications"
            >
              <Bell className="h-5 w-5" />
              {unreadCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-orange-600 px-1 text-[10px] font-bold text-white">
                  {unreadCount}
                </span>
              )}
            </Link>
          )}

          <Link
            to="/customer/wishlist"
            className="relative rounded-xl p-2 text-gray-600 hover:bg-orange-50 hover:text-orange-600"
            title="Wishlist"
          >
            <Heart className="h-5 w-5" />
            {wishlist.length > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-orange-600 px-1 text-[10px] font-bold text-white">
                {wishlist.length}
              </span>
            )}
          </Link>

          {user?.role === 'admin' && (
            <Link
              to="/admin/dashboard"
              className="hidden items-center gap-1.5 rounded-xl bg-gray-900 px-3 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-orange-600 sm:inline-flex"
            >
              <ShieldCheck className="h-4 w-4" /> Admin Dashboard
            </Link>
          )}

          {!user && (
            <Link
              to="/admin/login"
              className="hidden items-center gap-1.5 rounded-xl border border-orange-200 bg-orange-50/70 px-3 py-2 text-xs font-bold text-orange-800 transition hover:bg-orange-100 md:inline-flex"
            >
              <ShieldCheck className="h-4 w-4" /> Admin
            </Link>
          )}

          <Link
            to="/customer/cart"
            className="relative flex items-center gap-1.5 rounded-xl bg-orange-50 px-3 py-2 text-sm font-semibold text-orange-700 transition hover:bg-orange-100"
          >
            <ShoppingCart className="h-5 w-5" />
            <span className="hidden sm:inline">Cart</span>
            <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-orange-600 px-1.5 text-xs font-bold text-white">
              {cartCount}
            </span>
          </Link>

          {user ? (
            <div className="relative">
              <button
                onClick={() => setAccountMenuOpen(!accountMenuOpen)}
                className="flex items-center gap-2 rounded-xl border border-gray-200 px-2.5 py-1.5 text-sm font-semibold text-gray-800 hover:border-orange-300"
              >
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-orange-100 text-orange-700">
                  {user.avatar ? (
                    <img src={user.avatar} alt={user.name} className="h-7 w-7 rounded-full object-cover" />
                  ) : (
                    <User className="h-4 w-4" />
                  )}
                </div>
                <span className="hidden max-w-[90px] truncate lg:inline">
                  {user.name.split(' ')[0]}
                </span>
                <ChevronDown className="h-4 w-4 text-gray-400" />
              </button>

              {accountMenuOpen && (
                <div
                  onMouseLeave={() => setAccountMenuOpen(false)}
                  className="absolute right-0 top-full z-50 mt-2 w-56 rounded-2xl border border-gray-100 bg-white p-2 shadow-xl"
                >
                  <div className="border-b border-gray-100 px-3 py-2">
                    <p className="truncate text-sm font-bold text-gray-900">{user.name}</p>
                    <p className="truncate text-xs text-gray-500">{user.email}</p>
                  </div>
                  {user.role === 'admin' && (
                    <Link
                      to="/admin/dashboard"
                      onClick={() => setAccountMenuOpen(false)}
                      className="mt-1 flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-orange-700 hover:bg-orange-50"
                    >
                      <ShieldCheck className="h-4 w-4" /> Admin Dashboard
                    </Link>
                  )}
                  <Link
                    to="/customer/dashboard"
                    onClick={() => setAccountMenuOpen(false)}
                    className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-gray-700 hover:bg-orange-50"
                  >
                    <User className="h-4 w-4" /> Customer Dashboard
                  </Link>
                  <Link
                    to="/customer/orders"
                    onClick={() => setAccountMenuOpen(false)}
                    className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-gray-700 hover:bg-orange-50"
                  >
                    <Package className="h-4 w-4" /> My Orders
                  </Link>
                  <Link
                    to="/customer/profile"
                    onClick={() => setAccountMenuOpen(false)}
                    className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-gray-700 hover:bg-orange-50"
                  >
                    <Flame className="h-4 w-4" /> Profile & Addresses
                  </Link>
                  <button
                    onClick={handleLogout}
                    className="mt-1 flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
                  >
                    <LogOut className="h-4 w-4" /> Sign Out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link to="/login" className="btn-outline !px-3.5 !py-2 text-xs sm:text-sm">
                Sign In
              </Link>
              <Link to="/register" className="btn-primary hidden !px-3.5 !py-2 text-xs sm:inline-flex sm:text-sm">
                Register
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Category Strip (Desktop) */}
      <nav className="hidden border-t border-gray-100 bg-orange-50/40 lg:block">
        <div className="mx-auto flex max-w-7xl items-center gap-1 overflow-x-auto px-6 py-2 text-xs font-semibold text-gray-700">
          <Link
            to="/products"
            className="shrink-0 rounded-lg px-3 py-1.5 text-orange-700 hover:bg-orange-100"
          >
            All Cotton Wicks
          </Link>
          {categories.slice(0, 8).map((cat) => (
            <Link
              key={cat._id}
              to={`/categories/${cat.slug}`}
              className="shrink-0 rounded-lg px-2.5 py-1.5 transition hover:bg-white hover:text-orange-600"
            >
              {cat.name}
            </Link>
          ))}
          <Link
            to="/contact"
            className="ml-auto shrink-0 rounded-lg px-3 py-1.5 text-orange-700 hover:bg-white"
          >
            Bulk / Temple Orders
          </Link>
          <Link
            to={user?.role === 'admin' ? '/admin/dashboard' : '/admin/login'}
            className="shrink-0 rounded-lg px-3 py-1.5 text-gray-700 hover:bg-white hover:text-orange-600"
          >
            Admin Dashboard
          </Link>
        </div>
      </nav>

      {/* Mobile Search + Drawer */}
      <div className="border-t border-gray-100 px-4 py-2 md:hidden">
        <form onSubmit={handleSearchSubmit} className="flex">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search pure cotton wicks..."
            className="w-full rounded-l-xl border border-r-0 border-orange-200 px-3 py-2 text-sm outline-none"
          />
          <button type="submit" className="rounded-r-xl bg-orange-600 px-4 text-white">
            <Search className="h-4 w-4" />
          </button>
        </form>
      </div>

      {mobileMenuOpen && (
        <div className="border-t border-orange-100 bg-white px-4 py-4 lg:hidden">
          <div className="flex flex-col gap-1.5">
            <Link
              to="/products"
              onClick={() => setMobileMenuOpen(false)}
              className="rounded-xl px-3 py-2 text-sm font-semibold text-orange-700 bg-orange-50"
            >
              Browse All Products
            </Link>
            {categories.map((cat) => (
              <Link
                key={cat._id}
                to={`/categories/${cat.slug}`}
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-xl px-3 py-2 text-sm text-gray-700 hover:bg-orange-50"
              >
                {cat.name}
              </Link>
            ))}
            <div className="my-2 border-t border-gray-100" />
            <Link to="/about" onClick={() => setMobileMenuOpen(false)} className="px-3 py-1.5 text-sm text-gray-600">
              About Us
            </Link>
            <Link to="/contact" onClick={() => setMobileMenuOpen(false)} className="px-3 py-1.5 text-sm text-gray-600">
              Contact & Bulk Orders
            </Link>
            <Link to="/faq" onClick={() => setMobileMenuOpen(false)} className="px-3 py-1.5 text-sm text-gray-600">
              FAQs
            </Link>
            <Link
              to={user?.role === 'admin' ? '/admin/dashboard' : '/admin/login'}
              onClick={() => setMobileMenuOpen(false)}
              className="mt-1 flex items-center gap-2 rounded-xl bg-gray-900 px-3 py-2 text-sm font-bold text-white"
            >
              <ShieldCheck className="h-4 w-4" /> Admin Dashboard
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}

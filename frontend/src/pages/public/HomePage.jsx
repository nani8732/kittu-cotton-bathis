import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import {
  Flame,
  ShieldCheck,
  Truck,
  Award,
  ArrowRight,
  Zap,
  Star,
  Sparkles,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import api from '../../lib/api';
import ProductCard from '../../components/ProductCard';
import { ProductCardSkeleton } from '../../components/Skeletons';

function ProductSection({ title, subtitle, products, viewAllLink, loading, icon: Icon }) {
  if (!loading && (!products || products.length === 0)) return null;

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            {Icon && <Icon className="h-5 w-5 text-orange-600" />}
            <h2 className="font-display text-2xl font-bold text-gray-900 sm:text-3xl">{title}</h2>
          </div>
          {subtitle && <p className="mt-1 text-sm text-gray-500">{subtitle}</p>}
        </div>
        {viewAllLink && (
          <Link
            to={viewAllLink}
            className="inline-flex items-center gap-1 text-sm font-bold text-orange-600 hover:text-orange-700"
          >
            View All <ArrowRight className="h-4 w-4" />
          </Link>
        )}
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
        {loading
          ? Array.from({ length: 4 }).map((_, idx) => <ProductCardSkeleton key={idx} />)
          : products.map((product) => <ProductCard key={product._id} product={product} />)}
      </div>
    </section>
  );
}

export default function HomePage() {
  const { recentlyViewed } = useSelector((state) => state.auth);
  const [catalog, setCatalog] = useState({
    featured: [],
    bestSellers: [],
    newArrivals: [],
    discounted: [],
    flashSales: [],
    categories: [],
  });
  const [banners, setBanners] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [activeSlide, setActiveSlide] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    async function loadHome() {
      try {
        const [catRes, banRes, revRes] = await Promise.all([
          api.get('/products/home/sections'),
          api.get('/banners'),
          api.get('/reviews/featured'),
        ]);
        if (!mounted) return;
        setCatalog(catRes.data);
        setBanners(banRes.data.banners || []);
        setReviews(revRes.data.reviews || []);
      } catch {
        // handled cleanly
      } finally {
        if (mounted) setLoading(false);
      }
    }
    loadHome();
    return () => {
      mounted = false;
    };
  }, []);

  const heroBanners = banners.filter((b) => b.placement === 'hero');
  const promoBanners = banners.filter((b) => b.placement !== 'hero');

  useEffect(() => {
    if (heroBanners.length <= 1) return;
    const t = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % heroBanners.length);
    }, 5500);
    return () => clearInterval(t);
  }, [heroBanners.length]);

  const currentHero = heroBanners[activeSlide] || {
    title: 'Pure Cotton Wicks for Every Sacred Moment',
    subtitle: '100% unbleached organic cotton battis crafted for clean, soot-free daily poojas.',
    badgeText: 'Pure Sacred Cotton',
    ctaText: 'Shop All Cotton Wicks',
    linkUrl: '/products',
    image: '/images/banners/hero-diya.svg',
  };

  return (
    <div className="bg-white">
      {/* Hero Banner Carousel */}
      <section className="mx-auto max-w-7xl px-4 pt-6 sm:px-6">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-orange-600 via-saffron-500 to-amber-500 text-white shadow-soft">
          <div className="grid items-center gap-6 px-6 py-10 sm:px-12 sm:py-14 lg:grid-cols-12">
            <div className="z-10 lg:col-span-7">
              <span className="mb-4 inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3.5 py-1 text-xs font-bold uppercase tracking-wider backdrop-blur-sm">
                <Flame className="h-3.5 w-3.5" /> {currentHero.badgeText || 'Sacred Pure Quality'}
              </span>
              <h1 className="font-display text-3xl font-bold leading-tight sm:text-4xl lg:text-5xl">
                {currentHero.title}
              </h1>
              <p className="mt-4 max-w-xl text-sm text-orange-50 sm:text-base">
                {currentHero.subtitle}
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link
                  to={currentHero.linkUrl || '/products'}
                  className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-bold text-orange-700 shadow-lg transition hover:bg-orange-50"
                >
                  {currentHero.ctaText || 'Shop Now'} <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/contact"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/40 bg-white/10 px-5 py-3 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/20"
                >
                  Temple & Bulk Orders
                </Link>
              </div>
            </div>

            <div className="hidden lg:col-span-5 lg:flex lg:justify-end">
              <img
                src={currentHero.image || '/images/banners/hero-diya.svg'}
                alt={currentHero.title}
                className="h-64 w-full max-w-md rounded-2xl object-cover shadow-xl ring-1 ring-white/20"
              />
            </div>
          </div>

          {heroBanners.length > 1 && (
            <>
              <button
                onClick={() =>
                  setActiveSlide((prev) => (prev - 1 + heroBanners.length) % heroBanners.length)
                }
                className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-black/20 p-2 text-white backdrop-blur-sm hover:bg-black/40"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                onClick={() => setActiveSlide((prev) => (prev + 1) % heroBanners.length)}
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-black/20 p-2 text-white backdrop-blur-sm hover:bg-black/40"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
              <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5">
                {heroBanners.map((b, i) => (
                  <button
                    key={b._id || i}
                    onClick={() => setActiveSlide(i)}
                    className={`h-2 rounded-full transition-all ${
                      i === activeSlide ? 'w-6 bg-white' : 'w-2 bg-white/50'
                    }`}
                  />
                ))}
              </div>
            </>
          )}
        </div>

        {/* Trust Highlights */}
        <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[
            { icon: Flame, title: '100% Pure Cotton', desc: 'Unbleached, zero-chemical fibers' },
            { icon: Truck, title: 'Pan-India Delivery', desc: 'Free shipping above ₹499' },
            { icon: ShieldCheck, title: 'Instant UPI & QR Pay', desc: 'GPay, PhonePe, Paytm & BHIM' },
            { icon: Award, title: 'Temple Grade Quality', desc: 'Steady, long-burning flame' },
          ].map((badge) => (
            <div
              key={badge.title}
              className="flex items-center gap-3 rounded-2xl border border-orange-100 bg-orange-50/40 p-3.5"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-100 text-orange-600">
                <badge.icon className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-bold text-gray-900 sm:text-sm">{badge.title}</p>
                <p className="text-[11px] text-gray-500">{badge.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 10 Product Categories Grid */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="mb-6 flex items-end justify-between">
          <div>
            <h2 className="font-display text-2xl font-bold text-gray-900 sm:text-3xl">
              Shop by Wick Category
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Explore all 10 specialized varieties of sacred Cotton Wicks
            </p>
          </div>
          <Link to="/products" className="text-sm font-bold text-orange-600 hover:text-orange-700">
            All Products →
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-5">
          {(catalog.categories || []).map((cat) => (
            <Link
              key={cat._id}
              to={`/categories/${cat.slug}`}
              className="card group flex flex-col items-center p-4 text-center hover:-translate-y-0.5 hover:border-orange-300 hover:bg-orange-50/30"
            >
              <img
                src={cat.image || '/images/wicks/regular.svg'}
                alt={cat.name}
                className="mb-3 h-20 w-20 rounded-xl object-contain transition-transform group-hover:scale-105"
              />
              <h3 className="text-xs font-bold text-gray-900 group-hover:text-orange-700 sm:text-sm">
                {cat.name}
              </h3>
              <span className="mt-1 text-[11px] text-gray-500">
                {cat.productCount || 1}+ packs
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Flash Sale & Special Offers */}
      {catalog.flashSales?.length > 0 && (
        <div className="bg-gradient-to-r from-orange-50 via-amber-50/70 to-orange-50 py-4">
          <ProductSection
            title="Flash Deals & Festival Offers"
            subtitle="Limited-time sacred savings on ready-to-use ghee wicks and combo boxes"
            products={catalog.flashSales}
            viewAllLink="/products?flashSale=true"
            loading={loading}
            icon={Zap}
          />
        </div>
      )}

      <ProductSection
        title="Featured Cotton Wicks"
        subtitle="Our most loved everyday pooja battis hand-selected for purity"
        products={catalog.featured}
        viewAllLink="/products?featured=true"
        loading={loading}
        icon={Sparkles}
      />

      {/* Promo Strip Banner */}
      {promoBanners[0] && (
        <section className="mx-auto max-w-7xl px-4 py-4 sm:px-6">
          <div className="flex flex-col items-center justify-between gap-6 rounded-3xl border border-orange-200 bg-gradient-to-r from-orange-950 to-orange-800 p-6 text-white sm:flex-row sm:p-10">
            <div>
              <span className="inline-block rounded-full bg-orange-500/30 px-3 py-1 text-xs font-bold text-orange-200">
                {promoBanners[0].badgeText}
              </span>
              <h3 className="mt-2 font-display text-2xl font-bold sm:text-3xl">
                {promoBanners[0].title}
              </h3>
              <p className="mt-1.5 max-w-xl text-sm text-orange-100">{promoBanners[0].subtitle}</p>
            </div>
            <Link
              to={promoBanners[0].linkUrl || '/categories/bulk-cotton-wicks'}
              className="shrink-0 rounded-xl bg-white px-6 py-3 text-sm font-bold text-orange-900 shadow-lg transition hover:bg-orange-50"
            >
              {promoBanners[0].ctaText || 'Explore Bulk Packs'} →
            </Link>
          </div>
        </section>
      )}

      <ProductSection
        title="Best-Selling Cotton Battis"
        subtitle="Trusted by thousands of households and temples across India"
        products={catalog.bestSellers}
        viewAllLink="/products?sort=popularity"
        loading={loading}
        icon={Award}
      />

      <ProductSection
        title="New Arrivals & Discounted Packs"
        subtitle="Fresh batches just arrived — save up to 30% on value packs"
        products={
          catalog.newArrivals?.length ? catalog.newArrivals : catalog.discounted
        }
        viewAllLink="/products?sort=discount"
        loading={loading}
        icon={Flame}
      />

      {recentlyViewed?.length > 0 && (
        <ProductSection
          title="Recently Viewed"
          subtitle="Continue exploring cotton wicks you checked recently"
          products={recentlyViewed.slice(0, 4)}
          loading={false}
        />
      )}

      {/* Customer Reviews Showcase */}
      {reviews.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
          <h2 className="mb-6 font-display text-2xl font-bold text-gray-900 sm:text-3xl">
            Loved by Devotees Across India
          </h2>
          <div className="grid gap-5 md:grid-cols-3">
            {reviews.slice(0, 3).map((rev) => (
              <div key={rev._id} className="card p-5">
                <div className="mb-2 flex items-center gap-1 text-amber-500">
                  {Array.from({ length: rev.rating }).map((_, i) => (
                    <Star key={i} className="h-4 w-4 fill-amber-400" />
                  ))}
                </div>
                <p className="text-sm font-bold text-gray-900">{rev.title || 'Pure Quality'}</p>
                <p className="mt-1.5 text-sm text-gray-600 line-clamp-3">{rev.comment}</p>
                <div className="mt-4 flex items-center justify-between border-t border-gray-100 pt-3 text-xs text-gray-500">
                  <span className="font-semibold text-gray-800">{rev.user?.name || 'Customer'}</span>
                  <span className="text-emerald-700 font-medium">Verified Buyer</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

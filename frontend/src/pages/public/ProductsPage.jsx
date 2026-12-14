import { useEffect, useState } from 'react';
import { useParams, useSearchParams, Link } from 'react-router-dom';
import { SlidersHorizontal, Search, X } from 'lucide-react';
import api from '../../lib/api';
import ProductCard from '../../components/ProductCard';
import { ProductCardSkeleton } from '../../components/Skeletons';

const PRODUCT_TYPES = [
  'Regular',
  'Long',
  'Round',
  'Handmade',
  'Machine-Made',
  'Ready-to-Use',
  'Packs',
  'Bulk',
  'Premium',
  'Festival',
];

export default function ProductsPage() {
  const { category: categorySlug } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const [filters, setFilters] = useState({
    search: searchParams.get('q') || searchParams.get('search') || '',
    category: categorySlug || searchParams.get('category') || '',
    productType: searchParams.get('productType') || '',
    minPrice: searchParams.get('minPrice') || '',
    maxPrice: searchParams.get('maxPrice') || '',
    minWeight: searchParams.get('minWeight') || '',
    maxWeight: searchParams.get('maxWeight') || '',
    inStock: searchParams.get('inStock') === 'true',
    sort: searchParams.get('sort') || 'newest',
    page: Number(searchParams.get('page')) || 1,
  });

  useEffect(() => {
    setFilters((prev) => ({
      ...prev,
      category: categorySlug || searchParams.get('category') || '',
      search: searchParams.get('q') || searchParams.get('search') || '',
    }));
  }, [categorySlug, searchParams]);

  useEffect(() => {
    api.get('/categories').then((res) => setCategories(res.data.categories || [])).catch(() => {});
  }, []);

  useEffect(() => {
    let mounted = true;
    async function fetchProducts() {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (filters.search) params.set('search', filters.search);
        if (filters.category) params.set('category', filters.category);
        if (filters.productType) params.set('productType', filters.productType);
        if (filters.minPrice) params.set('minPrice', filters.minPrice);
        if (filters.maxPrice) params.set('maxPrice', filters.maxPrice);
        if (filters.minWeight) params.set('minWeight', filters.minWeight);
        if (filters.maxWeight) params.set('maxWeight', filters.maxWeight);
        if (filters.inStock) params.set('inStock', 'true');
        if (filters.sort) params.set('sort', filters.sort);
        if (searchParams.get('featured')) params.set('featured', 'true');
        if (searchParams.get('flashSale')) params.set('flashSale', 'true');
        params.set('page', String(filters.page));
        params.set('limit', '12');

        const { data } = await api.get(`/products?${params.toString()}`);
        if (!mounted) return;
        setProducts(data.products || []);
        setTotal(data.total || 0);
        setPages(data.pages || 1);
      } catch {
        if (mounted) setProducts([]);
      } finally {
        if (mounted) setLoading(false);
      }
    }
    fetchProducts();
    return () => {
      mounted = false;
    };
  }, [filters, searchParams]);

  const clearFilters = () => {
    setFilters({
      search: '',
      category: '',
      productType: '',
      minPrice: '',
      maxPrice: '',
      minWeight: '',
      maxWeight: '',
      inStock: false,
      sort: 'newest',
      page: 1,
    });
    setSearchParams({});
  };

  const activeCategoryObj = categories.find((c) => c.slug === filters.category);

  const FilterPanel = (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold uppercase tracking-wider text-gray-900">Filters</h3>
        <button onClick={clearFilters} className="text-xs font-semibold text-orange-600 hover:underline">
          Reset All
        </button>
      </div>

      {/* Search within */}
      <div>
        <label className="mb-1.5 block text-xs font-bold text-gray-700">Keyword</label>
        <div className="relative">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
          <input
            type="text"
            value={filters.search}
            onChange={(e) => setFilters({ ...filters, search: e.target.value, page: 1 })}
            placeholder="Name, SKU, type..."
            className="input-field !pl-9 !py-2 text-xs"
          />
        </div>
      </div>

      {/* Category */}
      <div>
        <label className="mb-1.5 block text-xs font-bold text-gray-700">Category</label>
        <select
          value={filters.category}
          onChange={(e) => setFilters({ ...filters, category: e.target.value, page: 1 })}
          className="input-field !py-2 text-xs"
        >
          <option value="">All Categories</option>
          {categories.map((c) => (
            <option key={c._id} value={c.slug}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {/* Product Type */}
      <div>
        <label className="mb-1.5 block text-xs font-bold text-gray-700">Wick Type</label>
        <select
          value={filters.productType}
          onChange={(e) => setFilters({ ...filters, productType: e.target.value, page: 1 })}
          className="input-field !py-2 text-xs"
        >
          <option value="">All Wick Types</option>
          {PRODUCT_TYPES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </div>

      {/* Price Range */}
      <div>
        <label className="mb-1.5 block text-xs font-bold text-gray-700">Price Range (₹)</label>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            min="0"
            placeholder="Min ₹"
            value={filters.minPrice}
            onChange={(e) => setFilters({ ...filters, minPrice: e.target.value, page: 1 })}
            className="input-field !py-2 text-xs"
          />
          <input
            type="number"
            min="0"
            placeholder="Max ₹"
            value={filters.maxPrice}
            onChange={(e) => setFilters({ ...filters, maxPrice: e.target.value, page: 1 })}
            className="input-field !py-2 text-xs"
          />
        </div>
      </div>

      {/* Weight Range */}
      <div>
        <label className="mb-1.5 block text-xs font-bold text-gray-700">Weight (Grams)</label>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            min="0"
            placeholder="Min g"
            value={filters.minWeight}
            onChange={(e) => setFilters({ ...filters, minWeight: e.target.value, page: 1 })}
            className="input-field !py-2 text-xs"
          />
          <input
            type="number"
            min="0"
            placeholder="Max g"
            value={filters.maxWeight}
            onChange={(e) => setFilters({ ...filters, maxWeight: e.target.value, page: 1 })}
            className="input-field !py-2 text-xs"
          />
        </div>
      </div>

      {/* Availability */}
      <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-gray-700">
        <input
          type="checkbox"
          checked={filters.inStock}
          onChange={(e) => setFilters({ ...filters, inStock: e.target.checked, page: 1 })}
          className="h-4 w-4 rounded border-gray-300 text-orange-600 focus:ring-orange-500"
        />
        In Stock Only
      </label>
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      {/* Header */}
      <div className="mb-6 flex flex-col justify-between gap-4 border-b border-gray-100 pb-5 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2 text-xs text-gray-500">
            <Link to="/" className="hover:text-orange-600">Home</Link>
            <span>/</span>
            <span className="font-semibold text-gray-800">
              {activeCategoryObj?.name || (filters.search ? `Search: "${filters.search}"` : 'All Cotton Wicks')}
            </span>
          </div>
          <h1 className="mt-1 font-display text-2xl font-bold text-gray-900 sm:text-3xl">
            {activeCategoryObj?.name || 'Pure Cotton Wicks Collection'}
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Showing {products.length} of {total} product(s)
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setMobileFiltersOpen(true)}
            className="btn-outline lg:hidden"
          >
            <SlidersHorizontal className="h-4 w-4" /> Filters
          </button>

          <select
            value={filters.sort}
            onChange={(e) => setFilters({ ...filters, sort: e.target.value, page: 1 })}
            className="input-field !w-auto !py-2 text-sm font-medium"
          >
            <option value="newest">Sort: Newest Arrivals</option>
            <option value="popularity">Sort: Popularity</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="rating">Customer Rating</option>
            <option value="discount">Highest Discount</option>
          </select>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:col-span-3 lg:block">
          <div className="card sticky top-28 p-5">{FilterPanel}</div>
        </aside>

        {/* Mobile Filters Modal */}
        {mobileFiltersOpen && (
          <div className="fixed inset-0 z-50 flex bg-black/50 lg:hidden">
            <div className="h-full w-80 max-w-full overflow-y-auto bg-white p-6">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="font-bold text-gray-900">Filter Products</h3>
                <button onClick={() => setMobileFiltersOpen(false)}>
                  <X className="h-5 w-5" />
                </button>
              </div>
              {FilterPanel}
              <button
                onClick={() => setMobileFiltersOpen(false)}
                className="btn-primary mt-6 w-full"
              >
                Apply Filters
              </button>
            </div>
          </div>
        )}

        {/* Product Grid */}
        <div className="lg:col-span-9">
          {loading ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <ProductCardSkeleton key={i} />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="card p-12 text-center">
              <p className="text-lg font-bold text-gray-900">No cotton wicks matched your filters</p>
              <p className="mt-1 text-sm text-gray-500">
                Try clearing filters or searching for another cotton batti type.
              </p>
              <button onClick={clearFilters} className="btn-primary mt-5">
                Reset Filters
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {products.map((product) => (
                  <ProductCard key={product._id} product={product} />
                ))}
              </div>

              {pages > 1 && (
                <div className="mt-8 flex items-center justify-center gap-2">
                  {Array.from({ length: pages }).map((_, i) => (
                    <button
                      key={i}
                      onClick={() => setFilters({ ...filters, page: i + 1 })}
                      className={`h-9 w-9 rounded-xl text-sm font-bold transition ${
                        filters.page === i + 1
                          ? 'bg-orange-600 text-white'
                          : 'border border-gray-200 text-gray-700 hover:bg-orange-50'
                      }`}
                    >
                      {i + 1}
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

import { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, Search, X } from 'lucide-react';
import api, { extractErrorMessage } from '../services/api';
import ProductCard from '../components/common/ProductCard';
import Pagination from '../components/common/Pagination';
import EmptyState from '../components/common/EmptyState';
import { ProductGridSkeleton } from '../components/common/Skeletons';
import { useToast } from '../context/ToastContext';

export default function ProductsPage() {
  const { slug: routeCategorySlug } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const toast = useToast();

  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const search = searchParams.get('search') || '';
  const category = routeCategorySlug || searchParams.get('category') || '';
  const minPrice = searchParams.get('minPrice') || '';
  const maxPrice = searchParams.get('maxPrice') || '';
  const sort = searchParams.get('sort') || 'newest';
  const inStock = searchParams.get('inStock') === 'true';
  const trending = searchParams.get('trending') === 'true';
  const page = Number(searchParams.get('page') || 1);

  const [searchInput, setSearchInput] = useState(search);
  const [minInput, setMinInput] = useState(minPrice);
  const [maxInput, setMaxInput] = useState(maxPrice);

  useEffect(() => {
    setSearchInput(search);
    setMinInput(minPrice);
    setMaxInput(maxPrice);
  }, [search, minPrice, maxPrice]);

  useEffect(() => {
    api
      .get('/categories')
      .then((res) => setCategories(res.data?.data?.categories || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    async function loadProducts() {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (search) params.set('search', search);
        if (category) params.set('category', category);
        if (minPrice) params.set('minPrice', minPrice);
        if (maxPrice) params.set('maxPrice', maxPrice);
        if (sort) params.set('sort', sort);
        if (inStock) params.set('inStock', 'true');
        if (trending) params.set('trending', 'true');
        params.set('page', String(page));
        params.set('limit', '8');

        const res = await api.get(`/products?${params.toString()}`);
        if (!active) return;
        setProducts(res.data?.data || []);
        setPagination(res.data?.pagination || null);
      } catch (err) {
        if (active) toast.error(extractErrorMessage(err, 'Failed to fetch products'));
      } finally {
        if (active) setLoading(false);
      }
    }
    loadProducts();
    return () => {
      active = false;
    };
  }, [search, category, minPrice, maxPrice, sort, inStock, trending, page, toast]);

  const updateFilter = (updates) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(updates).forEach(([k, v]) => {
      if (v === '' || v === null || v === undefined || v === false) {
        next.delete(k);
      } else {
        next.set(k, String(v));
      }
    });
    if (!Object.prototype.hasOwnProperty.call(updates, 'page')) {
      next.set('page', '1');
    }
    setSearchParams(next);
  };

  const clearAllFilters = () => {
    setSearchInput('');
    setMinInput('');
    setMaxInput('');
    setSearchParams({});
  };

  const currentCategory = categories.find((c) => c.slug === category);

  const FilterPanel = () => (
    <div className="space-y-6">
      <div>
        <h3 className="text-xs font-bold uppercase tracking-widest text-muted mb-3">
          Categories
        </h3>
        <div className="space-y-1.5">
          <button
            type="button"
            onClick={() => updateFilter({ category: '' })}
            className={`w-full text-left px-3 py-2 rounded-xl text-sm font-medium transition-colors ${
              !category ? 'bg-ink text-white' : 'text-ink hover:bg-canvas'
            }`}
          >
            All Objects
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => updateFilter({ category: cat.slug })}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-sm font-medium transition-colors ${
                category === cat.slug ? 'bg-ink text-white' : 'text-ink hover:bg-canvas'
              }`}
            >
              <span>{cat.name}</span>
              <span className="text-xs opacity-60">{cat.productCount}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="pt-4 border-t border-line">
        <h3 className="text-xs font-bold uppercase tracking-widest text-muted mb-3">
          Price Range (₹)
        </h3>
        <div className="grid grid-cols-2 gap-2.5">
          <input
            type="number"
            min="0"
            placeholder="Min"
            value={minInput}
            onChange={(e) => setMinInput(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-line bg-canvas text-sm focus:outline-none focus:border-ink"
          />
          <input
            type="number"
            min="0"
            placeholder="Max"
            value={maxInput}
            onChange={(e) => setMaxInput(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-line bg-canvas text-sm focus:outline-none focus:border-ink"
          />
        </div>
        <button
          type="button"
          onClick={() => updateFilter({ minPrice: minInput, maxPrice: maxInput })}
          className="w-full mt-2.5 py-2 rounded-xl bg-ink text-white text-xs font-semibold hover:bg-accent transition-colors"
        >
          Apply Price
        </button>
      </div>

      <div className="pt-4 border-t border-line">
        <label className="flex items-center justify-between cursor-pointer">
          <span className="text-sm font-medium text-ink">In Stock Only</span>
          <input
            type="checkbox"
            checked={inStock}
            onChange={(e) => updateFilter({ inStock: e.target.checked })}
            className="w-4 h-4 accent-accent rounded"
          />
        </label>
      </div>

      {(search || category || minPrice || maxPrice || inStock || trending) && (
        <button
          type="button"
          onClick={clearAllFilters}
          className="w-full py-2.5 rounded-xl border border-line text-xs font-semibold text-muted hover:text-ink hover:border-ink transition-colors"
        >
          Reset All Filters
        </button>
      )}
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8 border-b border-line">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-accent">
            KOVA Catalog
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold text-ink mt-1">
            {currentCategory ? currentCategory.name : trending ? 'Trending Objects' : 'All Studio Objects'}
          </h1>
          {currentCategory?.description && (
            <p className="text-sm text-muted mt-1.5 max-w-2xl">{currentCategory.description}</p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              updateFilter({ search: searchInput.trim() });
            }}
            className="relative flex-1 sm:flex-initial"
          >
            <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Filter by keyword or SKU..."
              className="w-full sm:w-60 pl-9 pr-3 py-2 rounded-xl bg-white border border-line text-sm focus:outline-none focus:border-ink"
            />
          </form>

          <select
            value={sort}
            onChange={(e) => updateFilter({ sort: e.target.value })}
            aria-label="Sort products"
            className="px-3.5 py-2 rounded-xl bg-white border border-line text-sm font-medium text-ink focus:outline-none focus:border-ink"
          >
            <option value="newest">Newest Arrivals</option>
            <option value="popular">Most Popular</option>
            <option value="rating">Highest Rated</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>

          <button
            type="button"
            onClick={() => setMobileFiltersOpen((v) => !v)}
            className="lg:hidden inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-line text-sm font-semibold"
          >
            <SlidersHorizontal className="w-4 h-4" />
            Filters
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="pt-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block lg:col-span-3">
          <div className="bg-white rounded-2xl border border-line p-6 sticky top-28">
            <FilterPanel />
          </div>
        </aside>

        {/* Mobile Filters */}
        {mobileFiltersOpen && (
          <div className="lg:hidden bg-white rounded-2xl border border-line p-5">
            <div className="flex items-center justify-between mb-4">
              <span className="font-bold text-ink">Filter Products</span>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="p-1 text-muted"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <FilterPanel />
          </div>
        )}

        {/* Product Grid */}
        <div className="lg:col-span-9">
          <div className="flex items-center justify-between mb-5 text-xs text-muted">
            <span>
              Showing {products.length} of {pagination?.total ?? products.length} objects
            </span>
          </div>

          {loading ? (
            <ProductGridSkeleton count={8} />
          ) : products.length === 0 ? (
            <EmptyState
              title="No matching objects found"
              description="No products matched your active search or filter criteria. Try broadening your price range or resetting filters."
              actionLabel="Reset Filters"
              onAction={clearAllFilters}
            />
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                {products.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
              <Pagination
                pagination={pagination}
                onPageChange={(nextPage) => updateFilter({ page: nextPage })}
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
}

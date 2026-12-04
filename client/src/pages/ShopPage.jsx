import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Search,
  SlidersHorizontal,
  X,
  ChevronLeft,
  ChevronRight,
  Sparkles,
} from 'lucide-react';
import { catalogAPI } from '../services/api';
import ProductCard from '../components/shop/ProductCard';
import { SilkSpinner, TempleDivider } from '../components/common/HeritageMotifs';

const SIZES = ['2.2', '2.4', '2.6', '2.8', '2.10'];
const COLORS = [
  'Primary Lavender',
  'Deep Lavender',
  'Maroon',
  'Royal Crimson',
  'Emerald Green',
  'Antique Gold',
  'Warm Cream',
  'Rani Pink',
  'Peacock Blue',
  'Turmeric Gold',
];

export default function ShopPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const filters = {
    search: searchParams.get('search') || '',
    category: searchParams.get('category') || '',
    minPrice: searchParams.get('minPrice') || '',
    maxPrice: searchParams.get('maxPrice') || '',
    color: searchParams.get('color') || '',
    size: searchParams.get('size') || '',
    productType: searchParams.get('productType') || '',
    availability: searchParams.get('availability') || '',
    sort: searchParams.get('sort') || 'newest',
    page: parseInt(searchParams.get('page') || '1', 10),
  };

  const [searchInput, setSearchInput] = useState(filters.search);

  useEffect(() => {
    setSearchInput(filters.search);
  }, [filters.search]);

  useEffect(() => {
    catalogAPI
      .getCategories()
      .then((res) => setCategories(res.categories || []))
      .catch(() => {});
  }, []);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const params = { limit: 12 };
      Object.entries(filters).forEach(([k, v]) => {
        if (v !== '' && v !== null && v !== undefined) params[k] = v;
      });
      const res = await catalogAPI.getProducts(params);
      setProducts(res.products || []);
      setPagination(res.pagination || { total: 0, page: 1, totalPages: 1 });
    } catch {
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }, [searchParams]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const updateFilter = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value === '' || value === null) {
      next.delete(key);
    } else {
      next.set(key, String(value));
    }
    if (key !== 'page') next.set('page', '1');
    setSearchParams(next);
  };

  const clearAllFilters = () => {
    setSearchParams({});
    setSearchInput('');
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    updateFilter('search', searchInput.trim());
  };

  const activeCategoryObj = categories.find((c) => c.slug === filters.category);

  const FilterPanel = (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-lg font-semibold text-[#332C38]">Refine Bangles</h2>
        <button
          type="button"
          onClick={clearAllFilters}
          className="text-xs text-[#9277B7] hover:underline"
        >
          Reset All
        </button>
      </div>

      {/* Categories */}
      <div>
        <h3 className="text-xs uppercase tracking-[0.18em] text-[#887F8E] font-semibold mb-2.5">
          Category
        </h3>
        <div className="space-y-1.5">
          <button
            type="button"
            onClick={() => updateFilter('category', '')}
            className={`w-full text-left px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
              !filters.category
                ? 'bg-[#EFEAF7] text-[#9277B7]'
                : 'text-[#332C38] hover:bg-[#F8F3EA]'
            }`}
          >
            All Six Categories
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => updateFilter('category', cat.slug)}
              className={`w-full text-left px-3 py-2 rounded-lg text-xs font-medium flex items-center justify-between transition-colors ${
                filters.category === cat.slug
                  ? 'bg-[#EFEAF7] text-[#9277B7]'
                  : 'text-[#332C38] hover:bg-[#F8F3EA]'
              }`}
            >
              <span className="truncate">{cat.name}</span>
              <span className="text-[11px] text-[#887F8E]">{cat._count?.products ?? ''}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Price Range */}
      <div>
        <h3 className="text-xs uppercase tracking-[0.18em] text-[#887F8E] font-semibold mb-2.5">
          Price (INR ₹)
        </h3>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            min="0"
            placeholder="Min ₹"
            value={filters.minPrice}
            onChange={(e) => updateFilter('minPrice', e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-[#E7D8C5] bg-[#FFFEFC] text-xs"
          />
          <input
            type="number"
            min="0"
            placeholder="Max ₹"
            value={filters.maxPrice}
            onChange={(e) => updateFilter('maxPrice', e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-[#E7D8C5] bg-[#FFFEFC] text-xs"
          />
        </div>
      </div>

      {/* Product Type */}
      <div>
        <h3 className="text-xs uppercase tracking-[0.18em] text-[#887F8E] font-semibold mb-2.5">
          Craft Type
        </h3>
        <div className="flex flex-wrap gap-1.5">
          {[
            { v: '', label: 'All' },
            { v: 'READY_MADE', label: 'Ready Made' },
            { v: 'MADE_TO_ORDER', label: 'Made to Order' },
            { v: 'CUSTOMISED', label: 'Custom Design' },
          ].map((t) => (
            <button
              key={t.v}
              type="button"
              onClick={() => updateFilter('productType', t.v)}
              className={`px-3 py-1.5 rounded-full text-xs border transition-colors ${
                filters.productType === t.v
                  ? 'bg-[#9277B7] text-[#FFFEFC] border-[#9277B7]'
                  : 'bg-[#FFFEFC] text-[#332C38] border-[#E7D8C5] hover:border-[#9277B7]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Bangle Size */}
      <div>
        <h3 className="text-xs uppercase tracking-[0.18em] text-[#887F8E] font-semibold mb-2.5">
          Bangle Size
        </h3>
        <div className="flex flex-wrap gap-1.5">
          {SIZES.map((sz) => (
            <button
              key={sz}
              type="button"
              onClick={() => updateFilter('size', filters.size === sz ? '' : sz)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                filters.size === sz
                  ? 'bg-[#332C38] text-[#FFFEFC] border-[#332C38]'
                  : 'bg-[#FFFEFC] text-[#332C38] border-[#E7D8C5] hover:border-[#9277B7]'
              }`}
            >
              {sz}
            </button>
          ))}
        </div>
      </div>

      {/* Thread Colour */}
      <div>
        <h3 className="text-xs uppercase tracking-[0.18em] text-[#887F8E] font-semibold mb-2.5">
          Thread Shade
        </h3>
        <select
          value={filters.color}
          onChange={(e) => updateFilter('color', e.target.value)}
          className="w-full px-3 py-2 rounded-lg border border-[#E7D8C5] bg-[#FFFEFC] text-xs"
        >
          <option value="">All Silk Shades</option>
          {COLORS.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      {/* Availability */}
      <div>
        <h3 className="text-xs uppercase tracking-[0.18em] text-[#887F8E] font-semibold mb-2.5">
          Availability
        </h3>
        <select
          value={filters.availability}
          onChange={(e) => updateFilter('availability', e.target.value)}
          className="w-full px-3 py-2 rounded-lg border border-[#E7D8C5] bg-[#FFFEFC] text-xs"
        >
          <option value="">All Available</option>
          <option value="in_stock">In Stock (Ready to Ship)</option>
          <option value="made_to_order">Made to Order & Custom</option>
        </select>
      </div>
    </div>
  );

  return (
    <div className="bg-[#FFFEFC] min-h-screen">
      {/* Header Banner */}
      <div className="silk-weave-bg border-b border-[#E7D8C5] py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <TempleDivider label="ARCHITHA Catalogue" />
          <h1 className="mt-3 font-display text-3xl sm:text-4xl font-semibold text-[#332C38]">
            {activeCategoryObj ? activeCategoryObj.name : 'All Handcrafted Thread Bangles'}
          </h1>
          <p className="mt-2 text-sm text-[#887F8E] max-w-2xl mx-auto">
            {activeCategoryObj
              ? activeCategoryObj.description
              : 'Browse ready-made, made-to-order, and customisable South Indian silk thread bangles crafted in Bengaluru.'}
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {/* Top Toolbar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-[#E7D8C5]">
          <form onSubmit={handleSearchSubmit} className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#887F8E] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search by bangle name, colour, kundan, SKU..."
              className="w-full pl-10 pr-20 py-2.5 rounded-full border border-[#E7D8C5] bg-[#F8F3EA]/50 text-sm"
            />
            <button
              type="submit"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 px-3.5 py-1.5 rounded-full bg-[#9277B7] text-[#FFFEFC] text-xs font-medium"
            >
              Find
            </button>
          </form>

          <div className="flex items-center justify-between md:justify-end gap-3">
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(true)}
              className="lg:hidden inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[#E7D8C5] text-xs font-medium text-[#332C38]"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" /> Filters
            </button>

            <span className="text-xs text-[#887F8E]">
              Showing <strong className="text-[#332C38]">{products.length}</strong> of{' '}
              <strong className="text-[#332C38]">{pagination.total}</strong> designs
            </span>

            <select
              value={filters.sort}
              onChange={(e) => updateFilter('sort', e.target.value)}
              aria-label="Sort products"
              className="px-3.5 py-2 rounded-full border border-[#E7D8C5] bg-[#FFFEFC] text-xs font-medium text-[#332C38]"
            >
              <option value="newest">Sort: Newest</option>
              <option value="popular">Sort: Popularity</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </select>
          </div>
        </div>

        {/* Main Grid with Sidebar */}
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Desktop Sidebar */}
          <aside className="hidden lg:block lg:col-span-3">
            <div className="sticky top-28 bg-[#F8F3EA]/60 border border-[#E7D8C5] rounded-2xl p-5">
              {FilterPanel}
            </div>
          </aside>

          {/* Product Grid */}
          <div className="lg:col-span-9">
            {loading ? (
              <SilkSpinner label="Loading silk bangles..." />
            ) : products.length === 0 ? (
              <div className="text-center py-20 px-6 bg-[#F8F3EA]/60 rounded-2xl border border-[#E7D8C5]">
                <Sparkles className="w-8 h-8 text-[#B89A65] mx-auto" />
                <h3 className="mt-3 font-display text-xl text-[#332C38]">
                  No bangles matched your filters
                </h3>
                <p className="mt-1 text-sm text-[#887F8E]">
                  Try clearing a filter, or request a bespoke custom bangle set tailored to your preference.
                </p>
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="mt-5 px-5 py-2.5 rounded-full bg-[#9277B7] text-[#FFFEFC] text-xs font-medium"
                >
                  Clear All Filters
                </button>
              </div>
            ) : (
              <>
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6"
                >
                  {products.map((p) => (
                    <ProductCard key={p.id} product={p} />
                  ))}
                </motion.div>

                {/* Pagination */}
                {pagination.totalPages > 1 && (
                  <div className="mt-10 flex items-center justify-center gap-2">
                    <button
                      type="button"
                      disabled={pagination.page <= 1}
                      onClick={() => updateFilter('page', pagination.page - 1)}
                      className="inline-flex items-center gap-1 px-4 py-2 rounded-full border border-[#E7D8C5] text-xs font-medium disabled:opacity-40 hover:border-[#9277B7]"
                    >
                      <ChevronLeft className="w-4 h-4" /> Prev
                    </button>
                    {Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => updateFilter('page', p)}
                        className={`w-9 h-9 rounded-full text-xs font-medium transition-colors ${
                          pagination.page === p
                            ? 'bg-[#9277B7] text-[#FFFEFC]'
                            : 'border border-[#E7D8C5] text-[#332C38] hover:border-[#9277B7]'
                        }`}
                      >
                        {p}
                      </button>
                    ))}
                    <button
                      type="button"
                      disabled={pagination.page >= pagination.totalPages}
                      onClick={() => updateFilter('page', pagination.page + 1)}
                      className="inline-flex items-center gap-1 px-4 py-2 rounded-full border border-[#E7D8C5] text-xs font-medium disabled:opacity-40 hover:border-[#9277B7]"
                    >
                      Next <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#332C38]/50"
            onClick={() => setMobileFiltersOpen(false)}
          />
          <div className="relative z-10 w-80 max-w-[85vw] bg-[#FFFEFC] h-full overflow-y-auto p-5">
            <div className="flex justify-end mb-2">
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="p-1.5 rounded-full hover:bg-[#F8F3EA]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {FilterPanel}
          </div>
        </div>
      )}
    </div>
  );
}

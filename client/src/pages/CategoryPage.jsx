import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  List,
  PackageSearch,
  SlidersHorizontal,
  Star,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ProductCard } from '../components/ProductCard';
import { FlashSaleBanner } from '../components/FlashSaleBanner';
import { formatCategoryLabel, getDiscountedPrice } from '../lib/format';

const CATEGORY_COPY = {
  smartphones: {
    title: '5G Smartphones & Flagships',
    subtitle: 'Studio-curated Apple, Samsung, Google & Realme devices with bank savings & exchange bonuses.',
  },
  beauty: {
    title: 'Beauty, Skincare & Cosmetics',
    subtitle: 'Top-rated daily essentials, palettes & gifting staples with assured authenticity.',
  },
  fragrances: {
    title: 'Luxury Scents & Designer Fragrances',
    subtitle: 'Signature Eau de Parfum collections perfect for everyday wear and festive gifting.',
  },
  furniture: {
    title: 'Modern Furniture & Living Decor',
    subtitle: 'Warm, functional statement pieces crafted for homes and modern workspaces.',
  },
  groceries: {
    title: 'Fresh Groceries & Pantry Essentials',
    subtitle: 'Everyday fresh picks & pantry staples delivered quickly right to your door.',
  },
  deals: {
    title: 'Top Festive Deals & Super Savers',
    subtitle: 'Biggest markdowns across every department—curated for maximum savings.',
  },
  'top-rated': {
    title: '4.5★ & Above Customer Favourites',
    subtitle: 'Highest-reviewed bestsellers loved by shoppers across India.',
  },
  all: {
    title: 'All Departments & Products',
    subtitle: 'Explore our entire curated marketplace with smart filters, sorting & side-by-side compare.',
  },
};

const SORT_OPTIONS = [
  { id: 'featured', label: 'Featured' },
  { id: 'rating', label: 'Top Rated' },
  { id: 'discount', label: 'Biggest Discount' },
  { id: 'price-asc', label: 'Price: Low to High' },
  { id: 'price-desc', label: 'Price: High to Low' },
];

export function CategoryPage({ compareItems, onToggleCompare }) {
  const { slug = 'all' } = useParams();
  const { products, categories, loadingCatalog, addToCart, activeFestival, formatPrice, t } = useStore();

  const [selectedBrands, setSelectedBrands] = useState([]);
  const [maxPrice, setMaxPrice] = useState(2000);
  const [minRating, setMinRating] = useState(0);
  const [minDiscount, setMinDiscount] = useState(0);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sortBy, setSortBy] = useState('featured');
  const [viewMode, setViewMode] = useState('grid');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const meta = CATEGORY_COPY[slug] || {
    title: `${formatCategoryLabel(slug)} Collection`,
    subtitle: `Browse curated ${formatCategoryLabel(slug).toLowerCase()} products with instant festive offers.`,
  };

  const baseProducts = useMemo(() => {
    if (slug === 'all') return products;
    if (slug === 'deals') return products.filter((p) => (p.pricing?.totalDiscountPct ?? p.discountPercentage ?? 0) >= 20);
    if (slug === 'top-rated') return products.filter((p) => (p.rating ?? 0) >= 4.5);
    return products.filter((p) => p.category === slug);
  }, [products, slug]);

  const brandCounts = useMemo(() => {
    const map = new Map();
    baseProducts.forEach((p) => {
      const b = p.brand || formatCategoryLabel(p.category);
      map.set(b, (map.get(b) || 0) + 1);
    });
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [baseProducts]);

  const priceCeiling = useMemo(() => {
    if (!baseProducts.length) return 1500;
    const max = Math.max(
      ...baseProducts.map((p) => p.pricing?.finalPrice ?? getDiscountedPrice(p.price, p.discountPercentage))
    );
    return Math.ceil(max / 50) * 50;
  }, [baseProducts]);

  const effectiveMaxPrice = Math.min(maxPrice, priceCeiling);

  const filtered = useMemo(() => {
    return baseProducts
      .filter((p) => {
        const brandName = p.brand || formatCategoryLabel(p.category);
        if (selectedBrands.length > 0 && !selectedBrands.includes(brandName)) return false;
        const price = p.pricing?.finalPrice ?? getDiscountedPrice(p.price, p.discountPercentage);
        if (price > (maxPrice >= priceCeiling ? Infinity : maxPrice)) return false;
        if ((p.rating ?? 0) < minRating) return false;
        if ((p.pricing?.totalDiscountPct ?? p.discountPercentage ?? 0) < minDiscount) return false;
        if (inStockOnly && (p.stock ?? 0) <= 0) return false;
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'price-asc') {
          return (a.pricing?.finalPrice ?? getDiscountedPrice(a.price, a.discountPercentage)) - (b.pricing?.finalPrice ?? getDiscountedPrice(b.price, b.discountPercentage));
        }
        if (sortBy === 'price-desc') {
          return (b.pricing?.finalPrice ?? getDiscountedPrice(b.price, b.discountPercentage)) - (a.pricing?.finalPrice ?? getDiscountedPrice(a.price, a.discountPercentage));
        }
        if (sortBy === 'rating') return (b.rating ?? 0) - (a.rating ?? 0);
        if (sortBy === 'discount') return (b.pricing?.totalDiscountPct ?? b.discountPercentage ?? 0) - (a.pricing?.totalDiscountPct ?? a.discountPercentage ?? 0);
        return 0;
      });
  }, [baseProducts, selectedBrands, maxPrice, priceCeiling, minRating, minDiscount, inStockOnly, sortBy]);

  const PAGE_SIZE = 12;
  const [page, setPage] = useState(1);
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedItems = useMemo(
    () => filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [filtered, safePage]
  );

  useEffect(() => {
    setPage(1);
  }, [slug, sortBy, minRating, minDiscount, inStockOnly, selectedBrands.length, maxPrice]);

  function resetFilters() {
    setSelectedBrands([]);
    setMaxPrice(2000);
    setMinRating(0);
    setMinDiscount(0);
    setInStockOnly(false);
    setSortBy('featured');
    setPage(1);
  }

  function toggleBrand(brand) {
    setSelectedBrands((prev) =>
      prev.includes(brand) ? prev.filter((b) => b !== brand) : [...prev, brand]
    );
  }

  const hasActiveFilters =
    selectedBrands.length > 0 ||
    maxPrice < priceCeiling ||
    minRating > 0 ||
    minDiscount > 0 ||
    inStockOnly;

  const otherCategories = (categories.length
    ? categories
    : ['smartphones', 'beauty', 'fragrances', 'furniture', 'groceries']
  ).filter((c) => c !== slug);

  const heroProduct = baseProducts[0];

  const filterPanel = (
    <div className="space-y-5">
      <div className="flex items-center justify-between pb-3 border-b border-slate-200">
        <div className="flex items-center gap-2 font-display font-bold text-sm text-slate-900">
          <SlidersHorizontal className="w-4 h-4" style={{ color: activeFestival.primary }} />
          <span>{t('filters')}</span>
        </div>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={resetFilters}
            style={{ color: activeFestival.primary }}
            className="text-xs font-bold hover:underline"
          >
            {t('clearAll')}
          </button>
        )}
      </div>

      {/* Price Cap Slider */}
      <div>
        <div className="flex items-center justify-between text-xs font-bold text-slate-700 mb-2">
          <span>{t('maxPrice')}</span>
          <span style={{ color: activeFestival.primary }}>
            Up to {formatPrice(effectiveMaxPrice)}
          </span>
        </div>
        <input
          type="range"
          min={10}
          max={priceCeiling}
          step={10}
          value={effectiveMaxPrice}
          onChange={(e) => setMaxPrice(Number(e.target.value))}
          aria-label="Maximum price filter"
          style={{ accentColor: activeFestival.primary }}
          className="w-full cursor-pointer"
        />
        <div className="flex justify-between text-[11px] text-slate-400 mt-1">
          <span>{formatPrice(10)}</span>
          <span>{formatPrice(priceCeiling)}</span>
        </div>
      </div>

      {/* Brands */}
      {brandCounts.length > 0 && (
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">
            {t('brand')}
          </h3>
          <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
            {brandCounts.map(([brand, count]) => {
              const checked = selectedBrands.includes(brand);
              return (
                <label
                  key={brand}
                  className="flex items-center justify-between gap-2 text-xs font-semibold text-slate-700 cursor-pointer hover:text-slate-900"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleBrand(brand)}
                      style={{ accentColor: activeFestival.primary }}
                      className="rounded cursor-pointer"
                    />
                    <span className="truncate">{brand}</span>
                  </span>
                  <span className="text-[11px] text-slate-400">{count}</span>
                </label>
              );
            })}
          </div>
        </div>
      )}

      {/* Rating Filter */}
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
          {t('customerRating')}
        </h3>
        <div className="flex flex-wrap gap-1.5">
          {[
            { val: 0, label: 'All' },
            { val: 4, label: '4★+' },
            { val: 4.5, label: '4.5★+' },
          ].map((r) => (
            <button
              key={r.val}
              type="button"
              onClick={() => setMinRating(r.val)}
              style={
                minRating === r.val
                  ? { backgroundColor: activeFestival.primary, color: '#fff' }
                  : undefined
              }
              className={`h-8 px-2.5 rounded-lg text-xs font-bold inline-flex items-center gap-1 border transition-colors ${
                minRating === r.val
                  ? 'border-transparent'
                  : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              {r.val > 0 && <Star className="w-3 h-3 fill-current" aria-hidden="true" />}
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {/* Discount Filter */}
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
          {t('minDiscount')}
        </h3>
        <div className="flex flex-wrap gap-1.5">
          {[
            { val: 0, label: 'Any' },
            { val: 10, label: '10%+' },
            { val: 15, label: '15%+' },
          ].map((d) => (
            <button
              key={d.val}
              type="button"
              onClick={() => setMinDiscount(d.val)}
              style={
                minDiscount === d.val
                  ? { backgroundColor: activeFestival.secondary, color: '#fff' }
                  : undefined
              }
              className={`h-8 px-2.5 rounded-lg text-xs font-bold border transition-colors ${
                minDiscount === d.val
                  ? 'border-transparent'
                  : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              {d.label}
            </button>
          ))}
        </div>
      </div>

      {/* Availability */}
      <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer pt-2 border-t border-slate-100">
        <input
          type="checkbox"
          checked={inStockOnly}
          onChange={(e) => setInStockOnly(e.target.checked)}
          style={{ accentColor: activeFestival.primary }}
          className="cursor-pointer"
        />
        <span>{t('excludeOos')}</span>
      </label>
    </div>
  );

  return (
    <motion.div
      key={slug}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="max-w-7xl mx-auto px-4 sm:px-6 py-4 space-y-5"
    >
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
        <Link to="/" className="hover:text-[var(--theme-primary)] transition-colors">
          Home
        </Link>
        <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
        <span className="text-slate-900 font-bold">{formatCategoryLabel(slug)}</span>
      </nav>

      {/* Festive Category Hero Banner */}
      <section
        style={{ background: activeFestival.bentoBg }}
        className="relative overflow-hidden rounded-2xl p-5 sm:p-7 text-white shadow-md flex items-center justify-between gap-5"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 right-1/4 w-72 h-52 rounded-full bg-white/10 blur-3xl"
        />
        <div className="relative z-10 max-w-xl">
          <div className="flex flex-wrap items-center gap-2 mb-2.5">
            <span
              className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider"
              style={{ backgroundColor: activeFestival.accent, color: activeFestival.accentText }}
            >
              {activeFestival.badge} · {baseProducts.length} Items
            </span>
            <FlashSaleBanner compact />
          </div>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl leading-tight">
            {meta.title}
          </h1>
          <p className="text-xs sm:text-sm text-white/85 mt-1.5">{meta.subtitle}</p>
        </div>

        {heroProduct && (
          <div className="hidden sm:flex relative z-10 w-28 h-28 md:w-32 md:h-32 rounded-2xl bg-white p-2.5 shadow-xl shrink-0 items-center justify-center">
            <img
              src={heroProduct.thumbnail || heroProduct.images?.[0]}
              alt={meta.title}
              className="w-full h-full object-contain"
            />
          </div>
        )}
      </section>

      {/* Main Filter Sidebar + Results Area */}
      <div className="flex flex-col lg:flex-row gap-5 items-start">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block w-64 shrink-0 bg-white/95 rounded-2xl border border-slate-200/90 p-5 shadow-xs sticky top-36">
          {filterPanel}
        </aside>

        {/* Results Column */}
        <div className="flex-1 min-w-0 w-full space-y-4">
          {/* Sort + View Toolbar */}
          <div className="bg-white/95 rounded-2xl border border-slate-200/90 px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-xs">
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(true)}
                className="lg:hidden h-9 px-3 rounded-lg border border-slate-200 bg-slate-50 text-xs font-bold text-slate-800 inline-flex items-center gap-1.5"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" style={{ color: activeFestival.primary }} />
                <span>{t('filters')}</span>
                {hasActiveFilters && (
                  <span
                    style={{ backgroundColor: activeFestival.primary }}
                    className="w-2 h-2 rounded-full"
                  />
                )}
              </button>

              <span className="text-xs font-bold text-slate-600">
                Showing {filtered.length} of {baseProducts.length} products
              </span>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <div className="hidden sm:flex items-center gap-1">
                {SORT_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setSortBy(opt.id)}
                    style={
                      sortBy === opt.id
                        ? { color: activeFestival.primary, borderColor: activeFestival.primary }
                        : undefined
                    }
                    className={`h-8 px-2.5 text-xs font-bold border-b-2 transition-colors ${
                      sortBy === opt.id
                        ? ''
                        : 'border-transparent text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                aria-label="Sort products"
                className="sm:hidden h-9 px-2.5 rounded-lg border border-slate-200 bg-slate-50 text-xs font-bold text-slate-800"
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>

              <div className="flex items-center rounded-lg border border-slate-200 p-0.5 bg-slate-50">
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  aria-label="Grid view"
                  aria-pressed={viewMode === 'grid'}
                  className={`w-7 h-7 rounded-md inline-flex items-center justify-center ${
                    viewMode === 'grid' ? 'bg-white shadow-2xs text-slate-900' : 'text-slate-500'
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('list')}
                  aria-label="List view"
                  aria-pressed={viewMode === 'list'}
                  className={`w-7 h-7 rounded-md inline-flex items-center justify-center ${
                    viewMode === 'list' ? 'bg-white shadow-2xs text-slate-900' : 'text-slate-500'
                  }`}
                >
                  <List className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Active Filter Chips */}
          {hasActiveFilters && (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              {selectedBrands.map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => toggleBrand(b)}
                  className="px-2.5 py-1 rounded-full bg-white border border-slate-200 text-slate-800 font-semibold inline-flex items-center gap-1 hover:border-red-300"
                >
                  <span>{b}</span>
                  <X className="w-3 h-3" />
                </button>
              ))}
              {minRating > 0 && (
                <button
                  type="button"
                  onClick={() => setMinRating(0)}
                  className="px-2.5 py-1 rounded-full bg-white border border-slate-200 text-slate-800 font-semibold inline-flex items-center gap-1"
                >
                  <span>{minRating}★ &amp; above</span>
                  <X className="w-3 h-3" />
                </button>
              )}
              {minDiscount > 0 && (
                <button
                  type="button"
                  onClick={() => setMinDiscount(0)}
                  className="px-2.5 py-1 rounded-full bg-white border border-slate-200 text-slate-800 font-semibold inline-flex items-center gap-1"
                >
                  <span>{minDiscount}%+ off</span>
                  <X className="w-3 h-3" />
                </button>
              )}
              {maxPrice < priceCeiling && (
                <button
                  type="button"
                  onClick={() => setMaxPrice(2000)}
                  className="px-2.5 py-1 rounded-full bg-white border border-slate-200 text-slate-800 font-semibold inline-flex items-center gap-1"
                >
                  <span>Under {formatPrice(maxPrice)}</span>
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          )}

          {/* Product Grid / List */}
          {loadingCatalog ? (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="bg-white rounded-xl border border-slate-200 p-4 animate-pulse">
                  <div className="aspect-square bg-slate-200 rounded-lg mb-3" />
                  <div className="h-4 bg-slate-200 rounded w-3/4 mb-2" />
                  <div className="h-5 bg-slate-200 rounded w-1/2" />
                </div>
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
              <PackageSearch className="w-12 h-12 text-slate-400 mx-auto mb-3" aria-hidden="true" />
              <h2 className="font-display font-bold text-lg text-slate-900 mb-1">
                No products match your filters
              </h2>
              <p className="text-sm text-slate-600 mb-4">
                Try relaxing your price ceiling, brand checkboxes, or discount filters.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                style={{ backgroundColor: activeFestival.primary }}
                className="h-10 px-5 rounded-lg text-white text-sm font-bold"
              >
                Reset Filters
              </button>
            </div>
          ) : viewMode === 'list' ? (
            <div className="space-y-3">
              {paginatedItems.map((product) => (
                <ProductCard
                  key={product._id}
                  product={product}
                  viewMode="list"
                  onAddToCart={(p) => addToCart(p, 1)}
                  isCompared={compareItems.some((i) => i._id === product._id)}
                  onToggleCompare={onToggleCompare}
                />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {paginatedItems.map((product) => (
                <ProductCard
                  key={product._id}
                  product={product}
                  viewMode="grid"
                  onAddToCart={(p) => addToCart(p, 1)}
                  isCompared={compareItems.some((i) => i._id === product._id)}
                  onToggleCompare={onToggleCompare}
                />
              ))}
            </div>
          )}

          {totalPages > 1 && (
            <nav
              aria-label="Category pagination"
              className="flex flex-wrap items-center justify-center gap-2 pt-3"
            >
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => {
                  setPage((p) => Math.max(1, p - 1));
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs font-bold text-slate-700 inline-flex items-center gap-1 disabled:opacity-40 hover:bg-slate-50 transition-colors"
              >
                <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                Prev
              </button>
              {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((num) => (
                <button
                  key={num}
                  type="button"
                  aria-current={num === safePage ? 'page' : undefined}
                  onClick={() => {
                    setPage(num);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  style={
                    num === safePage
                      ? { backgroundColor: activeFestival.primary, borderColor: activeFestival.primary }
                      : undefined
                  }
                  className={`h-9 min-w-9 px-2.5 rounded-lg border text-xs font-bold transition-colors ${
                    num === safePage
                      ? 'text-white shadow-xs'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {num}
                </button>
              ))}
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => {
                  setPage((p) => Math.min(totalPages, p + 1));
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs font-bold text-slate-700 inline-flex items-center gap-1 disabled:opacity-40 hover:bg-slate-50 transition-colors"
              >
                Next
                <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </nav>
          )}
        </div>
      </div>

      {/* Cross-Category Rail */}
      <section className="pt-4">
        <h2 className="font-display font-bold text-base sm:text-lg text-slate-900 mb-3">
          Explore Other Departments
        </h2>
        <div className="flex flex-wrap gap-2.5">
          {otherCategories.map((cat) => (
            <Link
              key={cat}
              to={`/category/${cat}`}
              className="px-4 py-2 rounded-xl bg-white border border-slate-200 hover:border-[var(--theme-primary)] hover:text-[var(--theme-primary)] text-xs sm:text-sm font-bold text-slate-800 shadow-2xs transition-colors"
            >
              {formatCategoryLabel(cat)} →
            </Link>
          ))}
        </div>
      </section>

      {/* Mobile Filter Drawer */}
      {mobileFiltersOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs flex justify-end lg:hidden"
          onClick={() => setMobileFiltersOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Filter products"
        >
          <div
            className="bg-white w-full max-w-xs h-full p-5 overflow-y-auto shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-end mb-2">
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                aria-label="Close filters"
                className="w-8 h-8 rounded-lg hover:bg-slate-100 inline-flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {filterPanel}
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(false)}
              style={{ backgroundColor: activeFestival.primary }}
              className="mt-6 w-full h-11 rounded-xl text-white text-sm font-bold"
            >
              Show {filtered.length} Results
            </button>
          </div>
        </div>
      )}
    </motion.div>
  );
}

import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, PackageSearch, Search } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useDebounce } from '../hooks/useDebounce';
import { ProductCard } from '../components/ProductCard';
import { api } from '../lib/api';
import { formatCategoryLabel, getDiscountedPrice } from '../lib/format';

export function SearchPage({ compareItems, onToggleCompare }) {
  const [params] = useSearchParams();
  const query = (params.get('q') || '').trim();
  const debouncedQuery = useDebounce(query, 300);
  const { products, categories, addToCart, activeFestival } = useStore();
  const [sortBy, setSortBy] = useState('featured');
  const [remoteResults, setRemoteResults] = useState(null);
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 12;

  useEffect(() => {
    setPage(1);
    if (!debouncedQuery) {
      setRemoteResults(null);
      return;
    }
    const controller = new AbortController();
    api
      .searchProducts(debouncedQuery, { limit: 100, signal: controller.signal })
      .then((list) => {
        if (!controller.signal.aborted && Array.isArray(list)) {
          setRemoteResults(list);
        }
      })
      .catch((err) => {
        if (err?.name !== 'AbortError') setRemoteResults(null);
      });
    return () => controller.abort();
  }, [debouncedQuery]);

  const results = useMemo(() => {
    const q = query.toLowerCase();
    const base =
      remoteResults !== null && query === debouncedQuery
        ? remoteResults
        : products.filter((p) => {
            if (!q) return true;
            return (
              p.title?.toLowerCase().includes(q) ||
              p.brand?.toLowerCase().includes(q) ||
              p.category?.toLowerCase().includes(q) ||
              p.description?.toLowerCase().includes(q)
            );
          });
    return [...base].sort((a, b) => {
        if (sortBy === 'price-asc') {
          return (a.pricing?.finalPrice ?? getDiscountedPrice(a.price, a.discountPercentage)) - (b.pricing?.finalPrice ?? getDiscountedPrice(b.price, b.discountPercentage));
        }
        if (sortBy === 'price-desc') {
          return (b.pricing?.finalPrice ?? getDiscountedPrice(b.price, b.discountPercentage)) - (a.pricing?.finalPrice ?? getDiscountedPrice(a.price, a.discountPercentage));
        }
        if (sortBy === 'rating') return (b.rating ?? 0) - (a.rating ?? 0);
        return 0;
      });
  }, [products, remoteResults, query, debouncedQuery, sortBy]);

  const totalPages = Math.max(1, Math.ceil(results.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedResults = useMemo(
    () => results.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [results, safePage]
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="max-w-7xl mx-auto px-4 sm:px-6 py-4 space-y-5"
    >
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
        <Link to="/" className="hover:text-[var(--theme-primary)]">
          Home
        </Link>
        <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
        <span className="text-slate-900 font-bold">Search Results</span>
      </nav>

      <div className="bg-white/95 rounded-2xl border border-slate-200/90 px-5 py-4 flex flex-wrap items-center justify-between gap-3 shadow-xs">
        <div className="flex items-center gap-3">
          <span
            style={{ backgroundColor: activeFestival.surfaceTint, color: activeFestival.primary }}
            className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
          >
            <Search className="w-5 h-5" aria-hidden="true" />
          </span>
          <div>
            <h1 className="font-display font-bold text-lg sm:text-xl text-slate-900">
              {query ? `Results for "${query}"` : 'All Products'}
            </h1>
            <p className="text-xs text-slate-500">
              {results.length} matching {results.length === 1 ? 'product' : 'products'} found
            </p>
          </div>
        </div>

        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          aria-label="Sort search results"
          className="h-9 px-3 rounded-lg border border-slate-200 bg-slate-50 text-xs font-bold text-slate-800"
        >
          <option value="featured">Featured</option>
          <option value="rating">Top Rated</option>
          <option value="price-asc">Price: Low to High</option>
          <option value="price-desc">Price: High to Low</option>
        </select>
      </div>

      {results.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-4">
          <PackageSearch className="w-12 h-12 text-slate-400 mx-auto" aria-hidden="true" />
          <div>
            <h2 className="font-display font-bold text-lg text-slate-900">
              No products matched &quot;{query}&quot;
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Try searching by category or jump straight into one of our department pages:
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            {(categories.length ? categories : ['smartphones', 'beauty', 'fragrances', 'furniture', 'groceries']).map((cat) => (
              <Link
                key={cat}
                to={`/category/${cat}`}
                style={{ backgroundColor: activeFestival.surfaceTint, color: activeFestival.primary }}
                className="px-4 py-2 rounded-xl text-xs font-bold hover:brightness-95 transition-all"
              >
                {formatCategoryLabel(cat)}
              </Link>
            ))}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {paginatedResults.map((product) => (
            <ProductCard
              key={product._id}
              product={product}
              onAddToCart={(p) => addToCart(p, 1)}
              isCompared={compareItems.some((i) => i._id === product._id)}
              onToggleCompare={onToggleCompare}
            />
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <nav
          aria-label="Search pagination"
          className="flex flex-wrap items-center justify-center gap-2 pt-2"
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
    </motion.div>
  );
}

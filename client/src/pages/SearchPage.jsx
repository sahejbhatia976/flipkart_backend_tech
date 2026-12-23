import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ChevronRight, PackageSearch, Search } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ProductCard } from '../components/ProductCard';
import { formatCategoryLabel, getDiscountedPrice } from '../lib/format';

export function SearchPage({ compareItems, onToggleCompare }) {
  const [params] = useSearchParams();
  const query = (params.get('q') || '').trim();
  const { products, categories, addToCart, activeFestival } = useStore();
  const [sortBy, setSortBy] = useState('featured');

  const results = useMemo(() => {
    const q = query.toLowerCase();
    return products
      .filter((p) => {
        if (!q) return true;
        return (
          p.title?.toLowerCase().includes(q) ||
          p.brand?.toLowerCase().includes(q) ||
          p.category?.toLowerCase().includes(q) ||
          p.description?.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (sortBy === 'price-asc') {
          return (a.pricing?.finalPrice ?? getDiscountedPrice(a.price, a.discountPercentage)) - (b.pricing?.finalPrice ?? getDiscountedPrice(b.price, b.discountPercentage));
        }
        if (sortBy === 'price-desc') {
          return (b.pricing?.finalPrice ?? getDiscountedPrice(b.price, b.discountPercentage)) - (a.pricing?.finalPrice ?? getDiscountedPrice(a.price, a.discountPercentage));
        }
        if (sortBy === 'rating') return (b.rating ?? 0) - (a.rating ?? 0);
        return 0;
      });
  }, [products, query, sortBy]);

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
          {results.map((product) => (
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
    </motion.div>
  );
}

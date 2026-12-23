import { SlidersHorizontal } from 'lucide-react';
import { formatCategoryLabel } from '../lib/format';

export function CategoryBar({
  categories,
  selectedCategory,
  onSelectCategory,
  sortBy,
  onSortChange,
  totalResults,
}) {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3">
      <div className="bg-white rounded-xl border border-slate-200 px-4 py-3 flex flex-col md:flex-row md:items-center justify-between gap-3 shadow-xs">
        {/* Category Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 md:pb-0">
          <button
            type="button"
            onClick={() => onSelectCategory('all')}
            style={selectedCategory === 'all' ? { backgroundColor: 'var(--theme-primary)' } : undefined}
            className={`h-9 px-4 rounded-full text-xs sm:text-sm font-bold shrink-0 transition-colors ${
              selectedCategory === 'all'
                ? 'text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            All Products
          </button>

          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => onSelectCategory(cat)}
              style={selectedCategory === cat ? { backgroundColor: 'var(--theme-primary)' } : undefined}
              className={`h-9 px-4 rounded-full text-xs sm:text-sm font-bold shrink-0 transition-colors ${
                selectedCategory === cat
                  ? 'text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {formatCategoryLabel(cat)}
            </button>
          ))}
        </div>

        {/* Count & Sort */}
        <div className="flex items-center justify-between md:justify-end gap-3 shrink-0 border-t md:border-t-0 pt-2 md:pt-0 border-slate-100">
          <span className="text-xs font-semibold text-slate-600">
            {totalResults} {totalResults === 1 ? 'result' : 'results'}
          </span>

          <div className="flex items-center gap-1.5">
            <SlidersHorizontal className="w-4 h-4 text-slate-500" aria-hidden="true" />
            <label htmlFor="sort-select" className="sr-only">
              Sort products
            </label>
            <select
              id="sort-select"
              value={sortBy}
              onChange={(e) => onSortChange(e.target.value)}
              className="h-9 pl-2.5 pr-7 rounded-lg border border-slate-200 bg-slate-50 text-slate-800 text-xs sm:text-sm font-semibold focus:border-[var(--theme-primary)] focus:outline-none"
            >
              <option value="featured">Featured</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="rating">Top Rated</option>
            </select>
          </div>
        </div>
      </div>
    </div>
  );
}

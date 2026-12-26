import { Link } from 'react-router-dom';
import { ArrowRight, Award, CheckCircle2, ShoppingCart, Star, Trash2, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatCategoryLabel, getDiscountedPrice } from '../lib/format';

export function CompareModal({ open, items, onClose, onRemoveItem, onClearAll, onAddToCart }) {
  const { formatPrice, t } = useStore();
  if (!open || !items.length) return null;

  const enriched = items.map((p) => {
    const finalPrice = p.pricing?.finalPrice ?? getDiscountedPrice(p.price, p.discountPercentage);
    const totalPct = p.pricing?.totalDiscountPct ?? Math.round(p.discountPercentage || 0);
    const savings = Math.max(0, p.price - finalPrice);
    const valueScore = (p.rating ?? 4) * 15 + totalPct * 1.6;
    return { ...p, finalPrice, savings, valueScore, totalPct };
  });

  const bestValueId = enriched.reduce(
    (best, cur) => (cur.valueScore > best.valueScore ? cur : best),
    enriched[0]
  )?._id;

  const topRatedId = enriched.reduce(
    (best, cur) => ((cur.rating ?? 0) > (best.rating ?? 0) ? cur : best),
    enriched[0]
  )?._id;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="compare-modal-title"
    >
      <div
        className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl border border-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4 bg-slate-50">
          <div>
            <h2 id="compare-modal-title" className="font-display font-bold text-lg text-slate-900">
              Side-by-Side Product Comparison ({enriched.length}/4)
            </h2>
            <p className="text-xs text-slate-500">
              Instant comparison across price, effective discount, rating &amp; stock availability
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              to={`/compare?ids=${enriched.map((i) => i._id).join(',')}`}
              onClick={onClose}
              style={{ backgroundColor: 'var(--theme-primary)' }}
              className="h-8 px-3 rounded-lg text-xs font-bold text-white inline-flex items-center gap-1 hover:brightness-95"
            >
              <span>Full Studio</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
            <button
              type="button"
              onClick={onClearAll}
              className="h-8 px-3 rounded-lg text-xs font-bold text-slate-600 hover:bg-slate-200 transition-colors"
            >
              Clear All
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close comparison"
              className="w-9 h-9 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200 inline-flex items-center justify-center"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-5 sm:p-6 overflow-auto">
          <div className={`grid gap-4 ${enriched.length === 1 ? 'grid-cols-1 max-w-sm mx-auto' : enriched.length === 2 ? 'grid-cols-2' : 'grid-cols-1 sm:grid-cols-3'}`}>
            {enriched.map((item) => {
              const isBestValue = enriched.length > 1 && item._id === bestValueId;
              const isTopRated = enriched.length > 1 && item._id === topRatedId;

              return (
                <div
                  key={item._id}
                  className={`rounded-2xl border p-4 flex flex-col relative ${
                    isBestValue
                      ? 'border-emerald-400 bg-emerald-50/30 shadow-sm'
                      : 'border-slate-200 bg-white'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onRemoveItem(item._id)}
                    aria-label={`Remove ${item.title} from compare`}
                    className="absolute top-3 right-3 w-7 h-7 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 inline-flex items-center justify-center"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>

                  <div className="flex flex-wrap gap-1.5 min-h-[24px] mb-2 pr-7">
                    {isBestValue && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#059669] text-white text-[10px] font-extrabold uppercase">
                        <Award className="w-3 h-3" aria-hidden="true" />
                        Best Value
                      </span>
                    )}
                    {isTopRated && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-extrabold uppercase">
                        <Star className="w-3 h-3 fill-amber-500 text-amber-500" aria-hidden="true" />
                        Top Rated
                      </span>
                    )}
                  </div>

                  <div className="h-36 rounded-xl bg-slate-50 p-3 flex items-center justify-center mb-3">
                    <img
                      src={item.thumbnail || item.images?.[0]}
                      alt={item.title}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-contain"
                    />
                  </div>

                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    {item.brand || formatCategoryLabel(item.category)}
                  </span>
                  <h3 className="font-display font-bold text-sm text-slate-900 line-clamp-2 min-h-[40px] mt-0.5">
                    {item.title}
                  </h3>

                  <dl className="mt-3 pt-3 border-t border-slate-100 space-y-2 text-xs flex-1">
                    <div className="flex justify-between">
                      <dt className="text-slate-500">Deal Price</dt>
                      <dd className="font-display font-extrabold text-slate-900">
                        {formatPrice(item.finalPrice)}
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-slate-500">Original MRP</dt>
                      <dd className="text-slate-400 line-through">{formatPrice(item.price)}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-slate-500">You Save</dt>
                      <dd className="font-bold text-[#059669]">
                        {formatPrice(item.savings)} ({item.totalPct}%)
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-slate-500">Rating</dt>
                      <dd className="font-bold text-slate-800 inline-flex items-center gap-1">
                        {(item.rating ?? 4.5).toFixed(1)}
                        <Star className="w-3 h-3 text-[#059669] fill-[#059669]" aria-hidden="true" />
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-slate-500">Stock</dt>
                      <dd className="font-semibold text-slate-700 inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3 text-[#059669]" aria-hidden="true" />
                        {item.stock > 0 ? `${item.stock} ready` : 'Out of stock'}
                      </dd>
                    </div>
                  </dl>

                  <button
                    type="button"
                    disabled={(item.stock ?? 0) <= 0}
                    onClick={() => onAddToCart(item)}
                    className="mt-4 w-full h-10 rounded-xl bg-[var(--theme-cta)] hover:bg-[var(--theme-cta-hover)] disabled:bg-slate-200 disabled:text-slate-500 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <ShoppingCart className="w-3.5 h-3.5" aria-hidden="true" />
                    {t('addToCart')}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Scale, ShoppingCart, Star, Zap } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatCategoryLabel, getDiscountedPrice } from '../lib/format';
import { computeProductFit } from '../lib/fitMatcher';

export function ProductCard({
  product,
  onAddToCart,
  isCompared = false,
  onToggleCompare,
  viewMode = 'grid',
}) {
  const { formatPrice, t, fitProfile } = useStore();
  const fit = fitProfile ? computeProductFit(product, fitProfile) : null;
  const discounted = product.pricing?.finalPrice ?? getDiscountedPrice(product.price, product.discountPercentage);
  const totalPct = product.pricing?.totalDiscountPct ?? Math.round(product.discountPercentage || 0);
  const hasDiscount = totalPct > 0;
  const isFlashDeal = Boolean(product.pricing?.isFlashDeal);
  const outOfStock = (product.stock ?? 0) <= 0;
  const detailUrl = `/product/${product._id}`;

  if (viewMode === 'list') {
    return (
      <motion.article
        layout
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.24 }}
        className="bg-white rounded-2xl border border-slate-200/90 hover:border-[var(--theme-border-tint)] hover:shadow-md transition-all p-4 flex flex-col sm:flex-row gap-4 sm:gap-6 items-stretch sm:items-center group"
      >
        <Link
          to={detailUrl}
          className="relative sm:w-44 h-44 rounded-xl bg-[#F8FAFC] p-3 flex items-center justify-center shrink-0 overflow-hidden"
        >
          <img
            src={product.thumbnail || product.images?.[0]}
            alt={product.title}
            loading="lazy"
            className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300"
          />
          {hasDiscount && (
            <span
              style={{ backgroundColor: 'var(--theme-primary)' }}
              className="absolute top-2 left-2 px-2 py-0.5 rounded-md text-white text-[10px] font-bold inline-flex items-center gap-0.5"
            >
              {isFlashDeal && <Zap className="w-2.5 h-2.5 fill-[#FFE500] text-[#FFE500]" aria-hidden="true" />}
              {totalPct}% {t('off')}
            </span>
          )}
        </Link>

        <div className="flex-1 min-w-0 flex flex-col justify-between gap-2">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                {product.brand || formatCategoryLabel(product.category)}
              </span>
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#059669] text-white text-[11px] font-bold">
                {(product.rating ?? 4.5).toFixed(1)}
                <Star className="w-3 h-3 fill-current" aria-hidden="true" />
              </span>
            </div>
            <Link to={detailUrl}>
              <h2 className="font-display font-bold text-base sm:text-lg text-slate-900 group-hover:text-[var(--theme-primary)] transition-colors">
                {product.title}
              </h2>
            </Link>
            <p className="text-xs sm:text-sm text-slate-600 line-clamp-2 mt-1">
              {product.description}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <div className="flex items-baseline gap-2">
              <span className="font-display font-extrabold text-xl text-slate-900">
                {formatPrice(discounted)}
              </span>
              {hasDiscount && (
                <span className="text-xs text-slate-400 line-through">
                  {formatPrice(product.price)}
                </span>
              )}
              {hasDiscount && (
                <span className="text-xs font-bold text-[#059669]">
                  {t('save')} {formatPrice(Math.max(0, product.price - discounted))}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              {onToggleCompare && (
                <button
                  type="button"
                  onClick={() => onToggleCompare(product)}
                  aria-pressed={isCompared}
                  className={`h-9 px-3 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 border transition-colors ${
                    isCompared
                      ? 'bg-[var(--theme-primary)] text-white border-transparent'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-[var(--theme-primary)] hover:text-[var(--theme-primary)]'
                  }`}
                >
                  <Scale className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{isCompared ? t('added') : t('compare')}</span>
                </button>
              )}
              <button
                type="button"
                disabled={outOfStock}
                onClick={() => onAddToCart(product)}
                className={`h-9 px-4 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${
                  outOfStock
                    ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                    : 'bg-[var(--theme-cta)] hover:bg-[var(--theme-cta-hover)] text-white'
                }`}
              >
                <ShoppingCart className="w-3.5 h-3.5" aria-hidden="true" />
                {outOfStock ? t('outOfStock') : t('addToCart')}
              </button>
            </div>
          </div>
        </div>
      </motion.article>
    );
  }

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.08 }}
      transition={{ duration: 0.28 }}
      whileHover={{ y: -3 }}
      className="bg-white rounded-xl border border-slate-200 hover:border-[var(--theme-border-tint)] hover:shadow-lg transition-shadow duration-200 flex flex-col overflow-hidden group"
    >
      {/* Clickable Thumbnail */}
      <div className="relative">
        <Link to={detailUrl} className="block w-full focus-visible:outline-inset">
          <div className="relative bg-[#F8FAFC] aspect-square w-full overflow-hidden flex items-center justify-center p-4">
            <img
              src={product.thumbnail || product.images?.[0]}
              alt={product.title}
              loading="lazy"
              className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300"
            />

            {hasDiscount && (
              <span
                style={{ backgroundColor: 'var(--theme-primary)' }}
                className="absolute top-2 left-2 sm:top-2.5 sm:left-2.5 px-1.5 sm:px-2 py-0.5 rounded-md text-white text-[10px] sm:text-[11px] font-bold shadow-xs inline-flex items-center gap-0.5"
              >
                {isFlashDeal && <Zap className="w-2.5 h-2.5 fill-[#FFE500] text-[#FFE500]" aria-hidden="true" />}
                {totalPct}% {t('off')}
              </span>
            )}
          </div>
        </Link>

        {onToggleCompare && (
          <button
            type="button"
            onClick={() => onToggleCompare(product)}
            aria-pressed={isCompared}
            aria-label={isCompared ? `Remove ${product.title} from compare` : `Compare ${product.title}`}
            className={`absolute top-2 right-2 sm:top-2.5 sm:right-2.5 h-7 w-7 sm:w-auto sm:px-2 rounded-full text-[11px] font-bold inline-flex items-center justify-center gap-1 border shadow-2xs transition-colors ${
              isCompared
                ? 'bg-[var(--theme-primary)] text-white border-transparent'
                : 'bg-white/95 text-slate-700 border-slate-200 hover:border-[var(--theme-primary)] hover:text-[var(--theme-primary)]'
            }`}
          >
            <Scale className="w-3 h-3 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">{isCompared ? t('added') : t('compare')}</span>
          </button>
        )}
      </div>

      <Link
        to={detailUrl}
        className="text-left p-4 flex-1 flex flex-col focus-visible:outline-inset"
      >
        <div className="flex items-center justify-between gap-2 mb-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 truncate">
            {product.brand || formatCategoryLabel(product.category)}
          </span>
          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#059669] text-white text-[11px] font-bold shrink-0">
            {(product.rating ?? 4.5).toFixed(1)}
            <Star className="w-3 h-3 fill-current" aria-hidden="true" />
          </span>
        </div>

        <h2 className="font-display font-semibold text-slate-900 text-sm sm:text-base line-clamp-2 mb-1.5 group-hover:text-[var(--theme-primary)] transition-colors">
          {product.title}
        </h2>

        <p className="text-xs text-slate-600 line-clamp-2 mb-3 flex-1">
          {product.description}
        </p>

        <div className="flex items-baseline gap-2 flex-wrap">
          <span className="font-display font-bold text-lg text-slate-900">
            {formatPrice(discounted)}
          </span>
          {hasDiscount && (
            <span className="text-xs text-slate-400 line-through">
              {formatPrice(product.price)}
            </span>
          )}
          {fit && (
            <span
              className={`ml-auto text-[10px] font-extrabold px-1.5 py-0.5 rounded-full ${
                fit.score >= 88
                  ? 'bg-emerald-100 text-[#059669]'
                  : 'bg-amber-100 text-amber-800'
              }`}
            >
              {fit.score}% Fit
            </span>
          )}
        </div>
      </Link>

      {/* Add to Cart Footer */}
      <div className="px-4 pb-4 pt-1">
        <button
          type="button"
          disabled={outOfStock}
          onClick={() => onAddToCart(product)}
          className={`w-full h-10 rounded-lg text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors ${
            outOfStock
              ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
              : 'bg-[var(--theme-surface-tint)] text-[var(--theme-primary)] border border-[var(--theme-border-tint)] hover:bg-[var(--theme-cta)] hover:text-white hover:border-transparent'
          }`}
        >
          <ShoppingCart className="w-4 h-4" aria-hidden="true" />
          {outOfStock ? 'Out of Stock' : 'Add to Cart'}
        </button>
      </div>
    </motion.article>
  );
}

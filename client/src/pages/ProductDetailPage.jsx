import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  CheckCircle2,
  ChevronRight,
  Gift,
  MapPin,
  Minus,
  Plus,
  RefreshCw,
  Ruler,
  Scale,
  ShieldCheck,
  ShoppingCart,
  Star,
  Tag,
  Truck,
  Users,
  Zap,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { api } from '../lib/api';
import { ProductCard } from '../components/ProductCard';
import { ProductReviews } from '../components/ProductReviews';
import { formatCategoryLabel, getDiscountedPrice } from '../lib/format';
import { computeProductFit } from '../lib/fitMatcher';

export function ProductDetailPage({ onBuyNow, onOpenAuth, compareItems, onToggleCompare }) {
  const { id } = useParams();
  const { products, loadingCatalog, addToCart, activeFestival, formatPrice, t, token, activeGroupCode, fitProfile, showToast } = useStore();
  const product = products.find((p) => p._id === id);

  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [qty, setQty] = useState(1);
  const [pincode, setPincode] = useState('');
  const [pincodeStatus, setPincodeStatus] = useState(null);

  const similarProducts = useMemo(() => {
    if (!product) return [];
    return products
      .filter((p) => p.category === product.category && p._id !== product._id)
      .slice(0, 4);
  }, [products, product]);

  if (loadingCatalog) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <div className="bg-white rounded-2xl border border-slate-200 p-8 animate-pulse grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="aspect-square bg-slate-200 rounded-xl" />
          <div className="space-y-4">
            <div className="h-4 bg-slate-200 rounded w-1/4" />
            <div className="h-8 bg-slate-200 rounded w-3/4" />
            <div className="h-10 bg-slate-200 rounded w-1/3" />
            <div className="h-24 bg-slate-200 rounded" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16 text-center">
        <div className="bg-white rounded-2xl border border-slate-200 p-10 shadow-xs">
          <h1 className="font-display font-bold text-2xl text-slate-900 mb-2">
            Product not found
          </h1>
          <p className="text-sm text-slate-600 mb-5">
            This item may have moved or is currently unavailable.
          </p>
          <Link
            to="/category/all"
            style={{ backgroundColor: activeFestival.primary }}
            className="inline-flex items-center h-10 px-5 rounded-xl text-white text-sm font-bold"
          >
            Browse All Products
          </Link>
        </div>
      </div>
    );
  }

  const gallery = Array.from(
    new Set([product.thumbnail, ...(product.images || [])].filter(Boolean))
  );
  const activeImg = gallery[selectedImageIdx] || gallery[0];
  const discounted = product.pricing?.finalPrice ?? getDiscountedPrice(product.price, product.discountPercentage);
  const totalPct = product.pricing?.totalDiscountPct ?? Math.round(product.discountPercentage || 0);
  const basePct = product.pricing?.baseDiscountPct ?? Math.round(product.discountPercentage || 0);
  const festBoost = product.pricing?.festivalBoostPct ?? 0;
  const flashBoost = product.pricing?.flashBoostPct ?? 0;
  const hasDiscount = totalPct > 0;
  const savings = Math.max(0, product.price - discounted);
  const outOfStock = (product.stock ?? 0) <= 0;
  const isCompared = compareItems.some((i) => i._id === product._id);

  function handleCheckPincode(e) {
    e.preventDefault();
    if (!/^\d{6}$/.test(pincode.trim())) {
      setPincodeStatus({ ok: false, msg: 'Please enter a valid 6-digit pincode.' });
      return;
    }
    setPincodeStatus({
      ok: true,
      msg: `Available at ${pincode.trim()} · ${activeFestival.deliveryBadge}`,
    });
  }

  return (
    <motion.div
      key={product._id}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="max-w-7xl mx-auto px-4 sm:px-6 py-4 space-y-6"
    >
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-slate-500">
        <Link to="/" className="hover:text-[var(--theme-primary)]">
          Home
        </Link>
        <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
        <Link
          to={`/category/${product.category}`}
          className="hover:text-[var(--theme-primary)]"
        >
          {formatCategoryLabel(product.category)}
        </Link>
        <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
        <span className="text-slate-900 font-bold truncate max-w-[260px]">{product.title}</span>
      </nav>

      {/* Main Product Sheet */}
      <div className="bg-white/95 rounded-2xl border border-slate-200/90 p-5 sm:p-8 shadow-xs grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Gallery */}
        <div className="lg:col-span-5 space-y-4">
          <div className="relative aspect-square rounded-2xl bg-[#F8FAFC] border border-slate-200 p-6 flex items-center justify-center overflow-hidden">
            <img
              src={activeImg}
              alt={product.title}
              className="w-full h-full object-contain"
            />
            {hasDiscount && (
              <span
                style={{ backgroundColor: activeFestival.primary }}
                className="absolute top-3 left-3 px-2.5 py-1 rounded-lg text-white text-xs font-extrabold shadow-xs"
              >
                {totalPct}% {t('off')}
              </span>
            )}
          </div>

          {gallery.length > 1 && (
            <div className="flex gap-2.5 overflow-x-auto pb-1">
              {gallery.map((img, i) => (
                <button
                  key={`${img}-${i}`}
                  type="button"
                  onClick={() => setSelectedImageIdx(i)}
                  style={
                    i === selectedImageIdx
                      ? { borderColor: activeFestival.primary }
                      : undefined
                  }
                  className={`w-16 h-16 rounded-xl border-2 bg-white p-1.5 shrink-0 transition-all ${
                    i === selectedImageIdx ? 'shadow-sm' : 'border-slate-200 opacity-75 hover:opacity-100'
                  }`}
                >
                  <img
                    src={img}
                    alt=""
                    width={64}
                    height={64}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-contain"
                  />
                </button>
              ))}
            </div>
          )}

          {/* Action Buttons on Desktop under Gallery */}
          <div className="grid grid-cols-2 gap-3 pt-1">
            <button
              type="button"
              disabled={outOfStock}
              onClick={() => addToCart(product, qty)}
              style={{ backgroundColor: activeFestival.primary }}
              className="h-12 px-4 rounded-xl hover:brightness-95 disabled:bg-slate-200 disabled:text-slate-500 text-white text-sm font-bold inline-flex items-center justify-center gap-2 shadow-sm transition-all"
            >
              <ShoppingCart className="w-4 h-4" aria-hidden="true" />
              <span>{t('addToCart')}</span>
            </button>

            <button
              type="button"
              disabled={outOfStock}
              onClick={() => onBuyNow(product, qty)}
              style={{ backgroundColor: activeFestival.ctaBg }}
              className="h-12 px-4 rounded-xl hover:brightness-95 disabled:bg-slate-200 disabled:text-slate-500 text-white text-sm font-bold inline-flex items-center justify-center gap-2 shadow-sm transition-all"
            >
              <Zap className="w-4 h-4" aria-hidden="true" />
              <span>{t('buyNow')}</span>
            </button>
          </div>

          {activeGroupCode && token && (
            <button
              type="button"
              disabled={outOfStock}
              onClick={async () => {
                try {
                  await api.addGroupItem(token, activeGroupCode, product._id, qty);
                  showToast(`Added to Group Room ${activeGroupCode}!`);
                } catch (err) {
                  showToast(err.message || 'Add permission locked by host', 'info');
                }
              }}
              className="w-full h-10 rounded-xl border border-[var(--theme-border-tint)] bg-[var(--theme-surface-tint)] text-[var(--theme-primary)] hover:brightness-95 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-all"
            >
              <Users className="w-4 h-4" aria-hidden="true" />
              <span>Add to Active Group Cart ({activeGroupCode})</span>
            </button>
          )}
        </div>

        {/* Right Info & Offers */}
        <div className="lg:col-span-7 flex flex-col space-y-5">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
              <Link
                to={`/category/${product.category}`}
                style={{ color: activeFestival.primary }}
                className="text-xs font-extrabold uppercase tracking-wider hover:underline"
              >
                {product.brand || formatCategoryLabel(product.category)} · {formatCategoryLabel(product.category)}
              </Link>

              <button
                type="button"
                onClick={() => onToggleCompare(product)}
                aria-pressed={isCompared}
                className={`h-8 px-3 rounded-full text-xs font-bold inline-flex items-center gap-1.5 border transition-colors ${
                  isCompared
                    ? 'bg-[var(--theme-primary)] text-white border-transparent'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-[var(--theme-primary)] hover:text-[var(--theme-primary)]'
                }`}
              >
                <Scale className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{isCompared ? 'In Compare List' : 'Add to Compare'}</span>
              </button>
            </div>

            <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-slate-900 leading-tight">
              {product.title}
            </h1>

            <div className="flex flex-wrap items-center gap-3 mt-2.5">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-[#059669] text-white text-xs font-bold">
                {(product.rating ?? 4.5).toFixed(1)}
                <Star className="w-3 h-3 fill-current" aria-hidden="true" />
              </span>
              <span className="text-xs font-semibold text-slate-600 inline-flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#059669]" aria-hidden="true" />
                {product.stock > 0 ? `${product.stock} units in stock` : 'Out of stock'}
              </span>
              <span className="text-xs font-bold px-2 py-0.5 rounded bg-[var(--theme-surface-tint)] text-[var(--theme-primary)]">
                Flipkart Assured
              </span>
            </div>
          </div>

          {/* Price Block */}
          <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-4">
            <div className="flex items-baseline gap-3 flex-wrap">
              <span className="font-display font-extrabold text-3xl text-slate-900">
                {formatPrice(discounted)}
              </span>
              {hasDiscount && (
                <>
                  <span className="text-base text-slate-400 line-through">
                    {formatPrice(product.price)}
                  </span>
                  <span className="text-sm font-extrabold text-[#059669]">
                    {totalPct}% {t('off')}
                  </span>
                </>
              )}
            </div>
            {savings > 0 && (
              <p className="text-xs font-bold text-[#059669] mt-1">
                {product.pricing?.saleLabel || activeFestival.shortName}: {t('save')} {formatPrice(savings)} from original MRP!
              </p>
            )}
            {(festBoost > 0 || flashBoost > 0) && (
              <div className="mt-2.5 pt-2.5 border-t border-slate-200/80 flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
                <span className="px-2 py-0.5 rounded bg-slate-200/80 text-slate-700">
                  Base: −{basePct}%
                </span>
                {festBoost > 0 && (
                  <span
                    style={{ backgroundColor: activeFestival.surfaceTint, color: activeFestival.primary }}
                    className="px-2 py-0.5 rounded border border-[var(--theme-border-tint)]"
                  >
                    + {activeFestival.shortName}: −{festBoost}%
                  </span>
                )}
                {flashBoost > 0 && (
                  <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 inline-flex items-center gap-1">
                    <Zap className="w-3 h-3 fill-amber-500 text-amber-600" aria-hidden="true" />
                    + Flash Drop: −{flashBoost}%
                  </span>
                )}
              </div>
            )}
          </div>

          <p className="text-sm text-slate-700 leading-relaxed">{product.description}</p>

          {/* Profile Fit Match Verdict Card */}
          {(() => {
            const fit = fitProfile ? computeProductFit(product, fitProfile) : null;
            return (
              <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <span
                    style={{ backgroundColor: activeFestival.surfaceTint, color: activeFestival.primary }}
                    className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                  >
                    <Ruler className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <div className="text-xs">
                    {fit ? (
                      <>
                        <p className="font-display font-bold text-slate-900">
                          <span className={fit.score >= 88 ? 'text-[#059669]' : 'text-amber-700'}>
                            {fit.score}% Match
                          </span>{' '}
                          · {fit.badge}
                        </p>
                        <p className="text-slate-600 mt-0.5">{fit.reason}</p>
                      </>
                    ) : (
                      <>
                        <p className="font-display font-bold text-slate-900">
                          Check how this fits your profile
                        </p>
                        <p className="text-slate-600 mt-0.5">
                          Enter height, weight, shoulder width &amp; hand span for personalized fit scoring.
                        </p>
                      </>
                    )}
                  </div>
                </div>
                <Link
                  to="/fit-matcher"
                  style={{ color: activeFestival.primary }}
                  className="text-xs font-extrabold whitespace-nowrap hover:underline shrink-0"
                >
                  {fit ? 'Tune Metrics →' : 'Open Fit Matcher →'}
                </Link>
              </div>
            );
          })()}

          {/* Festive Offers Box */}
          <div
            style={{ backgroundColor: 'var(--theme-surface-tint)', borderColor: 'var(--theme-border-tint)' }}
            className="rounded-2xl border p-4 space-y-2 text-xs text-slate-800"
          >
            <p className="font-display font-bold text-sm flex items-center gap-2" style={{ color: activeFestival.primary }}>
              <Tag className="w-4 h-4" aria-hidden="true" />
              <span>Available {activeFestival.shortName} Offers</span>
            </p>
            <p className="flex items-start gap-2">
              <Gift className="w-3.5 h-3.5 mt-0.5 shrink-0 text-amber-600" aria-hidden="true" />
              <span><strong>Free Festive Gift Wrap:</strong> Available on orders during {activeFestival.name}.</span>
            </p>
            <p className="flex items-start gap-2">
              <ShieldCheck className="w-3.5 h-3.5 mt-0.5 shrink-0 text-[#059669]" aria-hidden="true" />
              <span><strong>Instant Bank Cashback:</strong> Flat 10% extra discount on major credit/debit cards &amp; UPI.</span>
            </p>
          </div>

          {/* Quantity & Pincode Delivery Checker */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
            <div>
              <span className="text-xs font-bold text-slate-700 block mb-1.5">Quantity</span>
              <div className="inline-flex items-center rounded-xl border border-slate-300 bg-white">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="w-10 h-10 flex items-center justify-center text-slate-700 hover:bg-slate-100 rounded-l-xl"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-10 text-center text-sm font-bold text-slate-900">{qty}</span>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  onClick={() => setQty((q) => Math.min(product.stock || 99, q + 1))}
                  className="w-10 h-10 flex items-center justify-center text-slate-700 hover:bg-slate-100 rounded-r-xl"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="pincode-input" className="text-xs font-bold text-slate-700 flex items-center gap-1 mb-1.5">
                <MapPin className="w-3.5 h-3.5" style={{ color: activeFestival.primary }} aria-hidden="true" />
                <span>{t('checkDelivery')}</span>
              </label>
              <form onSubmit={handleCheckPincode} className="flex gap-2">
                <input
                  id="pincode-input"
                  type="text"
                  maxLength={6}
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value)}
                  placeholder="Enter 6-digit pincode"
                  className="flex-1 h-10 px-3 rounded-xl border border-slate-300 text-xs font-medium focus:border-[var(--theme-primary)] focus:outline-none"
                />
                <button
                  type="submit"
                  style={{ color: activeFestival.primary }}
                  className="h-10 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold"
                >
                  {t('check')}
                </button>
              </form>
              {pincodeStatus && (
                <p className={`text-[11px] font-semibold mt-1.5 ${pincodeStatus.ok ? 'text-[#059669]' : 'text-red-600'}`}>
                  {pincodeStatus.msg}
                </p>
              )}
            </div>
          </div>

          {/* Buyer Guarantees */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t border-slate-100 text-xs text-slate-600">
            <div className="flex items-center gap-2">
              <Truck className="w-4 h-4 shrink-0" style={{ color: activeFestival.primary }} />
              <span>Free Express Shipping</span>
            </div>
            <div className="flex items-center gap-2">
              <RefreshCw className="w-4 h-4 shrink-0 text-[#059669]" />
              <span>7-Day Easy Replacement</span>
            </div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 shrink-0 text-amber-600" />
              <span>100% Genuine Brand</span>
            </div>
          </div>

          {/* Specs Summary Table */}
          <div className="pt-2">
            <h2 className="font-display font-bold text-sm text-slate-900 mb-2">{t('productHighlights')}</h2>
            <dl className="grid grid-cols-2 gap-x-6 gap-y-2 text-xs rounded-xl bg-slate-50 border border-slate-200/80 p-4">
              <div>
                <dt className="text-slate-500">Brand</dt>
                <dd className="font-bold text-slate-900">{product.brand || 'Verified Brand'}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Category</dt>
                <dd className="font-bold text-slate-900">{formatCategoryLabel(product.category)}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Rating</dt>
                <dd className="font-bold text-slate-900">{(product.rating ?? 4.5).toFixed(1)} / 5.0</dd>
              </div>
              <div>
                <dt className="text-slate-500">Availability</dt>
                <dd className="font-bold text-[#059669]">
                  {product.stock > 0 ? 'In Stock & Ready' : 'Out of Stock'}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </div>

      {/* Customer Ratings & Reviews (MongoDB persisted) */}
      <ProductReviews
        productId={product._id}
        fallbackRating={product.rating ?? 4.5}
        onOpenAuth={onOpenAuth}
      />

      {/* Similar Products in same Category */}
      {similarProducts.length > 0 && (
        <section aria-label="Similar products" className="pt-2">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display font-bold text-lg sm:text-xl text-slate-900">
              More in {formatCategoryLabel(product.category)}
            </h2>
            <Link
              to={`/category/${product.category}`}
              style={{ color: activeFestival.primary }}
              className="text-xs font-bold hover:underline"
            >
              View All →
            </Link>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {similarProducts.map((p) => (
              <ProductCard
                key={p._id}
                product={p}
                onAddToCart={(item) => addToCart(item, 1)}
                isCompared={compareItems.some((i) => i._id === p._id)}
                onToggleCompare={onToggleCompare}
              />
            ))}
          </div>
        </section>
      )}
    </motion.div>
  );
}

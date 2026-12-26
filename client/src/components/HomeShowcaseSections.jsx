import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Star,
  Truck,
  Wallet,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatCategoryLabel, getDiscountedPrice } from '../lib/format';
import { SmartBudgetPlanner } from './SmartBudgetPlanner';
import { FlashSaleBanner } from './FlashSaleBanner';

function AutoDealCarousel({ title, subtitle, products, viewAllTo, intervalMs = 4200 }) {
  const { activeFestival, formatPrice, t } = useStore();
  const [startIdx, setStartIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const visibleCount = Math.min(5, products.length);

  useEffect(() => {
    if (paused || products.length <= 2) return undefined;
    const id = window.setInterval(() => {
      setStartIdx((prev) => (prev + 1) % products.length);
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [paused, products.length, intervalMs]);

  if (!products.length) return null;

  const displayed = Array.from({ length: visibleCount }, (_, offset) => {
    return products[(startIdx + offset) % products.length];
  });

  return (
    <motion.section
      aria-label={title}
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.4 }}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="bg-white/95 rounded-2xl border border-slate-200/90 p-4 sm:p-5 shadow-[0_1px_4px_rgba(15,23,42,0.04)]"
    >
      <div className="flex items-center justify-between gap-3 mb-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="font-display font-bold text-lg sm:text-xl text-slate-900">
              {title}
            </h2>
            <span
              className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider"
              style={{
                backgroundColor: activeFestival.surfaceTint,
                color: activeFestival.primary,
              }}
            >
              Auto-Showcase
            </span>
          </div>
          {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {products.length > 2 && (
            <div className="hidden sm:flex items-center gap-1">
              <button
                type="button"
                onClick={() => setStartIdx((prev) => (prev - 1 + products.length) % products.length)}
                aria-label={`Previous ${title}`}
                className="w-8 h-8 rounded-full border border-slate-200 hover:bg-slate-100 text-slate-700 inline-flex items-center justify-center transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setStartIdx((prev) => (prev + 1) % products.length)}
                aria-label={`Next ${title}`}
                className="w-8 h-8 rounded-full border border-slate-200 hover:bg-slate-100 text-slate-700 inline-flex items-center justify-center transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}

          <Link
            to={viewAllTo}
            aria-label={`View all ${title}`}
            style={{ backgroundColor: activeFestival.primary }}
            className="h-9 pl-3.5 pr-2.5 rounded-full hover:brightness-95 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-all"
          >
            <span>{t('viewAll')}</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>

      <AnimatePresence mode="popLayout">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
          {displayed.map((product) => {
            const discounted = product.pricing?.finalPrice ?? getDiscountedPrice(product.price, product.discountPercentage);
            const discountPct = product.pricing?.totalDiscountPct ?? Math.round(product.discountPercentage || 0);

            return (
              <motion.div
                key={`${product._id}-${startIdx}`}
                layout
                initial={{ opacity: 0.5, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.28 }}
                whileHover={{ y: -4 }}
              >
                <Link
                  to={`/product/${product._id}`}
                  className="group h-full text-left rounded-xl border border-slate-200/90 hover:border-[var(--theme-border-tint)] hover:shadow-md bg-white p-3 flex flex-col transition-shadow duration-200"
                >
                  <div className="relative aspect-square w-full rounded-lg bg-[#F8FAFC] flex items-center justify-center p-2.5 overflow-hidden mb-3">
                    <img
                      src={product.thumbnail || product.images?.[0]}
                      alt={product.title}
                      loading="lazy"
                      className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300"
                    />
                    <span className="absolute bottom-2 left-2 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-white/95 border border-slate-200 text-[11px] font-bold text-slate-800 shadow-2xs">
                      {(product.rating ?? 4.5).toFixed(1)}
                      <Star className="w-2.5 h-2.5 text-[#059669] fill-[#059669]" aria-hidden="true" />
                    </span>
                  </div>

                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 truncate">
                    {product.brand || formatCategoryLabel(product.category)}
                  </span>

                  <h3 className="font-semibold text-slate-900 text-xs sm:text-sm line-clamp-1 mt-0.5 group-hover:text-[var(--theme-primary)] transition-colors">
                    {product.title}
                  </h3>

                  <div className="mt-1.5 flex items-baseline gap-1.5 flex-wrap">
                    <span className="font-display font-bold text-sm sm:text-base text-slate-900">
                      {formatPrice(discounted)}
                    </span>
                    {discountPct > 0 && (
                      <>
                        <span className="text-[11px] text-slate-400 line-through">
                          {formatPrice(product.price)}
                        </span>
                        <span className="text-[11px] font-bold text-[#059669]">
                          {discountPct}% off
                        </span>
                      </>
                    )}
                  </div>
                </Link>
              </motion.div>
            );
          })}
        </div>
      </AnimatePresence>
    </motion.section>
  );
}

export function HomeShowcaseSections({ products, onSelectProduct }) {
  const { activeFestival, categories, formatPrice, t } = useStore();
  if (!products.length) return null;

  const topDeals = [...products]
    .sort((a, b) => (b.pricing?.totalDiscountPct ?? b.discountPercentage ?? 0) - (a.pricing?.totalDiscountPct ?? a.discountPercentage ?? 0))
    .slice(0, 4);

  const smartphones = products.filter((p) => p.category === 'smartphones');
  const beautyAndScents = products.filter(
    (p) => p.category === 'beauty' || p.category === 'fragrances'
  );
  const furnitureItems = products.filter((p) => p.category === 'furniture');

  const promoCards = [
    {
      id: 'smartphones-spotlight',
      to: '/category/smartphones',
      tag: 'BESTSELLER',
      title: '5G Smartphones Store',
      offer: 'Special Prices · Up to 18% Off',
      barColor: activeFestival.primary,
      product: smartphones[0] || topDeals[0],
    },
    {
      id: 'beauty-spotlight',
      to: '/category/fragrances',
      tag: 'TOP RATED',
      title: 'Signature Scents & Glow',
      offer: 'Assured Genuine · Min. 10% Off',
      barColor: activeFestival.secondary,
      product: beautyAndScents[0] || topDeals[1],
    },
    {
      id: 'home-spotlight',
      to: '/category/furniture',
      tag: 'TRENDING',
      title: 'Modern Living & Decor',
      offer: 'Curated Home · Fast Delivery',
      barColor: '#92400E',
      product: furnitureItems[0] || topDeals[2],
    },
  ];

  const categoryCards = (categories.length
    ? categories
    : ['smartphones', 'beauty', 'fragrances', 'furniture', 'groceries']
  ).map((cat) => {
    const matching = products.filter((p) => p.category === cat);
    const best = matching[0];
    return {
      slug: cat,
      title: formatCategoryLabel(cat),
      count: matching.length,
      image: best?.thumbnail || best?.images?.[0],
    };
  });

  const guarantees = [
    { icon: ShieldCheck, title: 'Flipkart Assured', desc: 'Quality checked before dispatch' },
    { icon: Truck, title: 'Free Express Delivery', desc: activeFestival.deliveryBadge },
    { icon: RefreshCw, title: '7-Day Replacement', desc: 'Easy returns with zero hassle' },
    { icon: Wallet, title: 'Flexible Payments', desc: 'UPI, Cards, Net Banking & COD' },
  ];

  const tickerItems = [
    `${activeFestival.shortName} Specials Live`,
    activeFestival.deliveryBadge,
    'Instant Bank Offers on 5G Flagships',
    'Smart Budget Bundle Extra Savings',
    '100% Authentic Verified Brands',
    'Easy 7-Day Replacement Guarantee',
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-4 space-y-5">
      {/* Live Smooth Marquee Festival Strip */}
      <div className="bg-white/95 rounded-xl border border-slate-200/80 py-2 overflow-hidden shadow-2xs">
        <div className="animate-marquee text-xs font-bold text-slate-700">
          {[...tickerItems, ...tickerItems].map((text, idx) => (
            <span key={idx} className="inline-flex items-center gap-2 mx-6 whitespace-nowrap">
              <Sparkles
                className="w-3.5 h-3.5 shrink-0"
                style={{ color: activeFestival.primary }}
                aria-hidden="true"
              />
              <span>{text}</span>
            </span>
          ))}
        </div>
      </div>

      {/* Live Dynamic Flash & Festival Sale Countdown Strip */}
      <FlashSaleBanner />

      {/* Festival-Themed Featured Deal Bento Block ("Top Deals of the Day") */}
      <motion.section
        aria-label="Top Deals of the Day"
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.12 }}
        transition={{ duration: 0.4 }}
        style={{ background: activeFestival.bentoBg }}
        className="relative overflow-hidden rounded-2xl p-4 sm:p-6 shadow-md transition-all duration-500"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[520px] h-52 rounded-full bg-white/15 blur-3xl"
        />

        <div className="relative z-10 flex items-center justify-between gap-3 mb-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span
                className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider"
                style={{
                  backgroundColor: activeFestival.accent,
                  color: activeFestival.accentText,
                }}
              >
                {activeFestival.badge}
              </span>
            </div>
            <h2 className="font-display font-extrabold text-lg sm:text-2xl text-white tracking-tight">
              {t('topDealsHeading')}
            </h2>
            <p className="text-xs sm:text-sm text-white/85 mt-0.5">
              Handpicked {activeFestival.shortName} price drops across mobiles, beauty, fragrances &amp; home
            </p>
          </div>

          <Link
            to="/category/deals"
            aria-label="See all top deals"
            className="w-10 h-10 sm:w-auto sm:h-9 sm:px-4 rounded-full bg-white text-slate-900 hover:bg-[#FFE500] font-bold text-xs inline-flex items-center justify-center gap-1.5 shadow-sm transition-colors shrink-0"
          >
            <span className="hidden sm:inline">{t('viewAllDeals')}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="relative z-10 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {topDeals.map((product) => {
            const discounted = product.pricing?.finalPrice ?? getDiscountedPrice(product.price, product.discountPercentage);
            const pct = product.pricing?.totalDiscountPct ?? Math.max(5, Math.round(product.discountPercentage || 10));

            return (
              <motion.div
                key={product._id}
                whileHover={{ y: -4 }}
                transition={{ type: 'spring', stiffness: 280, damping: 20 }}
              >
                <Link
                  to={`/product/${product._id}`}
                  className="group h-full bg-white rounded-xl p-3 text-left flex flex-col shadow-xs hover:shadow-xl transition-shadow duration-200"
                >
                  <div className="aspect-square w-full rounded-lg bg-[#F8FAFC] flex items-center justify-center p-3 overflow-hidden mb-2.5">
                    <img
                      src={product.thumbnail || product.images?.[0]}
                      alt={product.title}
                      loading="lazy"
                      className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                  <span className="text-xs sm:text-sm font-semibold text-slate-800 line-clamp-1 group-hover:text-[var(--theme-primary)] transition-colors">
                    {product.title}
                  </span>
                  <span className="text-xs sm:text-sm font-extrabold text-[#059669] mt-0.5">
                    Min. {pct}% {t('off')} · {formatPrice(discounted)}
                  </span>
                </Link>
              </motion.div>
            );
          })}
        </div>
      </motion.section>

      {/* Dedicated Department Cards Linking to Each Multi-Page Category */}
      <motion.section
        aria-label="Shop by department"
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.12 }}
        transition={{ duration: 0.35 }}
        className="bg-white/95 rounded-2xl border border-slate-200/90 p-4 sm:p-5 shadow-xs"
      >
        <div className="flex items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="font-display font-bold text-lg sm:text-xl text-slate-900">
              {t('shopByDepartment')}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Dedicated pages with brand filters, ratings &amp; price sorting
            </p>
          </div>
          <Link
            to="/category/all"
            style={{ color: activeFestival.primary }}
            className="text-xs font-bold hover:underline inline-flex items-center gap-1"
          >
            <span>{t('browseAll')}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {categoryCards.map((cat) => (
            <Link
              key={cat.slug}
              to={`/category/${cat.slug}`}
              className="group rounded-xl border border-slate-200 hover:border-[var(--theme-border-tint)] bg-slate-50/70 hover:bg-white p-3 flex flex-col items-center text-center transition-all hover:shadow-md"
            >
              <div className="w-20 h-20 rounded-xl bg-white p-2 flex items-center justify-center shadow-2xs mb-2.5 overflow-hidden">
                {cat.image && (
                  <img
                    src={cat.image}
                    alt={cat.title}
                    loading="lazy"
                    className="w-full h-full object-contain group-hover:scale-105 transition-transform"
                  />
                )}
              </div>
              <span className="font-display font-bold text-xs sm:text-sm text-slate-900 group-hover:text-[var(--theme-primary)] transition-colors">
                {cat.title}
              </span>
              <span className="text-[11px] font-semibold text-slate-500 mt-0.5">
                {cat.count} products →
              </span>
            </Link>
          ))}
        </div>
      </motion.section>

      {/* Standout Innovation: Smart Budget & Gift Bundle Builder */}
      <SmartBudgetPlanner products={products} onSelectProduct={onSelectProduct} />

      {/* 3-Column Promotional Category Spotlight Strip */}
      <section aria-label="Featured category spotlights" className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {promoCards.map((card) => (
          <motion.div
            key={card.id}
            whileHover={{ y: -4 }}
            transition={{ type: 'spring', stiffness: 260, damping: 20 }}
          >
            <Link
              to={card.to}
              className="group h-full text-left bg-white rounded-2xl border border-slate-200/90 overflow-hidden hover:shadow-lg transition-shadow duration-200 flex flex-col"
            >
              <div className="relative h-44 bg-[#F8FAFC] p-4 flex items-center justify-center">
                <span className="absolute top-3 right-3 px-2 py-0.5 rounded bg-slate-900/80 text-white text-[10px] font-bold tracking-wider">
                  {card.tag}
                </span>
                {card.product && (
                  <img
                    src={card.product.thumbnail || card.product.images?.[0]}
                    alt={card.title}
                    width={144}
                    height={144}
                    loading="lazy"
                    decoding="async"
                    className="h-36 w-36 object-contain group-hover:scale-105 transition-transform duration-300"
                  />
                )}
              </div>
              <div
                style={{ backgroundColor: card.barColor }}
                className="text-white px-4 py-2 text-xs font-extrabold tracking-wide transition-colors"
              >
                {card.offer}
              </div>
              <div className="px-4 py-2.5 flex items-center justify-between gap-2">
                <span className="font-display font-bold text-sm text-slate-900 group-hover:text-[var(--theme-primary)] transition-colors">
                  {card.title}
                </span>
                <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-[var(--theme-primary)] transition-colors shrink-0" aria-hidden="true" />
              </div>
            </Link>
          </motion.div>
        ))}
      </section>

      {/* Auto-Advancing Horizontal Showcase Carousels */}
      <AutoDealCarousel
        title={t('bestOfSmartphones')}
        subtitle="Top-rated flagship & 5G devices with studio showcase"
        products={smartphones}
        viewAllTo="/category/smartphones"
        intervalMs={4200}
      />

      <AutoDealCarousel
        title={t('beautyFragrancesMore')}
        subtitle="Everyday skincare, luxury scents & festive gifting"
        products={beautyAndScents}
        viewAllTo="/category/beauty"
        intervalMs={5200}
      />

      {/* Buyer Assurance Strip */}
      <section
        aria-label="Storefront guarantees"
        className="grid grid-cols-2 lg:grid-cols-4 gap-3 bg-white/95 rounded-2xl border border-slate-200/90 p-4 shadow-[0_1px_4px_rgba(15,23,42,0.04)]"
      >
        {guarantees.map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.title} className="flex items-center gap-3 p-1">
              <span
                className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors"
                style={{
                  backgroundColor: activeFestival.surfaceTint,
                  color: activeFestival.primary,
                }}
              >
                <Icon className="w-5 h-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-bold text-slate-900 truncate">{item.title}</p>
                <p className="text-[11px] text-slate-500 truncate">{item.desc}</p>
              </div>
            </div>
          );
        })}
      </section>
    </div>
  );
}

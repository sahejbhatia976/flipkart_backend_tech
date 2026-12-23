import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { getDiscountedPrice } from '../lib/format';
import { FestivalMotifIcon } from './Navbar';

function BannerCard({ slide, featuredProduct, formatPrice }) {
  const imageSrc = featuredProduct?.thumbnail || featuredProduct?.images?.[0];
  const dealPrice = featuredProduct
    ? formatPrice(featuredProduct.pricing?.finalPrice ?? getDiscountedPrice(featuredProduct.price, featuredProduct.discountPercentage))
    : null;

  return (
    <div
      style={slide.customBg ? { background: slide.customBg } : undefined}
      className={`relative rounded-2xl overflow-hidden ${slide.gradientClass || ''} text-white min-h-[212px] sm:min-h-[242px] p-5 sm:px-9 sm:py-6 flex items-center justify-between gap-4 shadow-md border border-white/15`}
    >
      {/* Animated subtle decorative glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-14 -right-14 w-56 h-56 rounded-full bg-white/15 blur-2xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-16 left-1/3 w-48 h-48 rounded-full bg-black/15 blur-xl"
      />

      {/* Left Copy */}
      <div className="relative z-10 flex flex-col items-start max-w-[60%] sm:max-w-[58%]">
        <span
          style={
            slide.badgeBg
              ? { backgroundColor: slide.badgeBg, color: slide.badgeText }
              : undefined
          }
          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold tracking-wider uppercase mb-2.5 shadow-xs ${slide.accentPill || ''}`}
        >
          {slide.motif && <FestivalMotifIcon motif={slide.motif} className="w-3 h-3" />}
          <span>{slide.ribbon}</span>
        </span>

        <p className="text-[11px] sm:text-xs font-semibold text-white/80 uppercase tracking-wide">
          {slide.kicker}
        </p>

        <h2 className="font-display font-extrabold text-xl sm:text-2xl leading-tight tracking-tight mt-0.5">
          {slide.title}
        </h2>

        <p className="text-xs sm:text-sm text-white/85 mt-1.5 line-clamp-2">
          {slide.subtitle}
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Link
            to={`/category/${slide.category}`}
            className="h-9 px-4 rounded-lg bg-white text-slate-900 hover:bg-[#FFE500] text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 shadow-sm transition-colors"
          >
            <span>{slide.cta}</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>

          {dealPrice && (
            <span className="text-xs font-bold text-white/95">
              From <span className="text-[#FFE500] text-sm font-extrabold">{dealPrice}</span>
            </span>
          )}
        </div>
      </div>

      {/* Right Product Visual */}
      <motion.div
        whileHover={{ scale: 1.05, rotate: -1 }}
        transition={{ type: 'spring', stiffness: 260, damping: 18 }}
        className="relative z-10 shrink-0 w-28 h-28 sm:w-36 sm:h-36 rounded-2xl bg-white p-2.5 shadow-xl flex items-center justify-center"
      >
        {imageSrc ? (
          <img
            src={imageSrc}
            alt={featuredProduct?.title || slide.title}
            className="w-full h-full object-contain"
          />
        ) : (
          <div className="w-full h-full rounded-xl bg-slate-100 animate-pulse" />
        )}
      </motion.div>
    </div>
  );
}

const SLIDE_INTERVAL_MS = 4500;

export function HeroCarousel({ products = [] }) {
  const { activeFestival, formatPrice } = useStore();
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );

  const slides = useMemo(
    () => [
      {
        id: `festival-${activeFestival.id}`,
        category: 'smartphones',
        ribbon: activeFestival.badge,
        kicker: activeFestival.name,
        title: activeFestival.heroTitle,
        subtitle: activeFestival.heroSubtitle,
        cta: 'Shop Festive Deals',
        customBg: activeFestival.heroBg,
        badgeBg: activeFestival.accent,
        badgeText: activeFestival.accentText,
        motif: activeFestival.motif,
      },
      {
        id: 'mobiles-fest',
        category: 'smartphones',
        ribbon: '5G FLAGSHIPS',
        kicker: 'Apple · Samsung · Google',
        title: 'Next-Gen Smartphones',
        subtitle: 'Instant bank discounts, zero-cost EMI & doorstep exchange',
        cta: 'Shop Mobiles',
        gradientClass: 'bg-gradient-to-br from-[#1B4332] via-[#2D6A4F] to-[#0F172A]',
        accentPill: 'bg-[#D4AF37] text-slate-950',
      },
      {
        id: 'fragrance-edit',
        category: 'fragrances',
        ribbon: 'SIGNATURE EDIT',
        kicker: 'Curated Eau de Parfum',
        title: 'Luxury Scents & Gifting',
        subtitle: 'Iconic designer fragrances with assured genuine quality',
        cta: 'Explore Scents',
        gradientClass: 'bg-gradient-to-br from-[#1E1B4B] via-[#3730A3] to-[#6D28D9]',
        accentPill: 'bg-amber-300 text-slate-950',
      },
      {
        id: 'modern-furniture',
        category: 'furniture',
        ribbon: 'HOME REFRESH',
        kicker: 'Living & Workspace',
        title: 'Modern Home & Furniture',
        subtitle: 'Handpicked pieces crafted for comfort · Free Doorstep Delivery',
        cta: 'Shop Furniture',
        gradientClass: 'bg-gradient-to-br from-[#064E3B] via-[#047857] to-[#0D9488]',
        accentPill: 'bg-emerald-200 text-emerald-950',
      },
      {
        id: 'beauty-essentials',
        category: 'beauty',
        ribbon: 'DAILY GLOW',
        kicker: 'Skincare & Cosmetics',
        title: 'Beauty & Everyday Care',
        subtitle: 'Top-rated essentials & pantry favourites delivered fast',
        cta: 'Shop Beauty',
        gradientClass: 'bg-gradient-to-br from-[#881337] via-[#BE123C] to-[#E11D48]',
        accentPill: 'bg-rose-100 text-rose-950',
      },
    ],
    [activeFestival]
  );

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e) => setPrefersReducedMotion(e.matches);
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    if (isPaused || prefersReducedMotion) return undefined;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, SLIDE_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [isPaused, prefersReducedMotion, slides.length]);

  function getRepresentativeProduct(category) {
    const matching = products.filter((p) => p.category === category);
    if (matching.length === 0) return null;
    return matching.reduce(
      (best, cur) =>
        (cur.pricing?.totalDiscountPct ?? cur.discountPercentage ?? 0) > (best.pricing?.totalDiscountPct ?? best.discountPercentage ?? 0) ? cur : best,
      matching[0]
    );
  }

  function handlePrev() {
    setActiveIndex((prev) => (prev - 1 + slides.length) % slides.length);
  }

  function handleNext() {
    setActiveIndex((prev) => (prev + 1) % slides.length);
  }

  function handleKeyDown(e) {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      handlePrev();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      handleNext();
    }
  }

  const primarySlide = slides[activeIndex % slides.length];
  const secondarySlide = slides[(activeIndex + 1) % slides.length];

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Featured promotions"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) {
          setIsPaused(false);
        }
      }}
      onKeyDown={handleKeyDown}
      className="max-w-7xl mx-auto px-4 sm:px-6 pt-3 sm:pt-4"
    >
      <div className="relative">
        <AnimatePresence mode="wait">
          <motion.div
            key={`${primarySlide.id}-${activeIndex}`}
            initial={{ opacity: 0.4, x: 18 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0.4, x: -18 }}
            transition={{ duration: 0.35, ease: 'easeOut' }}
            className="grid grid-cols-1 lg:grid-cols-2 gap-4"
          >
            <BannerCard
              slide={primarySlide}
              featuredProduct={getRepresentativeProduct(primarySlide.category)}
              formatPrice={formatPrice}
            />
            <div className="hidden lg:block">
              <BannerCard
                slide={secondarySlide}
                featuredProduct={getRepresentativeProduct(secondarySlide.category)}
                formatPrice={formatPrice}
              />
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Outer Previous / Next Buttons (never overlap text) */}
        <button
          type="button"
          onClick={handlePrev}
          aria-label="Previous promotion"
          className="hidden sm:flex absolute -left-3.5 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-white hover:bg-slate-50 text-slate-800 shadow-lg border border-slate-200 items-center justify-center transition-transform hover:scale-105"
        >
          <ChevronLeft className="w-5 h-5" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={handleNext}
          aria-label="Next promotion"
          className="hidden sm:flex absolute -right-3.5 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-white hover:bg-slate-50 text-slate-800 shadow-lg border border-slate-200 items-center justify-center transition-transform hover:scale-105"
        >
          <ChevronRight className="w-5 h-5" aria-hidden="true" />
        </button>
      </div>

      {/* Auto-progress Pagination Pills + Pause/Play */}
      <div className="flex items-center justify-center gap-3 mt-3">
        <div className="flex items-center gap-1.5" role="tablist" aria-label="Choose a promotion slide">
          {slides.map((slide, idx) => {
            const selected = idx === activeIndex % slides.length;
            return (
              <button
                key={slide.id}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-label={`Show ${slide.title}`}
                onClick={() => setActiveIndex(idx)}
                className={`relative h-2 rounded-full overflow-hidden transition-all duration-300 ${
                  selected ? 'w-9 bg-slate-300' : 'w-2 bg-slate-300 hover:bg-slate-400'
                }`}
              >
                {selected && (
                  <motion.span
                    key={`progress-${activeIndex}-${isPaused}`}
                    initial={{ scaleX: isPaused ? 1 : 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{
                      duration: isPaused || prefersReducedMotion ? 0 : SLIDE_INTERVAL_MS / 1000,
                      ease: 'linear',
                    }}
                    style={{ backgroundColor: activeFestival.primary, transformOrigin: 'left' }}
                    className="absolute inset-0 rounded-full block"
                  />
                )}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setIsPaused((prev) => !prev)}
          aria-label={isPaused ? 'Resume promotion carousel' : 'Pause promotion carousel'}
          title={isPaused ? 'Resume auto-rotation' : 'Pause auto-rotation'}
          className="w-6 h-6 rounded-full bg-white border border-slate-200 text-slate-600 hover:text-slate-900 hover:border-slate-300 inline-flex items-center justify-center transition-colors"
        >
          {isPaused ? (
            <Play className="w-3 h-3 fill-current" aria-hidden="true" />
          ) : (
            <Pause className="w-3 h-3" aria-hidden="true" />
          )}
        </button>
      </div>
    </section>
  );
}

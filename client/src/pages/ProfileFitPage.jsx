import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  CheckCircle2,
  RotateCcw,
  Ruler,
  Save,
  Smartphone,
  Sparkles,
  Armchair,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import {
  DEFAULT_FIT_METRICS,
  cmToFtIn,
  computePersonalSizes,
  computeProductFit,
  kgToLbs,
} from '../lib/fitMatcher';
import { formatCategoryLabel } from '../lib/format';

function toneClasses(tone) {
  if (tone === 'emerald') return 'bg-emerald-100 text-[#059669] border-emerald-200';
  if (tone === 'amber') return 'bg-amber-100 text-amber-800 border-amber-200';
  if (tone === 'rose') return 'bg-red-100 text-red-700 border-red-200';
  return 'bg-slate-100 text-slate-700 border-slate-200';
}

function SilhouettePreview({ metrics, sizes, primaryColor, accentColor }) {
  // Subtle dynamic SVG scaling mapped smoothly from user's height & shoulder/waist width
  const heightScale = 0.8 + ((metrics.heightCm - 140) / 70) * 0.35;
  const shoulderHalf = Math.min(46, Math.max(24, (metrics.shoulderWidthCm / 44) * 32));
  const waistHalf = Math.min(38, Math.max(18, (metrics.waistCm / 82) * 23));

  return (
    <div className="flex flex-col items-center justify-center rounded-2xl bg-slate-900 text-white p-5 relative overflow-hidden">
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-20"
        style={{
          backgroundImage: `radial-gradient(circle at 50% 25%, ${accentColor}, transparent 60%)`,
        }}
      />

      <svg
        viewBox="0 0 140 190"
        className="w-36 h-48 relative z-10"
        aria-label="Dynamic body proportion silhouette"
      >
        {/* Height ruler */}
        <line x1="16" y1="18" x2="16" y2="176" stroke="rgba(255,255,255,0.2)" strokeWidth="1" strokeDasharray="3 3" />
        <text x="6" y="102" fill="rgba(255,255,255,0.55)" fontSize="7" transform="rotate(-90 10 102)" textAnchor="middle">
          {metrics.unitSystem === 'imperial' ? cmToFtIn(metrics.heightCm) : `${metrics.heightCm} cm`}
        </text>

        <g transform={`translate(76, 176) scale(1, ${heightScale.toFixed(2)}) translate(-76, -176)`}>
          {/* Head */}
          <circle cx="76" cy="36" r="14" fill="rgba(255,255,255,0.16)" stroke={accentColor} strokeWidth="2" />
          {/* Shoulders & Torso */}
          <path
            d={`M ${76 - shoulderHalf} 64 Q 76 54 ${76 + shoulderHalf} 64 L ${76 + waistHalf} 118 L ${76 - waistHalf} 118 Z`}
            fill={primaryColor}
            fillOpacity="0.65"
            stroke="#FFFFFF"
            strokeWidth="1.5"
          />
          {/* Legs */}
          <path
            d={`M ${76 - waistHalf + 2} 118 L ${76 - 13} 174 L ${76 - 4} 174 L 76 130 L ${76 + 4} 174 L ${76 + 13} 174 L ${76 + waistHalf - 2} 118 Z`}
            fill="rgba(255,255,255,0.14)"
            stroke="rgba(255,255,255,0.45)"
            strokeWidth="1.2"
          />
          {/* Shoulder width callout */}
          <line
            x1={76 - shoulderHalf}
            y1="62"
            x2={76 + shoulderHalf}
            y2="62"
            stroke={accentColor}
            strokeWidth="2"
            strokeDasharray="2 2"
          />
        </g>
      </svg>

      <div className="relative z-10 text-center mt-2">
        <span
          style={{ backgroundColor: accentColor, color: '#0F172A' }}
          className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider"
        >
          {sizes.buildType} Build
        </span>
        <p className="text-[11px] text-slate-300 mt-1.5">
          Shoulder: {metrics.shoulderWidthCm} cm · Waist: {metrics.waistCm} cm
        </p>
      </div>
    </div>
  );
}

export function ProfileFitPage() {
  const {
    products,
    fitProfile,
    saveFitProfile,
    clearFitProfile,
    activeFestival,
    formatPrice,
    showToast,
    user,
  } = useStore();

  const [metrics, setMetrics] = useState(() => ({
    ...DEFAULT_FIT_METRICS,
    ...(fitProfile || {}),
  }));
  const [domainFilter, setDomainFilter] = useState('all');
  const [saving, setSaving] = useState(false);

  const sizes = useMemo(() => computePersonalSizes(metrics), [metrics]);

  const matchedProducts = useMemo(() => {
    return products
      .filter((p) => {
        if (domainFilter === 'smartphones') return p.category === 'smartphones';
        if (domainFilter === 'furniture') return p.category === 'furniture';
        if (domainFilter === 'lifestyle') return p.category === 'fragrances' || p.category === 'beauty';
        return true;
      })
      .map((p) => ({
        product: p,
        fit: computeProductFit(p, metrics),
      }))
      .sort((a, b) => (b.fit?.score ?? 0) - (a.fit?.score ?? 0));
  }, [products, metrics, domainFilter]);

  function updateMetric(key, val) {
    setMetrics((prev) => ({ ...prev, [key]: val }));
  }

  async function handleSave() {
    setSaving(true);
    try {
      await saveFitProfile(metrics);
      showToast(
        user
          ? 'Fit profile saved to your account! Live badges enabled site-wide.'
          : 'Fit profile saved locally! Live badges enabled site-wide.'
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleReset() {
    setMetrics({ ...DEFAULT_FIT_METRICS });
    await clearFitProfile();
    showToast('Fit profile reset to defaults', 'info');
  }

  const isImp = metrics.unitSystem === 'imperial';

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-7xl mx-auto px-4 sm:px-6 py-5 space-y-6"
    >
      {/* Hero Banner */}
      <section
        style={{ background: activeFestival.bentoBg }}
        className="rounded-2xl p-6 sm:p-8 text-white shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4"
      >
        <div>
          <span
            className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider mb-3"
            style={{ backgroundColor: activeFestival.accent, color: activeFestival.accentText }}
          >
            <Ruler className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Unique Feature · Personal Ergonomics &amp; Size Engine</span>
          </span>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl">
            Profile Fit Matcher
          </h1>
          <p className="text-xs sm:text-sm text-white/85 mt-1.5 max-w-2xl">
            Enter your height, weight, shoulder width, waist, hand span &amp; space width to compute
            exact apparel sizes, one-hand smartphone grip comfort, and furniture room clearance across the catalog.
          </p>
        </div>

        {/* Unit System Switch */}
        <div className="inline-flex rounded-xl bg-black/25 p-1 border border-white/15 self-start shrink-0">
          {['metric', 'imperial'].map((sys) => (
            <button
              key={sys}
              type="button"
              onClick={() => updateMetric('unitSystem', sys)}
              className={`h-8 px-3 rounded-lg text-xs font-bold capitalize transition-colors ${
                metrics.unitSystem === sys
                  ? 'bg-white text-slate-900'
                  : 'text-white/80 hover:text-white'
              }`}
            >
              {sys === 'metric' ? 'cm / kg' : 'ft / lbs'}
            </button>
          ))}
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: User Metrics Controls */}
        <section className="lg:col-span-5 bg-white/95 rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-5 shadow-xs">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-lg text-slate-900">
              Your Body &amp; Space Metrics
            </h2>
            {fitProfile && (
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#059669]">
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                Active Site-Wide
              </span>
            )}
          </div>

          <div className="space-y-4 text-xs">
            {/* Height */}
            <div>
              <div className="flex justify-between font-bold text-slate-700 mb-1">
                <label htmlFor="fit-height">Height</label>
                <span style={{ color: activeFestival.primary }}>
                  {isImp ? cmToFtIn(metrics.heightCm) : `${metrics.heightCm} cm`}
                </span>
              </div>
              <input
                id="fit-height"
                type="range"
                min={140}
                max={210}
                value={metrics.heightCm}
                onChange={(e) => updateMetric('heightCm', Number(e.target.value))}
                style={{ accentColor: activeFestival.primary }}
                className="w-full cursor-pointer"
              />
            </div>

            {/* Weight */}
            <div>
              <div className="flex justify-between font-bold text-slate-700 mb-1">
                <label htmlFor="fit-weight">Weight</label>
                <span style={{ color: activeFestival.primary }}>
                  {isImp ? `${kgToLbs(metrics.weightKg)} lbs` : `${metrics.weightKg} kg`}
                </span>
              </div>
              <input
                id="fit-weight"
                type="range"
                min={38}
                max={140}
                value={metrics.weightKg}
                onChange={(e) => updateMetric('weightKg', Number(e.target.value))}
                style={{ accentColor: activeFestival.primary }}
                className="w-full cursor-pointer"
              />
            </div>

            {/* Shoulder / Chest Width */}
            <div>
              <div className="flex justify-between font-bold text-slate-700 mb-1">
                <label htmlFor="fit-shoulder">Shoulder / Chest Width</label>
                <span style={{ color: activeFestival.primary }}>{metrics.shoulderWidthCm} cm</span>
              </div>
              <input
                id="fit-shoulder"
                type="range"
                min={34}
                max={58}
                step={0.5}
                value={metrics.shoulderWidthCm}
                onChange={(e) => updateMetric('shoulderWidthCm', Number(e.target.value))}
                style={{ accentColor: activeFestival.primary }}
                className="w-full cursor-pointer"
              />
            </div>

            {/* Waist */}
            <div>
              <div className="flex justify-between font-bold text-slate-700 mb-1">
                <label htmlFor="fit-waist">Waist Circumference</label>
                <span style={{ color: activeFestival.primary }}>
                  {metrics.waistCm} cm ({Math.round(metrics.waistCm / 2.54)}&quot;)
                </span>
              </div>
              <input
                id="fit-waist"
                type="range"
                min={60}
                max={126}
                value={metrics.waistCm}
                onChange={(e) => updateMetric('waistCm', Number(e.target.value))}
                style={{ accentColor: activeFestival.primary }}
                className="w-full cursor-pointer"
              />
            </div>

            {/* Hand Width (for Smartphone Ergonomics) */}
            <div>
              <div className="flex justify-between font-bold text-slate-700 mb-1">
                <label htmlFor="fit-hand" className="inline-flex items-center gap-1">
                  <Smartphone className="w-3.5 h-3.5" style={{ color: activeFestival.primary }} />
                  Hand / Palm Width (for phones)
                </label>
                <span style={{ color: activeFestival.primary }}>{metrics.handWidthCm} cm</span>
              </div>
              <input
                id="fit-hand"
                type="range"
                min={7.0}
                max={11.0}
                step={0.1}
                value={metrics.handWidthCm}
                onChange={(e) => updateMetric('handWidthCm', Number(e.target.value))}
                style={{ accentColor: activeFestival.primary }}
                className="w-full cursor-pointer"
              />
            </div>

            {/* Available Room Width (for Furniture Clearance) */}
            <div>
              <div className="flex justify-between font-bold text-slate-700 mb-1">
                <label htmlFor="fit-room" className="inline-flex items-center gap-1">
                  <Armchair className="w-3.5 h-3.5" style={{ color: activeFestival.primary }} />
                  Room / Wall Space Width
                </label>
                <span style={{ color: activeFestival.primary }}>{metrics.roomWidthCm} cm</span>
              </div>
              <input
                id="fit-room"
                type="range"
                min={100}
                max={420}
                step={10}
                value={metrics.roomWidthCm}
                onChange={(e) => updateMetric('roomWidthCm', Number(e.target.value))}
                style={{ accentColor: activeFestival.primary }}
                className="w-full cursor-pointer"
              />
            </div>

            {/* Fit Preference Pills */}
            <div>
              <span className="block font-bold text-slate-700 mb-1.5">Fit Preference</span>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'slim', label: 'Slim / Snug' },
                  { id: 'regular', label: 'Balanced' },
                  { id: 'relaxed', label: 'Relaxed' },
                ].map((opt) => {
                  const active = metrics.fitPreference === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updateMetric('fitPreference', opt.id)}
                      style={
                        active
                          ? { backgroundColor: activeFestival.primary, color: '#fff' }
                          : undefined
                      }
                      className={`h-9 rounded-xl text-xs font-bold border transition-colors ${
                        active
                          ? 'border-transparent'
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="flex gap-2.5 pt-2 border-t border-slate-100">
            <button
              type="button"
              disabled={saving}
              onClick={handleSave}
              style={{ backgroundColor: activeFestival.ctaBg }}
              className="flex-1 h-11 rounded-xl text-white text-sm font-bold inline-flex items-center justify-center gap-2 hover:brightness-110 disabled:opacity-60 transition-all"
            >
              <Save className="w-4 h-4" aria-hidden="true" />
              <span>{saving ? 'Saving...' : 'Save Fit Profile'}</span>
            </button>
            <button
              type="button"
              onClick={handleReset}
              aria-label="Reset fit metrics"
              className="h-11 px-3.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 inline-flex items-center justify-center"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </section>

        {/* Right: Silhouette + Computed Sizes + Live Matched Products */}
        <div className="lg:col-span-7 space-y-5">
          {/* Computed Personal Profile Card */}
          <div className="bg-white/95 rounded-2xl border border-slate-200 p-5 grid grid-cols-1 sm:grid-cols-12 gap-5 items-center shadow-xs">
            <div className="sm:col-span-5">
              <SilhouettePreview
                metrics={metrics}
                sizes={sizes}
                primaryColor={activeFestival.primary}
                accentColor={activeFestival.accent}
              />
            </div>

            <div className="sm:col-span-7 space-y-4">
              <div>
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5" style={{ color: activeFestival.primary }} />
                  Your Computed Personal Fit ID
                </p>
                <h2 className="font-display font-extrabold text-xl text-slate-900 mt-0.5">
                  Top Size {sizes.topSize} · Waist {sizes.waistSize}
                </h2>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3">
                  <span className="text-slate-500 block">Chest Range</span>
                  <strong className="text-sm font-display text-slate-900">{sizes.chestRangeCm}</strong>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3">
                  <span className="text-slate-500 block">BMI Index</span>
                  <strong className="text-sm font-display text-slate-900">{sizes.bmi}</strong>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3">
                  <span className="text-slate-500 block">Ideal Phone Width</span>
                  <strong className="text-sm font-display text-slate-900">{sizes.idealPhoneWidthMm} mm</strong>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3">
                  <span className="text-slate-500 block">Footwear Estimate</span>
                  <strong className="text-sm font-display text-slate-900">{sizes.shoeSizeUk}</strong>
                </div>
              </div>
            </div>
          </div>

          {/* Ranked Live Catalog Matches */}
          <section className="bg-white/95 rounded-2xl border border-slate-200 p-5 space-y-4 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display font-bold text-lg text-slate-900">
                  Best Matches for Your Profile
                </h2>
                <p className="text-xs text-slate-500">
                  Ranked live by grip ergonomics, space clearance &amp; preference fit
                </p>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: 'all', label: 'All' },
                  { id: 'smartphones', label: 'Phones' },
                  { id: 'furniture', label: 'Furniture' },
                  { id: 'lifestyle', label: 'Scents & Beauty' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setDomainFilter(tab.id)}
                    style={
                      domainFilter === tab.id
                        ? { backgroundColor: activeFestival.primary, color: '#fff' }
                        : undefined
                    }
                    className={`h-8 px-3 rounded-full text-xs font-bold border transition-colors ${
                      domainFilter === tab.id
                        ? 'border-transparent'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3 max-h-[540px] overflow-y-auto pr-1">
              {matchedProducts.slice(0, 10).map(({ product, fit }) => (
                <Link
                  key={product._id}
                  to={`/product/${product._id}`}
                  className="group flex flex-col sm:flex-row sm:items-center gap-3.5 p-3.5 rounded-xl border border-slate-200 hover:border-[var(--theme-border-tint)] hover:shadow-md bg-white transition-all"
                >
                  <img
                    src={product.thumbnail}
                    alt={product.title}
                    loading="lazy"
                    decoding="async"
                    className="w-16 h-16 rounded-xl bg-slate-50 object-contain p-1.5 shrink-0"
                  />

                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        {formatCategoryLabel(product.category)} · {fit.domain}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${toneClasses(fit.tone)}`}
                      >
                        {fit.badge}
                      </span>
                    </div>
                    <h3 className="font-display font-bold text-sm text-slate-900 group-hover:text-[var(--theme-primary)] truncate">
                      {product.title}
                    </h3>
                    <p className="text-[11px] text-slate-600 line-clamp-1">{fit.reason}</p>
                    <p className="text-[10px] font-semibold text-slate-400">{fit.specSummary}</p>
                  </div>

                  <div className="sm:text-right shrink-0 flex sm:flex-col items-center sm:items-end justify-between gap-1">
                    <span
                      style={{ color: fit.score >= 88 ? '#059669' : activeFestival.primary }}
                      className="font-display font-extrabold text-xl"
                    >
                      {fit.score}%
                    </span>
                    <span className="text-[10px] font-bold text-slate-500">
                      {formatPrice(product.pricing?.finalPrice ?? product.price)}
                    </span>
                    <ArrowRight className="hidden sm:block w-3.5 h-3.5 text-slate-400 group-hover:text-[var(--theme-primary)]" />
                  </div>
                </Link>
              ))}
            </div>
          </section>
        </div>
      </div>
    </motion.div>
  );
}

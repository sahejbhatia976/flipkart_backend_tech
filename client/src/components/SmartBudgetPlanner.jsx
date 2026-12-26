import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Check,
  Gift,
  ShoppingCart,
  Sparkles,
  TrendingDown,
  Wand2,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatCategoryLabel, getDiscountedPrice } from '../lib/format';

const GOALS = [
  { id: 'balanced', label: 'Festive Mix', categories: null },
  { id: 'tech', label: 'Smartphone Upgrade', categories: ['smartphones'] },
  { id: 'gifting', label: 'Beauty & Scents Gift', categories: ['beauty', 'fragrances'] },
  { id: 'home', label: 'Home & Pantry', categories: ['furniture', 'groceries'] },
];

const BUDGET_PRESETS = [150, 450, 950, 1500];

function buildSmartBundle(products, budget, goalId, priority) {
  const goal = GOALS.find((g) => g.id === goalId) || GOALS[0];
  const pool = products
    .filter((p) => (p.stock ?? 0) > 0)
    .filter((p) => !goal.categories || goal.categories.includes(p.category))
    .map((p) => {
      const discounted = p.pricing?.finalPrice ?? getDiscountedPrice(p.price, p.discountPercentage);
      const totalPct = p.pricing?.totalDiscountPct ?? Math.round(p.discountPercentage || 0);
      const saved = Math.max(0, p.price - discounted);
      const score =
        priority === 'rating'
          ? (p.rating ?? 4) * 20 + totalPct
          : totalPct * 3 + (p.rating ?? 4) * 8;
      return { ...p, discounted, saved, score, totalPct };
    })
    .filter((p) => p.discounted <= budget);

  if (pool.length === 0) {
    return { items: [], totalCost: 0, totalMrp: 0, totalSaved: 0 };
  }

  // Sort by score descending, and for Festive Mix encourage category diversity
  const sorted = [...pool].sort((a, b) => b.score - a.score);
  const picked = [];
  const usedCats = new Set();
  let remaining = budget;

  // Pass 1: pick highest-scoring item per distinct category when possible
  for (const item of sorted) {
    if (picked.length >= 4) break;
    if (item.discounted <= remaining && (!goal.categories || goal.categories.length > 1 ? !usedCats.has(item.category) : true)) {
      picked.push(item);
      usedCats.add(item.category);
      remaining -= item.discounted;
    }
  }

  // Pass 2: top up bundle up to 4 items while staying strictly within budget
  for (const item of sorted) {
    if (picked.length >= 4) break;
    if (picked.some((x) => x._id === item._id)) continue;
    if (item.discounted <= remaining) {
      picked.push(item);
      remaining -= item.discounted;
    }
  }

  const totalCost = picked.reduce((sum, i) => sum + i.discounted, 0);
  const totalMrp = picked.reduce((sum, i) => sum + i.price, 0);
  const totalSaved = Math.max(0, totalMrp - totalCost);

  return { items: picked, totalCost, totalMrp, totalSaved };
}

export function SmartBudgetPlanner({ products, onSelectProduct }) {
  const { activeFestival, addToCart, showToast, formatPrice, t } = useStore();
  const [budget, setBudget] = useState(950);
  const [goalId, setGoalId] = useState('balanced');
  const [priority, setPriority] = useState('savings');
  const [addingAll, setAddingAll] = useState(false);

  const bundle = useMemo(
    () => buildSmartBundle(products, budget, goalId, priority),
    [products, budget, goalId, priority]
  );

  const savingsPct =
    bundle.totalMrp > 0 ? Math.round((bundle.totalSaved / bundle.totalMrp) * 100) : 0;

  async function handleAddBundle() {
    if (!bundle.items.length || addingAll) return;
    setAddingAll(true);
    try {
      for (const item of bundle.items) {
        await addToCart(item, 1);
      }
      showToast(`Added ${bundle.items.length}-item smart bundle to cart`);
    } finally {
      setAddingAll(false);
    }
  }

  if (!products.length) return null;

  return (
    <motion.section
      aria-label="Smart Budget Bundle Builder"
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.4 }}
      className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* Left Interactive Controls */}
        <div
          className="lg:col-span-5 p-5 sm:p-6 text-white flex flex-col justify-between relative overflow-hidden"
          style={{ background: activeFestival.bentoBg }}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-20 -right-20 w-56 h-56 rounded-full bg-white/10 blur-2xl"
          />

          <div className="relative z-10">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/15 backdrop-blur-xs text-[11px] font-extrabold tracking-wider uppercase mb-3">
              <Wand2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t('smartAssistBadge')}</span>
            </div>

            <h2 className="font-display font-extrabold text-xl sm:text-2xl leading-tight">
              {t('bundleHeading')}
            </h2>
            <p className="text-xs sm:text-sm text-white/85 mt-1.5">
              {t('bundleSub')}
            </p>

            {/* Budget Slider */}
            <div className="mt-5 bg-black/20 rounded-xl p-4 border border-white/10">
              <div className="flex items-center justify-between text-xs font-bold mb-2">
                <span className="text-white/85">{t('targetBudget')}</span>
                <span className="text-lg font-display font-extrabold text-[#FFE500]">
                  {formatPrice(budget)}
                </span>
              </div>

              <input
                type="range"
                min={50}
                max={2000}
                step={25}
                value={budget}
                onChange={(e) => setBudget(Number(e.target.value))}
                aria-label="Target shopping budget"
                className="w-full accent-[#FFE500] cursor-pointer"
              />

              <div className="flex flex-wrap gap-1.5 mt-2.5">
                {BUDGET_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setBudget(preset)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors ${
                      budget === preset
                        ? 'bg-white text-slate-900'
                        : 'bg-white/15 text-white hover:bg-white/25'
                    }`}
                  >
                    {formatPrice(preset)}
                  </button>
                ))}
              </div>
            </div>

            {/* Goal Pills */}
            <div className="mt-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-white/75 mb-2">
                {t('shoppingGoal')}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {GOALS.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setGoalId(g.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                      goalId === g.id
                        ? 'bg-[#FFE500] text-slate-900 shadow-xs'
                        : 'bg-white/10 text-white hover:bg-white/20'
                    }`}
                  >
                    {g.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Priority Switch */}
            <div className="mt-4 flex items-center gap-2 text-xs">
              <span className="text-white/80 font-semibold">{t('optimizeFor')}</span>
              <button
                type="button"
                onClick={() => setPriority('savings')}
                className={`px-2.5 py-1 rounded-md font-bold inline-flex items-center gap-1 transition-colors ${
                  priority === 'savings'
                    ? 'bg-white text-slate-900'
                    : 'bg-white/10 text-white hover:bg-white/20'
                }`}
              >
                <TrendingDown className="w-3.5 h-3.5" aria-hidden="true" />
                {t('maxSavings')}
              </button>
              <button
                type="button"
                onClick={() => setPriority('rating')}
                className={`px-2.5 py-1 rounded-md font-bold inline-flex items-center gap-1 transition-colors ${
                  priority === 'rating'
                    ? 'bg-white text-slate-900'
                    : 'bg-white/10 text-white hover:bg-white/20'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                {t('topRated')}
              </button>
            </div>
          </div>
        </div>

        {/* Right Computed Curated Bundle */}
        <div className="lg:col-span-7 p-5 sm:p-6 flex flex-col justify-between bg-slate-50/70">
          {bundle.items.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-10">
              <Gift className="w-10 h-10 text-slate-400 mb-2" aria-hidden="true" />
              <p className="font-display font-bold text-slate-800">
                No {GOALS.find((g) => g.id === goalId)?.label} items under {formatPrice(budget)}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Slide the budget higher or switch to &quot;Festive Mix&quot; for instant matches.
              </p>
            </div>
          ) : (
            <>
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
                  <div>
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                      Recommended {bundle.items.length}-Item Combo
                    </span>
                    <h3 className="font-display font-bold text-base sm:text-lg text-slate-900">
                      Fits within {formatPrice(budget)} with {formatPrice(budget - bundle.totalCost)} left over
                    </h3>
                  </div>

                  {bundle.totalSaved > 0 && (
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-100 text-[#059669] text-xs font-extrabold">
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      {t('save')} {formatPrice(bundle.totalSaved)} ({savingsPct}% {t('off')})
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {bundle.items.map((item) => (
                    <button
                      key={item._id}
                      type="button"
                      onClick={() => onSelectProduct(item)}
                      className="group bg-white rounded-xl border border-slate-200 hover:border-blue-300 hover:shadow-sm p-3 flex items-center gap-3 text-left transition-all"
                    >
                      <div className="w-16 h-16 rounded-lg bg-slate-50 p-1.5 shrink-0 flex items-center justify-center overflow-hidden">
                        <img
                          src={item.thumbnail || item.images?.[0]}
                          alt={item.title}
                          loading="lazy"
                          decoding="async"
                          className="w-full h-full object-contain group-hover:scale-105 transition-transform"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block truncate">
                          {formatCategoryLabel(item.category)}
                        </span>
                        <p className="font-semibold text-xs sm:text-sm text-slate-900 truncate group-hover:text-[var(--theme-primary)]">
                          {item.title}
                        </p>
                        <div className="flex items-baseline gap-1.5 mt-1">
                          <span className="font-display font-bold text-sm text-slate-900">
                            {formatPrice(item.discounted)}
                          </span>
                          <span className="text-[11px] text-slate-400 line-through">
                            {formatPrice(item.price)}
                          </span>
                          <span className="text-[11px] font-bold text-[#059669]">
                            {item.totalPct ?? Math.round(item.discountPercentage || 0)}% {t('off')}
                          </span>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <span className="text-xs text-slate-500 font-semibold block">
                    Bundle Total ({bundle.items.length} items)
                  </span>
                  <div className="flex items-baseline gap-2">
                    <span className="font-display font-extrabold text-2xl text-slate-900">
                      {formatPrice(bundle.totalCost)}
                    </span>
                    <span className="text-xs text-slate-400 line-through">
                      {formatPrice(bundle.totalMrp)}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleAddBundle}
                  disabled={addingAll}
                  style={{ backgroundColor: activeFestival.ctaBg }}
                  className="h-11 px-5 rounded-xl hover:brightness-95 disabled:opacity-60 text-white text-sm font-bold inline-flex items-center justify-center gap-2 shadow-sm transition-all"
                >
                  <ShoppingCart className="w-4 h-4" aria-hidden="true" />
                  <span>{addingAll ? t('addingBundle') : t('addBundle')}</span>
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </motion.section>
  );
}

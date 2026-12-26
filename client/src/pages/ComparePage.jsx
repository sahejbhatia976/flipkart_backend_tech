import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Award,
  Check,
  CheckCircle2,
  Copy,
  Plus,
  Ruler,
  Scale,
  Search,
  ShoppingCart,
  Star,
  Trash2,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { api } from '../lib/api';
import { enrichForComparison, findComparisonWinners } from '../lib/compareSpecs';
import { formatCategoryLabel } from '../lib/format';

export function ComparePage({ compareItems, setCompareItems }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    products,
    fitProfile,
    activeFestival,
    formatPrice,
    addToCart,
    showToast,
    token,
    activeGroupCode,
  } = useStore();

  const [diffOnly, setDiffOnly] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerQuery, setPickerQuery] = useState('');
  const [copied, setCopied] = useState(false);
  const hydratedRef = useRef(false);

  // Hydrate comparison items from ?ids= URL parameter once products finish loading
  useEffect(() => {
    if (hydratedRef.current || !products.length) return;
    const idsParam = searchParams.get('ids');
    if (idsParam) {
      const requestedIds = idsParam.split(',').map((s) => s.trim()).filter(Boolean).slice(0, 4);
      const byId = new Map(products.map((p) => [p._id, p]));
      const resolved = requestedIds.map((id) => byId.get(id)).filter(Boolean);
      if (resolved.length > 0) {
        setCompareItems(resolved);
      }
    }
    hydratedRef.current = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [products]);

  // Keep URL query synced with active compare selection ONLY after initial URL hydration
  useEffect(() => {
    if (!hydratedRef.current) return;
    const ids = compareItems.map((i) => i._id).join(',');
    const current = searchParams.get('ids') || '';
    if (ids !== current) {
      if (ids) setSearchParams({ ids }, { replace: true });
      else if (current) setSearchParams({}, { replace: true });
    }
  }, [compareItems, searchParams, setSearchParams]);

  const enriched = useMemo(
    () => enrichForComparison(compareItems, fitProfile),
    [compareItems, fitProfile]
  );

  const winners = useMemo(() => findComparisonWinners(enriched), [enriched]);
  const overallWinner = enriched.find((e) => e._id === winners.bestValueId) || null;

  const isSmartphones = enriched.some((e) => e.category === 'smartphones');
  const isFurniture = enriched.some((e) => e.category === 'furniture');

  const pickerCandidates = useMemo(() => {
    const chosenIds = new Set(compareItems.map((i) => i._id));
    const q = pickerQuery.trim().toLowerCase();
    const preferredCat = compareItems[0]?.category || '';
    return products
      .filter((p) => !chosenIds.has(p._id))
      .filter(
        (p) =>
          !q ||
          p.title?.toLowerCase().includes(q) ||
          p.brand?.toLowerCase().includes(q) ||
          p.category?.toLowerCase().includes(q)
      )
      .sort((a, b) => {
        if (preferredCat) {
          const aMatch = a.category === preferredCat ? 1 : 0;
          const bMatch = b.category === preferredCat ? 1 : 0;
          if (aMatch !== bMatch) return bMatch - aMatch;
        }
        return (b.rating ?? 0) - (a.rating ?? 0);
      })
      .slice(0, 12);
  }, [products, compareItems, pickerQuery]);

  function addProduct(product) {
    if (compareItems.length >= 4) {
      showToast('You can compare up to 4 products side by side', 'info');
      return;
    }
    if (compareItems.some((i) => i._id === product._id)) return;
    setCompareItems((prev) => [...prev, product]);
    setPickerOpen(false);
    setPickerQuery('');
  }

  function removeProduct(id) {
    setCompareItems((prev) => prev.filter((i) => i._id !== id));
  }

  function handleShareLink() {
    const ids = compareItems.map((i) => i._id).join(',');
    const url = `${window.location.origin}/compare${ids ? `?ids=${ids}` : ''}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopied(true);
    showToast('Shareable comparison link copied!');
    window.setTimeout(() => setCopied(false), 2000);
  }

  // Build comparison table rows
  const specRows = useMemo(() => {
    const rows = [
      {
        key: 'finalPrice',
        label: 'Live Sale Price',
        render: (item) => (
          <span className="font-display font-extrabold text-base text-slate-900">
            {formatPrice(item.finalPrice)}
          </span>
        ),
        raw: (item) => String(item.finalPrice),
        bestId: winners.lowestPriceId,
      },
      {
        key: 'originalPrice',
        label: 'Original MRP',
        render: (item) => <span className="text-slate-400 line-through">{formatPrice(item.originalPrice)}</span>,
        raw: (item) => String(item.originalPrice),
      },
      {
        key: 'discount',
        label: 'Total Discount & Savings',
        render: (item) => (
          <div className="space-y-1">
            <span className="font-extrabold text-[#059669] inline-flex items-center gap-1">
              {item.isFlashDeal && <Zap className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />}
              {item.totalDiscountPct}% OFF ({formatPrice(item.savingsAmount)})
            </span>
            <p className="text-[10px] text-slate-500">
              Base {item.baseDiscountPct}%
              {item.festivalBoostPct > 0 ? ` + ${activeFestival.shortName} ${item.festivalBoostPct}%` : ''}
              {item.flashBoostPct > 0 ? ` + Flash ${item.flashBoostPct}%` : ''}
            </p>
          </div>
        ),
        raw: (item) => `${item.totalDiscountPct}-${item.savingsAmount}`,
        bestId:
          enriched.length > 0
            ? enriched.reduce((a, b) => (b.totalDiscountPct > a.totalDiscountPct ? b : a))._id
            : null,
      },
      {
        key: 'rating',
        label: 'Customer Rating',
        render: (item) => (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#059669] text-white text-xs font-bold">
            {item.rating.toFixed(1)}
            <Star className="w-3 h-3 fill-current" aria-hidden="true" />
          </span>
        ),
        raw: (item) => item.rating.toFixed(1),
        bestId: winners.topRatedId,
      },
      {
        key: 'fit',
        label: 'Profile Fit Score',
        render: (item) =>
          item.fit ? (
            <div>
              <span
                className={`font-display font-extrabold text-sm ${
                  item.fit.score >= 88 ? 'text-[#059669]' : 'text-amber-700'
                }`}
              >
                {item.fit.score}% · {item.fit.badge}
              </span>
              <p className="text-[10px] text-slate-500 mt-0.5">{item.fit.specSummary}</p>
            </div>
          ) : (
            <Link to="/fit-matcher" style={{ color: activeFestival.primary }} className="text-xs font-bold hover:underline">
              Set Fit Profile →
            </Link>
          ),
        raw: (item) => (item.fit ? String(item.fit.score) : 'none'),
        bestId: winners.bestFitId,
      },
      {
        key: 'brand',
        label: 'Brand',
        render: (item) => <span className="font-bold text-slate-800">{item.brand}</span>,
        raw: (item) => item.brand,
      },
      {
        key: 'category',
        label: 'Category',
        render: (item) => <span>{formatCategoryLabel(item.category)}</span>,
        raw: (item) => item.category,
      },
      {
        key: 'stock',
        label: 'Stock Readiness',
        render: (item) => (
          <span className="inline-flex items-center gap-1 font-semibold text-slate-700">
            <CheckCircle2 className={`w-3.5 h-3.5 ${item.stock > 0 ? 'text-[#059669]' : 'text-red-500'}`} />
            {item.stock > 0 ? `${item.stock} ready to ship` : 'Out of stock'}
          </span>
        ),
        raw: (item) => (item.stock > 0 ? `in-${item.stock}` : 'out'),
      },
    ];

    if (isSmartphones) {
      rows.push(
        {
          key: 'widthMm',
          label: 'Chassis Width',
          render: (item) => item.richSpec.widthMm || '—',
          raw: (item) => item.richSpec.widthMm || '—',
        },
        {
          key: 'display',
          label: 'Display',
          render: (item) => item.richSpec.display || '—',
          raw: (item) => item.richSpec.display || '—',
        },
        {
          key: 'camera',
          label: 'Camera Setup',
          render: (item) => item.richSpec.camera || '—',
          raw: (item) => item.richSpec.camera || '—',
        },
        {
          key: 'battery',
          label: 'Battery & Charging',
          render: (item) => item.richSpec.battery || '—',
          raw: (item) => item.richSpec.battery || '—',
        },
        {
          key: 'connectivity',
          label: 'Connectivity',
          render: (item) => item.richSpec.connectivity || '—',
          raw: (item) => item.richSpec.connectivity || '—',
        }
      );
    }

    if (isFurniture) {
      rows.push(
        {
          key: 'footprint',
          label: 'Footprint Dimensions',
          render: (item) => item.richSpec.footprint || '—',
          raw: (item) => item.richSpec.footprint || '—',
        },
        {
          key: 'capacity',
          label: 'Load Capacity',
          render: (item) => item.richSpec.capacity || '—',
          raw: (item) => item.richSpec.capacity || '—',
        },
        {
          key: 'material',
          label: 'Primary Material',
          render: (item) => item.richSpec.material || '—',
          raw: (item) => item.richSpec.material || '—',
        }
      );
    }

    if (!diffOnly || enriched.length < 2) return rows;
    return rows.filter((row) => {
      const vals = new Set(enriched.map((item) => row.raw(item)));
      return vals.size > 1;
    });
  }, [enriched, winners, diffOnly, formatPrice, activeFestival, isSmartphones, isFurniture]);

  const emptySlots = Math.max(0, 4 - enriched.length);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-7xl mx-auto px-4 sm:px-6 py-5 space-y-6"
    >
      {/* Hero Header */}
      <section
        style={{ background: activeFestival.bentoBg }}
        className="rounded-2xl p-6 sm:p-7 text-white shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4"
      >
        <div>
          <span
            className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider mb-2.5"
            style={{ backgroundColor: activeFestival.accent, color: activeFestival.accentText }}
          >
            <Scale className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Unique Feature · Comparison Studio</span>
          </span>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl">
            Product Comparison System
          </h1>
          <p className="text-xs sm:text-sm text-white/85 mt-1 max-w-2xl">
            Compare up to <strong>4 products</strong> side-by-side across live festival prices,
            hardware specs, Profile Fit scores, and instant winner highlights — shareable via one link.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleShareLink}
            disabled={enriched.length === 0}
            className="h-10 px-4 rounded-xl bg-white text-slate-900 hover:bg-[#FFE500] disabled:opacity-50 text-xs font-extrabold inline-flex items-center gap-1.5 transition-colors"
          >
            {copied ? <Check className="w-4 h-4 text-[#059669]" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? 'Link Copied!' : 'Share Compare Link'}</span>
          </button>

          {enriched.length > 0 && (
            <button
              type="button"
              onClick={() => setCompareItems([])}
              className="h-10 px-3.5 rounded-xl bg-black/25 hover:bg-red-700/80 border border-white/20 text-white text-xs font-bold transition-colors"
            >
              Clear All
            </button>
          )}
        </div>
      </section>

      {/* Executive Smart Winner Verdict Banner */}
      {enriched.length >= 2 && overallWinner && (
        <section className="bg-white/95 rounded-2xl border-2 border-emerald-300 p-5 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <img
              src={overallWinner.thumbnail}
              alt={overallWinner.title}
              loading="lazy"
              decoding="async"
              className="w-16 h-16 rounded-xl bg-slate-50 border border-slate-200 object-contain p-1.5 shrink-0"
            />
            <div>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#059669] text-white text-[10px] font-extrabold uppercase tracking-wider">
                <Award className="w-3 h-3" aria-hidden="true" />
                Smart Verdict · Best Overall Value ({overallWinner.overallScore}/100)
              </span>
              <h2 className="font-display font-extrabold text-lg text-slate-900 mt-1">
                {overallWinner.title}
              </h2>
              <p className="text-xs text-slate-600">
                {formatPrice(overallWinner.finalPrice)} ({overallWinner.totalDiscountPct}% OFF) ·{' '}
                {overallWinner.rating.toFixed(1)}★ rating
                {overallWinner.fit ? ` · ${overallWinner.fit.score}% personal fit` : ''}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => addToCart(overallWinner.product, 1)}
              style={{ backgroundColor: activeFestival.ctaBg }}
              className="h-10 px-4 rounded-xl text-white text-xs font-bold inline-flex items-center gap-1.5 hover:brightness-110 transition-all"
            >
              <ShoppingCart className="w-4 h-4" />
              Add Winner to Cart
            </button>

            {activeGroupCode && token && (
              <button
                type="button"
                onClick={async () => {
                  try {
                    await api.addGroupItem(token, activeGroupCode, overallWinner._id, 1);
                    showToast(`Added ${overallWinner.title} to Group Room ${activeGroupCode}!`);
                  } catch (err) {
                    showToast(err.message || 'Add permission locked', 'info');
                  }
                }}
                className="h-10 px-4 rounded-xl border border-[var(--theme-border-tint)] bg-[var(--theme-surface-tint)] text-[var(--theme-primary)] text-xs font-bold inline-flex items-center gap-1.5 hover:brightness-95"
              >
                <Users className="w-4 h-4" />
                Add to Group Cart
              </button>
            )}
          </div>
        </section>
      )}

      {/* Toolbar: Differences Only Toggle + Add Product */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-800 cursor-pointer shadow-2xs">
            <input
              type="checkbox"
              checked={diffOnly}
              onChange={(e) => setDiffOnly(e.target.checked)}
              style={{ accentColor: activeFestival.primary }}
              className="cursor-pointer"
            />
            <span>Highlight &amp; Show Differences Only</span>
          </label>
          <span className="text-xs font-semibold text-slate-500">
            {enriched.length} of 4 slots filled
          </span>
        </div>

        {enriched.length < 4 && (
          <button
            type="button"
            onClick={() => setPickerOpen(true)}
            style={{ backgroundColor: activeFestival.primary }}
            className="h-9 px-4 rounded-xl text-white text-xs font-bold inline-flex items-center gap-1.5 hover:brightness-95 transition-all"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            Add Product to Compare
          </button>
        )}
      </div>

      {/* Main Comparison Matrix Table */}
      <div className="bg-white/95 rounded-2xl border border-slate-200 shadow-xs overflow-x-auto">
        <table className="w-full min-w-[680px] border-collapse text-left">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/70">
              <th className="w-44 p-4 align-top text-xs font-extrabold uppercase tracking-wider text-slate-500">
                Specification
              </th>
              {enriched.map((item) => {
                const isBest = enriched.length > 1 && item._id === winners.bestValueId;
                const isTopFit = enriched.length > 1 && item._id === winners.bestFitId;
                return (
                  <th key={item._id} className="p-4 align-top w-56 relative">
                    <button
                      type="button"
                      onClick={() => removeProduct(item._id)}
                      aria-label={`Remove ${item.title}`}
                      className="absolute top-3 right-3 w-7 h-7 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 inline-flex items-center justify-center"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>

                    <div className="flex flex-wrap gap-1 min-h-[20px] mb-2 pr-7">
                      {isBest && (
                        <span className="px-2 py-0.5 rounded-full bg-[#059669] text-white text-[10px] font-extrabold uppercase">
                          Best Value
                        </span>
                      )}
                      {isTopFit && (
                        <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-extrabold uppercase inline-flex items-center gap-0.5">
                          <Ruler className="w-2.5 h-2.5" /> Best Fit
                        </span>
                      )}
                    </div>

                    <Link to={`/product/${item._id}`} className="block group">
                      <div className="h-28 rounded-xl bg-white border border-slate-200 p-2 flex items-center justify-center mb-2.5">
                        <img
                          src={item.thumbnail}
                          alt={item.title}
                          loading="lazy"
                          decoding="async"
                          className="w-full h-full object-contain group-hover:scale-105 transition-transform"
                        />
                      </div>
                      <p className="font-display font-bold text-sm text-slate-900 group-hover:text-[var(--theme-primary)] line-clamp-2 min-h-[40px]">
                        {item.title}
                      </p>
                    </Link>

                    {/* Overall Value Score Bar */}
                    <div className="mt-2.5 space-y-1">
                      <div className="flex justify-between text-[10px] font-bold text-slate-500">
                        <span>Overall Score</span>
                        <span className="text-slate-900">{item.overallScore}/100</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-slate-200 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${item.overallScore}%`,
                            backgroundColor: isBest ? '#059669' : activeFestival.primary,
                          }}
                        />
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={item.stock <= 0}
                      onClick={() => addToCart(item.product, 1)}
                      style={{ backgroundColor: activeFestival.ctaBg }}
                      className="mt-3 w-full h-9 rounded-xl text-white text-xs font-bold hover:brightness-110 disabled:bg-slate-200 disabled:text-slate-500 transition-all"
                    >
                      {item.stock > 0 ? 'Add to Cart' : 'Out of Stock'}
                    </button>
                  </th>
                );
              })}

              {/* Empty Add Slots */}
              {Array.from({ length: emptySlots }).map((_, i) => (
                <th key={`empty-${i}`} className="p-4 align-middle w-48">
                  <button
                    type="button"
                    onClick={() => setPickerOpen(true)}
                    className="w-full h-44 rounded-2xl border-2 border-dashed border-slate-300 hover:border-[var(--theme-primary)] hover:bg-[var(--theme-surface-tint)] flex flex-col items-center justify-center gap-2 text-slate-500 hover:text-[var(--theme-primary)] transition-colors"
                  >
                    <Plus className="w-6 h-6" />
                    <span className="text-xs font-bold">Add Product</span>
                  </button>
                </th>
              ))}
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100 text-xs">
            {enriched.length === 0 ? (
              <tr>
                <td colSpan={5} className="p-10 text-center text-sm text-slate-500">
                  No products selected yet. Click <strong>Add Product</strong> above to compare up to 4 items side by side!
                </td>
              </tr>
            ) : (
              specRows.map((row) => (
                <tr key={row.key} className="hover:bg-slate-50/70 transition-colors">
                  <td className="p-4 font-bold text-slate-600 align-top bg-slate-50/40">
                    {row.label}
                  </td>
                  {enriched.map((item) => {
                    const isWinnerCell =
                      enriched.length > 1 && row.bestId && row.bestId === item._id;
                    return (
                      <td
                        key={`${row.key}-${item._id}`}
                        className={`p-4 align-top ${
                          isWinnerCell ? 'bg-emerald-50/60 border-x border-emerald-100' : ''
                        }`}
                      >
                        {row.render(item)}
                      </td>
                    );
                  })}
                  {Array.from({ length: emptySlots }).map((_, i) => (
                    <td key={`blank-${row.key}-${i}`} className="p-4 text-slate-300">
                      —
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Inline Add-Product Picker Modal */}
      {pickerOpen && (
        <div
          className="fixed inset-0 z-[100] bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setPickerOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Pick product to compare"
        >
          <div
            className="bg-white rounded-2xl max-w-xl w-full max-h-[82vh] flex flex-col overflow-hidden shadow-2xl border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="font-display font-bold text-base text-slate-900">
                Choose a Product to Compare
              </h2>
              <button
                type="button"
                onClick={() => setPickerOpen(false)}
                aria-label="Close picker"
                className="w-8 h-8 rounded-lg hover:bg-slate-100 inline-flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 border-b border-slate-100">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  autoFocus
                  value={pickerQuery}
                  onChange={(e) => setPickerQuery(e.target.value)}
                  placeholder="Search smartphones, furniture, fragrances..."
                  className="w-full h-10 pl-9 pr-3 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:border-[var(--theme-primary)] focus:outline-none"
                />
              </div>
            </div>

            <div className="p-4 overflow-y-auto space-y-2">
              {pickerCandidates.map((p) => (
                <button
                  key={p._id}
                  type="button"
                  onClick={() => addProduct(p)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 hover:border-[var(--theme-primary)] hover:bg-[var(--theme-surface-tint)] flex items-center gap-3 text-left transition-colors"
                >
                  <img
                    src={p.thumbnail}
                    alt={p.title}
                    loading="lazy"
                    decoding="async"
                    className="w-12 h-12 rounded-lg bg-slate-50 object-contain p-1 shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="font-display font-bold text-sm text-slate-900 truncate">{p.title}</p>
                    <p className="text-[11px] text-slate-500">
                      {formatCategoryLabel(p.category)} · {(p.rating ?? 4.5).toFixed(1)}★
                    </p>
                  </div>
                  <span className="font-display font-bold text-sm text-[#059669] shrink-0">
                    {formatPrice(p.pricing?.finalPrice ?? p.price)}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </motion.div>
  );
}

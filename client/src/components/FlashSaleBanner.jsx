import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Clock, Zap } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatCategoryLabel } from '../lib/format';
import { formatCountdown, getActiveFlashWindow } from '../lib/pricing';

export function FlashSaleBanner({ compact = false }) {
  const { activeFestival } = useStore();
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const flash = getActiveFlashWindow(nowMs);
  const countdown = formatCountdown(flash.flashEndsAtMs, nowMs);

  if (compact) {
    return (
      <div
        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-extrabold text-white shadow-xs"
        style={{ backgroundColor: activeFestival.secondary }}
      >
        <Zap className="w-3 h-3 fill-[#FFE500] text-[#FFE500]" aria-hidden="true" />
        <span>Flash +{flash.extraPct}%: {formatCategoryLabel(flash.category)}</span>
        <span className="font-mono tabular-nums text-[#FFE500]">{countdown}</span>
      </div>
    );
  }

  return (
    <div
      style={{ background: activeFestival.stripBg }}
      className="rounded-2xl px-4 sm:px-6 py-3.5 text-white shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3 border border-white/15"
    >
      <div className="flex items-center gap-3 min-w-0">
        <span
          className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
          style={{ backgroundColor: activeFestival.accent, color: activeFestival.accentText }}
        >
          <Zap className="w-5 h-5 fill-current" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="text-[10px] font-extrabold uppercase tracking-wider text-white/80">
            Live Dynamic Sale Pricing · Auto-Calculated from Original MRP
          </p>
          <p className="font-display font-bold text-sm sm:text-base leading-snug truncate">
            Extra +{flash.extraPct}% Lightning Drop on{' '}
            <span style={{ color: activeFestival.accent }}>
              {formatCategoryLabel(flash.category)}
            </span>
            {activeFestival.id !== 'classic' && (
              <span className="text-white/90"> + {activeFestival.shortName} Boost</span>
            )}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3 shrink-0">
        <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-black/30 border border-white/15 text-xs font-bold">
          <Clock className="w-3.5 h-3.5 text-[#FFE500]" aria-hidden="true" />
          <span className="text-white/80">Ends in</span>
          <span className="font-mono tabular-nums text-[#FFE500] text-sm font-extrabold">
            {countdown}
          </span>
        </div>

        <Link
          to={`/category/${flash.category}`}
          className="h-9 px-3.5 rounded-xl bg-white text-slate-900 hover:bg-[#FFE500] text-xs font-extrabold inline-flex items-center gap-1.5 transition-colors"
        >
          <span>Shop Flash</span>
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}

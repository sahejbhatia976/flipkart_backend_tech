import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useStore } from '../context/StoreContext';

const LOADER_MIN_MS = 2700; // Medium timing: clearly visible without dragging
const LOADER_MAX_MS = 4500;

const LOADER_COPY = {
  christmas: {
    headline: 'Merry Christmas',
    sub: 'Santa’s reindeer sleigh is delivering your holiday deals...',
  },
  diwali: {
    headline: 'Shubh Diwali',
    sub: 'Lighting up golden diyas & Big Billion offers...',
  },
  holi: {
    headline: 'Happy Holi',
    sub: 'Splashing vibrant colors & festive discounts...',
  },
  navratri: {
    headline: 'Shubh Navratri',
    sub: 'Spinning up nine nights of celebratory savings...',
  },
  'makar-sankranti': {
    headline: 'Happy Sankranti & Pongal',
    sub: 'Flying sky-high harvest deals your way...',
  },
  'republic-day': {
    headline: 'Republic Day Sale',
    sub: 'Unrolling nationwide tricolor savings...',
  },
  'independence-day': {
    headline: 'Freedom Sale',
    sub: 'Celebrating with mega nationwide offers...',
  },
  'raksha-bandhan': {
    headline: 'Raksha Bandhan & Onam',
    sub: 'Wrapping thoughtful festive gift hampers...',
  },
  'year-end': {
    headline: 'New Year Finale',
    sub: 'Popping midnight confetti & flash price drops...',
  },
  classic: {
    headline: 'Flipkart',
    sub: 'Curating your everyday best deals...',
  },
};

// Gentle festive sleigh-bell / glockenspiel chimes synthesized via Web Audio API (no external files)
function playFestiveChimes(festivalId) {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    // Frequencies (Hz): cheerful Christmas Jingle Bells opening motif for Christmas,
    // warm pentatonic bell sparkle for Indian festivals
    const melodies = {
      christmas: [
        { f: 659.25, t: 0.0, d: 0.18 }, // E5
        { f: 659.25, t: 0.22, d: 0.18 }, // E5
        { f: 659.25, t: 0.44, d: 0.32 }, // E5
        { f: 783.99, t: 0.86, d: 0.22 }, // G5
        { f: 1046.5, t: 1.12, d: 0.55 }, // C6 sparkle chime
      ],
      default: [
        { f: 523.25, t: 0.0, d: 0.24 }, // C5
        { f: 659.25, t: 0.18, d: 0.24 }, // E5
        { f: 783.99, t: 0.36, d: 0.32 }, // G5
        { f: 1046.5, t: 0.58, d: 0.5 }, // C6
      ],
    };

    const notes = festivalId === 'christmas' ? melodies.christmas : melodies.default;
    const now = ctx.currentTime;

    notes.forEach(({ f, t, d }) => {
      const osc = ctx.createOscillator();
      const overtone = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + t);
      overtone.type = 'triangle';
      overtone.frequency.setValueAtTime(f * 2, now + t);

      gain.gain.setValueAtTime(0.0001, now + t);
      gain.gain.exponentialRampToValueAtTime(0.065, now + t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + t + d);

      const overGain = ctx.createGain();
      overGain.gain.setValueAtTime(0.22, now + t);

      osc.connect(gain);
      overtone.connect(overGain);
      overGain.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now + t);
      overtone.start(now + t);
      osc.stop(now + t + d + 0.05);
      overtone.stop(now + t + d + 0.05);
    });

    window.setTimeout(() => {
      ctx.close().catch(() => {});
    }, 2200);
  } catch {
    // Gracefully ignore audio errors if blocked by browser policy
  }
}

function FlipkartLogoMark({ primary = '#991B1B', accent = '#D4AF37', size = 'md' }) {
  const dims = size === 'lg' ? 'w-14 h-14 text-3xl' : 'w-12 h-12 text-2xl';
  return (
    <span
      style={{ backgroundColor: accent, color: primary }}
      className={`${dims} rounded-2xl font-display font-black italic inline-flex items-center justify-center shadow-xl border-2 border-white/80 shrink-0`}
    >
      f
    </span>
  );
}

// Christmas Santa Reindeer Sleigh riding with the Flipkart Logo
function ChristmasReindeerRide() {
  return (
    <div className="relative w-full max-w-xl h-44 flex items-center justify-center overflow-hidden">
      {/* Twinkling snow dots in night sky */}
      {[
        { x: '12%', y: '18%', d: 0 },
        { x: '26%', y: '42%', d: 0.4 },
        { x: '48%', y: '14%', d: 0.8 },
        { x: '68%', y: '28%', d: 0.2 },
        { x: '84%', y: '18%', d: 0.6 },
        { x: '78%', y: '56%', d: 1.0 },
        { x: '18%', y: '68%', d: 0.5 },
      ].map((st, i) => (
        <motion.span
          key={i}
          animate={{ opacity: [0.25, 1, 0.25], scale: [0.7, 1.25, 0.7] }}
          transition={{ duration: 1.8, repeat: Infinity, delay: st.d }}
          style={{ left: st.x, top: st.y }}
          className="absolute w-1.5 h-1.5 rounded-full bg-[#FDE68A] shadow-[0_0_8px_#FDE68A]"
        />
      ))}

      {/* Gliding Reindeer + Sleigh carrying Flipkart Logo */}
      <motion.div
        initial={{ x: -240, y: 12, opacity: 0.2 }}
        animate={{
          x: [-220, 0, 12, 0],
          y: [12, -8, -2, -6],
          opacity: [0.2, 1, 1, 1],
        }}
        transition={{
          duration: 2.3,
          times: [0, 0.55, 0.8, 1],
          ease: 'easeOut',
        }}
        className="relative flex items-end gap-0"
      >
        {/* Golden stardust trail behind sleigh */}
        <motion.div
          animate={{ opacity: [0.4, 0.95, 0.4], scaleX: [0.85, 1.1, 0.85] }}
          transition={{ duration: 0.9, repeat: Infinity }}
          className="hidden sm:block w-20 h-1.5 rounded-full bg-gradient-to-l from-[#FDE68A] via-[#D4AF37]/60 to-transparent mb-5 -mr-2 blur-[1px]"
        />

        {/* SVG Sleigh + Flipkart Cargo + Reins + Prancing Reindeer */}
        <svg
          viewBox="0 0 340 130"
          className="w-[300px] sm:w-[370px] h-auto drop-shadow-[0_10px_24px_rgba(0,0,0,0.45)]"
          aria-label="Flipkart logo riding a Christmas reindeer sleigh"
        >
          {/* Santa Sleigh Runners */}
          <path
            d="M24 102 C10 102, 10 88, 22 86 M22 102 L126 102 C142 102, 148 92, 142 84"
            fill="none"
            stroke="#D4AF37"
            strokeWidth="4.5"
            strokeLinecap="round"
          />
          <line x1="48" y1="88" x2="48" y2="102" stroke="#D4AF37" strokeWidth="3.5" />
          <line x1="108" y1="88" x2="108" y2="102" stroke="#D4AF37" strokeWidth="3.5" />

          {/* Sleigh Body (Cranberry Red + Gold Trim) */}
          <path
            d="M28 54 L44 54 Q46 70 68 70 L118 70 Q132 70 136 52 L142 52 Q138 92 104 92 L46 92 Q24 92 22 66 Z"
            fill="#991B1B"
            stroke="#FDE68A"
            strokeWidth="2.5"
          />
          {/* Gold Swirl Accent */}
          <path
            d="M36 80 Q76 86 116 78"
            fill="none"
            stroke="#F5C451"
            strokeWidth="2.5"
            strokeLinecap="round"
          />

          {/* Glowing Flipkart Logo Box riding inside the Sleigh */}
          <rect
            x="56"
            y="22"
            width="48"
            height="48"
            rx="12"
            fill="#F5C451"
            stroke="#FFFFFF"
            strokeWidth="2.5"
          />
          <text
            x="80"
            y="58"
            textAnchor="middle"
            fontFamily="Rubik, Arial, sans-serif"
            fontWeight="900"
            fontStyle="italic"
            fontSize="35"
            fill="#991B1B"
          >
            f
          </text>

          {/* Little Santa Hat perched on the Flipkart Box! */}
          <path
            d="M52 25 Q68 -2 98 16 L84 26 Z"
            fill="#DC2626"
            stroke="#FFFFFF"
            strokeWidth="1.5"
          />
          <rect x="51" y="21" width="38" height="7" rx="3.5" fill="#FFFFFF" />
          <circle cx="99" cy="17" r="5" fill="#FFFFFF" />

          {/* Golden Reins connecting Sleigh to Reindeer */}
          <path
            d="M138 66 Q180 78 228 62"
            fill="none"
            stroke="#FDE68A"
            strokeWidth="2"
            strokeDasharray="4 3"
          />

          {/* Prancing Reindeer Group */}
          <motion.g
            animate={{ y: [0, -5, 0], rotate: [0, -2, 0] }}
            transition={{ duration: 0.55, repeat: Infinity, ease: 'easeInOut' }}
            style={{ transformOrigin: '250px 70px' }}
          >
            {/* Reindeer Tail */}
            <circle cx="206" cy="70" r="4.5" fill="#FEF3C7" />
            {/* Back Legs */}
            <path
              d="M218 82 L202 104 L196 106"
              stroke="#78350F"
              strokeWidth="6"
              strokeLinecap="round"
              fill="none"
            />
            <path
              d="M226 84 L218 106 L225 110"
              stroke="#92400E"
              strokeWidth="6"
              strokeLinecap="round"
              fill="none"
            />
            {/* Front Legs */}
            <path
              d="M266 78 L286 92 L294 88"
              stroke="#78350F"
              strokeWidth="6"
              strokeLinecap="round"
              fill="none"
            />
            <path
              d="M260 82 L274 104 L284 102"
              stroke="#92400E"
              strokeWidth="6"
              strokeLinecap="round"
              fill="none"
            />
            {/* Body */}
            <ellipse cx="242" cy="72" rx="33" ry="15" fill="#92400E" />
            {/* Belly Highlight */}
            <ellipse cx="242" cy="78" rx="22" ry="6" fill="#B45309" opacity="0.7" />
            {/* Neck */}
            <path
              d="M262 66 L278 44 L290 48 L272 74 Z"
              fill="#92400E"
            />
            {/* Harness Collar with Little Gold Jingle Bell */}
            <path d="M262 62 Q272 72 280 68" stroke="#DC2626" strokeWidth="4" fill="none" />
            <circle cx="272" cy="72" r="4.5" fill="#FDE047" stroke="#92400E" strokeWidth="1" />
            {/* Head */}
            <ellipse cx="290" cy="46" rx="14" ry="9" fill="#92400E" />
            {/* Ear */}
            <ellipse cx="279" cy="39" rx="5" ry="3" transform="rotate(-35 279 39)" fill="#78350F" />
            {/* Eye */}
            <circle cx="292" cy="44" r="1.8" fill="#1C1917" />
            {/* Antlers */}
            <path
              d="M284 38 L280 18 M281 26 L272 20 M282 22 L288 15 M289 38 L294 17 M292 25 L302 20"
              stroke="#F5C451"
              strokeWidth="2.8"
              strokeLinecap="round"
              fill="none"
            />
            {/* Glowing Rudolph Red Nose */}
            <motion.circle
              cx="304"
              cy="46"
              r="4.8"
              fill="#EF4444"
              animate={{ opacity: [0.75, 1, 0.75] }}
              transition={{ duration: 0.75, repeat: Infinity }}
              style={{ filter: 'drop-shadow(0 0 6px #EF4444)' }}
            />
          </motion.g>
        </svg>
      </motion.div>
    </div>
  );
}

// Dynamic festival emblem animation for all non-Christmas themes
function FestivalEmblemAnimation({ festival }) {
  const { id, primary, accent } = festival;

  if (id === 'diwali') {
    return (
      <div className="relative w-56 h-40 flex items-center justify-center">
        {[0, 0.6, 1.2].map((d, i) => (
          <motion.span
            key={i}
            animate={{ scale: [0.6, 1.55], opacity: [0.8, 0] }}
            transition={{ duration: 1.8, repeat: Infinity, delay: d }}
            style={{ borderColor: accent }}
            className="absolute w-24 h-24 rounded-full border-2"
          />
        ))}
        <motion.div
          animate={{ y: [0, -6, 0] }}
          transition={{ duration: 1.5, repeat: Infinity }}
          className="relative z-10 flex flex-col items-center gap-3"
        >
          <FlipkartLogoMark primary={primary} accent={accent} size="lg" />
          <div className="flex items-center gap-3">
            {[0, 1, 2].map((diya) => (
              <motion.span
                key={diya}
                animate={{ scaleY: [1, 1.25, 0.95, 1], opacity: [0.85, 1, 0.85] }}
                transition={{ duration: 0.6, repeat: Infinity, delay: diya * 0.15 }}
                className="w-3 h-5 rounded-full bg-gradient-to-t from-orange-500 via-amber-300 to-yellow-100 shadow-[0_0_12px_#FBBF24]"
              />
            ))}
          </div>
        </motion.div>
      </div>
    );
  }

  if (id === 'holi') {
    return (
      <div className="relative w-56 h-40 flex items-center justify-center">
        {['#EC4899', '#22D3EE', '#FACC15', '#A855F7'].map((col, idx) => (
          <motion.span
            key={col}
            animate={{ scale: [0.7, 1.35, 0.85], rotate: [0, 360] }}
            transition={{ duration: 2.8, repeat: Infinity, delay: idx * 0.2 }}
            style={{
              backgroundColor: col,
              left: `${22 + idx * 14}%`,
              top: `${25 + (idx % 2) * 18}%`,
            }}
            className="absolute w-20 h-20 rounded-full opacity-45 blur-md"
          />
        ))}
        <motion.div
          animate={{ rotate: [-6, 6, -6], scale: [0.95, 1.06, 0.95] }}
          transition={{ duration: 1.6, repeat: Infinity }}
          className="relative z-10"
        >
          <FlipkartLogoMark primary={primary} accent="#FFFFFF" size="lg" />
        </motion.div>
      </div>
    );
  }

  if (id === 'makar-sankranti') {
    return (
      <div className="relative w-56 h-40 flex items-center justify-center">
        <motion.div
          animate={{ y: [10, -14, 10], x: [-12, 12, -12], rotate: [-8, 8, -8] }}
          transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
          className="relative flex flex-col items-center"
        >
          <div className="w-20 h-20 rotate-45 rounded-xl bg-gradient-to-br from-[#FDE047] via-[#F97316] to-[#0284C7] border-2 border-white shadow-xl flex items-center justify-center">
            <span className="-rotate-45 font-display font-black italic text-3xl text-slate-900">
              f
            </span>
          </div>
          <svg viewBox="0 0 24 38" className="w-6 h-10 -mt-1">
            <path d="M12 0 Q4 12 18 24 T12 38" fill="none" stroke="#FDE047" strokeWidth="2.5" />
          </svg>
        </motion.div>
      </div>
    );
  }

  // Default elegant festive spinner ring (Navratri, Republic/Independence Day, Rakhi, New Year, Classic)
  return (
    <div className="relative w-52 h-40 flex items-center justify-center">
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ duration: 2.2, repeat: Infinity, ease: 'linear' }}
        style={{
          borderTopColor: accent,
          borderRightColor: 'rgba(255,255,255,0.25)',
          borderBottomColor: 'rgba(255,255,255,0.25)',
          borderLeftColor: 'rgba(255,255,255,0.25)',
        }}
        className="absolute w-28 h-28 rounded-full border-4"
      />
      <motion.div
        animate={{ scale: [0.94, 1.06, 0.94] }}
        transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
        className="relative z-10"
      >
        <FlipkartLogoMark primary={primary} accent={accent} size="lg" />
      </motion.div>
    </div>
  );
}

export function FestiveLoader({ loadingCatalog, replayKey = 0 }) {
  const { activeFestival } = useStore();
  const [visible, setVisible] = useState(true);
  const [minElapsed, setMinElapsed] = useState(false);
  const chimePlayedRef = useRef(-1);

  // Trigger fresh medium-duration loader on initial load AND whenever replayKey increments (theme switch)
  useEffect(() => {
    setVisible(true);
    setMinElapsed(false);

    const minTimer = window.setTimeout(() => setMinElapsed(true), LOADER_MIN_MS);
    const maxTimer = window.setTimeout(() => {
      setMinElapsed(true);
      setVisible(false);
    }, LOADER_MAX_MS);

    return () => {
      window.clearTimeout(minTimer);
      window.clearTimeout(maxTimer);
    };
  }, [replayKey]);

  // Attempt festive chimes once per loader cycle (quietly respects browser autoplay rules)
  useEffect(() => {
    if (!visible || chimePlayedRef.current === replayKey) return;
    chimePlayedRef.current = replayKey;
    playFestiveChimes(activeFestival.id);
  }, [visible, replayKey, activeFestival.id]);

  // Dismiss smoothly once BOTH medium min-time elapsed AND catalog is ready
  useEffect(() => {
    if (minElapsed && !loadingCatalog) {
      setVisible(false);
    }
  }, [minElapsed, loadingCatalog]);

  const copy = LOADER_COPY[activeFestival.id] || LOADER_COPY.classic;

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key={`festive-loader-${replayKey}`}
          role="status"
          aria-live="polite"
          aria-label={`Loading Flipkart ${copy.headline}`}
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.03 }}
          transition={{ duration: 0.45, ease: 'easeInOut' }}
          style={{ background: activeFestival.bentoBg }}
          className="fixed inset-0 z-[200] flex flex-col items-center justify-center p-6 text-white overflow-hidden"
        >
          {/* Ambient radial glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-30"
            style={{
              backgroundImage: `radial-gradient(circle at 50% 45%, ${activeFestival.accent}, transparent 55%)`,
            }}
          />

          {/* Top Control: Skip */}
          <div className="absolute top-5 right-5 flex items-center gap-2 z-20">
            <button
              type="button"
              onClick={() => setVisible(false)}
              className="h-8 px-3 rounded-full bg-black/25 hover:bg-black/40 border border-white/20 text-white/90 text-xs font-bold transition-colors"
            >
              Skip
            </button>
          </div>

          {/* Center Animated Scene */}
          <div className="relative z-10 flex flex-col items-center text-center max-w-xl w-full">
            {activeFestival.id === 'christmas' ? (
              <ChristmasReindeerRide />
            ) : (
              <FestivalEmblemAnimation festival={activeFestival} />
            )}

            <div className="mt-2 flex items-center justify-center gap-2">
              <span className="font-display font-extrabold text-3xl sm:text-4xl italic tracking-tight text-white">
                Flipkart
              </span>
              <span
                style={{ backgroundColor: activeFestival.accent, color: activeFestival.accentText }}
                className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold uppercase tracking-wider shadow-xs"
              >
                {copy.headline}
              </span>
            </div>

            <p className="text-xs sm:text-sm text-white/85 mt-2 max-w-md">{copy.sub}</p>

            {/* Smooth Medium-Timed Progress Bar */}
            <div className="w-60 sm:w-72 h-1.5 rounded-full bg-white/20 overflow-hidden mt-5">
              <motion.div
                key={`loader-bar-${replayKey}`}
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: LOADER_MIN_MS / 1000, ease: 'easeInOut' }}
                style={{ backgroundColor: activeFestival.accent, transformOrigin: 'left' }}
                className="h-full w-full rounded-full"
              />
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

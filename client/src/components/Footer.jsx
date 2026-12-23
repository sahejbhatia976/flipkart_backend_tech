import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BellRing,
  Briefcase,
  CheckCircle2,
  Gift,
  HelpCircle,
  Lock,
  Megaphone,
  Minus,
  Plus,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Truck,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';

const FOOTER_COLUMNS = [
  {
    heading: 'ABOUT',
    links: [
      { label: 'Contact Us', msg: '24x7 concierge support available at support@flipkart.com' },
      { label: 'About Us', msg: 'Flipkart — Next-generation Indian marketplace for curated tech, beauty & home' },
      { label: 'Careers', msg: 'Explore engineering, AI & commerce roles at Flipkart Careers' },
      { label: 'Flipkart Stories', msg: 'Inspiring seller & creator journeys across India' },
      { label: 'Corporate Information', msg: 'Flipkart Internet Private Limited · Bengaluru' },
    ],
  },
  {
    heading: 'GROUP COMPANIES',
    links: [
      { label: 'Myntra', msg: 'Fashion & lifestyle flagship by Flipkart Group' },
      { label: 'Cleartrip', msg: 'Flights, stays & curated travel bookings' },
      { label: 'Shopsy', msg: 'Value-first social commerce across India' },
    ],
  },
  {
    heading: 'HELP & SUPPORT',
    links: [
      { label: 'Payments', msg: 'Supports Cards, UPI, Net Banking & Cash on Delivery' },
      { label: 'Express Shipping', msg: 'Free express doorstep delivery on eligible orders' },
      { label: 'Cancellation & Returns', msg: '7-day instant replacement right from Orders' },
      { label: 'FAQ', msg: 'Answers on tracking, refunds & warranty claims' },
    ],
  },
  {
    heading: 'CONSUMER POLICY',
    links: [
      { label: 'Terms Of Use', msg: 'Standard marketplace buyer protection terms apply' },
      { label: 'Security', msg: 'End-to-end encrypted checkout & account security' },
      { label: 'Privacy', msg: 'Your personal and order details stay protected' },
      { label: 'Sitemap', category: 'all' },
      { label: 'Grievance Redressal', msg: 'Officer contact: 044-45614700' },
      { label: 'EPR Compliance', msg: 'Certified e-waste & green packaging recycling' },
    ],
  },
];

const SOCIAL_BRANDS = [
  {
    name: 'Facebook',
    bg: '#1877F2',
    msg: 'Follow Flipkart on Facebook',
    svg: (
      <svg viewBox="0 0 24 24" className="w-4 h-4 fill-white" aria-hidden="true">
        <path d="M22 12.06C22 6.5 17.52 2 12 2S2 6.5 2 12.06c0 5.02 3.66 9.18 8.44 9.94v-7.03H7.9v-2.9h2.54V9.84c0-2.52 1.49-3.9 3.77-3.9 1.09 0 2.24.2 2.24.2v2.47h-1.26c-1.24 0-1.63.78-1.63 1.57v1.88h2.78l-.44 2.9h-2.34V22c4.78-.76 8.44-4.92 8.44-9.94z" />
      </svg>
    ),
  },
  {
    name: 'X',
    bg: '#111827',
    msg: 'Follow @Flipkart on X',
    svg: (
      <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-white" aria-hidden="true">
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
      </svg>
    ),
  },
  {
    name: 'YouTube',
    bg: '#FF0000',
    msg: 'Watch Flipkart Stories on YouTube',
    svg: (
      <svg viewBox="0 0 24 24" className="w-4 h-4 fill-white" aria-hidden="true">
        <path d="M23.5 6.2a3.02 3.02 0 0 0-2.12-2.14C19.5 3.55 12 3.55 12 3.55s-7.5 0-9.38.51A3.02 3.02 0 0 0 .5 6.2C0 8.08 0 12 0 12s0 3.92.5 5.8a3.02 3.02 0 0 0 2.12 2.14c1.88.51 9.38.51 9.38.51s7.5 0 9.38-.51a3.02 3.02 0 0 0 2.12-2.14C24 15.92 24 12 24 12s0-3.92-.5-5.8zM9.6 15.6V8.4l6.24 3.6-6.24 3.6z" />
      </svg>
    ),
  },
  {
    name: 'Instagram',
    bg: 'linear-gradient(45deg, #F58529, #DD2A7B, #8134AF, #515BD4)',
    msg: 'Follow @Flipkart on Instagram',
    svg: (
      <svg viewBox="0 0 24 24" className="w-4 h-4 fill-white" aria-hidden="true">
        <path d="M7.75 2h8.5A5.75 5.75 0 0 1 22 7.75v8.5A5.75 5.75 0 0 1 16.25 22h-8.5A5.75 5.75 0 0 1 2 16.25v-8.5A5.75 5.75 0 0 1 7.75 2zm0 1.8A3.95 3.95 0 0 0 3.8 7.75v8.5a3.95 3.95 0 0 0 3.95 3.95h8.5a3.95 3.95 0 0 0 3.95-3.95v-8.5a3.95 3.95 0 0 0-3.95-3.95h-8.5zm8.9 1.35a1.15 1.15 0 1 1 0 2.3 1.15 1.15 0 0 1 0-2.3zM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10zm0 1.8a3.2 3.2 0 1 0 0 6.4 3.2 3.2 0 0 0 0-6.4z" />
      </svg>
    ),
  },
];

const PAYMENT_LOGOS = [
  {
    name: 'Visa',
    svg: (
      <svg viewBox="0 0 48 16" className="h-3.5 w-auto" aria-label="Visa">
        <text x="1" y="13" fontFamily="Arial, sans-serif" fontWeight="900" fontStyle="italic" fontSize="14" fill="#1434CB" letterSpacing="-0.5">
          VISA
        </text>
      </svg>
    ),
  },
  {
    name: 'Mastercard',
    svg: (
      <svg viewBox="0 0 36 22" className="h-4 w-auto" aria-label="Mastercard">
        <circle cx="13" cy="11" r="8" fill="#EB001B" />
        <circle cx="23" cy="11" r="8" fill="#F79E1B" fillOpacity="0.9" />
      </svg>
    ),
  },
  {
    name: 'RuPay',
    svg: (
      <svg viewBox="0 0 62 18" className="h-3.5 w-auto" aria-label="RuPay">
        <text x="0" y="14" fontFamily="Arial, sans-serif" fontWeight="900" fontStyle="italic" fontSize="13" fill="#097939">
          Ru
        </text>
        <text x="17" y="14" fontFamily="Arial, sans-serif" fontWeight="900" fontStyle="italic" fontSize="13" fill="#F37021">
          Pay
        </text>
        <polygon points="44,3 51,9 44,15 47,9" fill="#097939" />
        <polygon points="49,3 56,9 49,15 52,9" fill="#F37021" />
      </svg>
    ),
  },
  {
    name: 'UPI',
    svg: (
      <svg viewBox="0 0 46 18" className="h-3.5 w-auto" aria-label="UPI">
        <text x="0" y="14" fontFamily="Arial, sans-serif" fontWeight="900" fontStyle="italic" fontSize="13" fill="#1E293B">
          UPI
        </text>
        <polygon points="27,3 34,9 27,15 30,9" fill="#097939" />
        <polygon points="32,3 39,9 32,15 35,9" fill="#F37021" />
      </svg>
    ),
  },
  {
    name: 'Net Banking',
    svg: (
      <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-slate-800 whitespace-nowrap">
        <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-[#1D4ED8]" aria-hidden="true">
          <path d="M12 2L2 7v2h20V7L12 2zm-8 9v7h3v-7H4zm6 0v7h4v-7h-4zm7 0v7h3v-7h-3zM2 20v2h20v-2H2z" />
        </svg>
        NetBanking
      </span>
    ),
  },
  {
    name: 'Cash on Delivery',
    svg: (
      <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-emerald-800 whitespace-nowrap">
        <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-[#059669]" aria-hidden="true">
          <path d="M2 6h20v12H2V6zm10 3a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM4 8v2a2 2 0 0 0 2-2H4zm16 0h-2a2 2 0 0 0 2 2V8zM4 16h2a2 2 0 0 0-2-2v2zm16 0v-2a2 2 0 0 0-2 2h2z" />
        </svg>
        COD
      </span>
    ),
  },
];

export function Footer() {
  const { activeFestival, showToast, t } = useStore();
  const [directoryOpen, setDirectoryOpen] = useState(false);
  const [alertEmail, setAlertEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  function handleLinkClick(link) {
    if (link.msg) {
      showToast(link.msg, 'info');
    }
  }

  function handleAlertSubmit(e) {
    e.preventDefault();
    if (!alertEmail.trim()) return;
    setSubscribed(true);
    setAlertEmail('');
    showToast(`Price-drop & ${activeFestival.shortName} alerts activated!`);
  }

  return (
    <footer className="mt-12">
      {/* Expandable Brand Directory Bar */}
      <div className="bg-white border-t border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <button
            type="button"
            onClick={() => setDirectoryOpen((prev) => !prev)}
            aria-expanded={directoryOpen}
            className="w-full py-4 flex items-center justify-between text-left text-sm font-bold text-slate-800 hover:text-[var(--theme-primary)] transition-colors"
          >
            <span>Flipkart — Your Next-Gen Destination for Online Shopping</span>
            {directoryOpen ? (
              <Minus className="w-4 h-4 shrink-0 text-slate-600" aria-hidden="true" />
            ) : (
              <Plus className="w-4 h-4 shrink-0 text-slate-600" aria-hidden="true" />
            )}
          </button>

          {directoryOpen && (
            <div className="pb-6 text-xs text-slate-600 leading-relaxed space-y-3 border-t border-slate-100 pt-4">
              <p>
                Shop 5G flagship smartphones, studio-curated fragrances, everyday beauty essentials,
                modern home furniture, and fresh groceries—backed by live festival calendar themes,
                Smart Budget Bundle planning, and instant side-by-side product comparisons.
              </p>
              <div className="flex flex-wrap gap-2">
                {['smartphones', 'beauty', 'fragrances', 'furniture', 'groceries', 'deals'].map((cat) => (
                  <Link
                    key={cat}
                    to={`/category/${cat}`}
                    className="px-3 py-1 rounded-full bg-slate-100 hover:bg-[var(--theme-surface-tint)] hover:text-[var(--theme-primary)] font-semibold capitalize transition-colors"
                  >
                    Explore {cat}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Festival-Accented Top Gradient Hairline */}
      <div className="h-1 w-full" style={{ background: activeFestival.footerAccent }} />

      {/* Main Reinvented Next-Gen Obsidian Footer */}
      <div className="relative bg-[#0B0F19] text-white overflow-hidden">
        {/* Subtle Ambient Festival Glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/4 w-[560px] h-72 rounded-full blur-3xl transition-colors duration-500"
          style={{ backgroundColor: activeFestival.footerGlow }}
        />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 pt-10 pb-8 space-y-10">
          {/* Top Architectural Bento Row: Festival Alerts + Promise + App Experience */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Early Access & Festival Drop Alerts */}
            <div className="lg:col-span-7 rounded-2xl bg-white/[0.04] border border-white/10 p-5 sm:p-6 backdrop-blur-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <span
                  className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider"
                  style={{
                    backgroundColor: activeFestival.accent,
                    color: activeFestival.accentText,
                  }}
                >
                  <Sparkles className="w-3 h-3" aria-hidden="true" />
                  <span>Flipkart Next · Priority Access</span>
                </span>
                <span className="text-[11px] font-semibold text-slate-400">
                  Live Theme: {activeFestival.shortName}
                </span>
              </div>

              <h3 className="font-display font-extrabold text-lg sm:text-xl text-white">
                {t('footerAlertsTitle')}
              </h3>
              <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-xl">
                Get instant alerts when smartphones, fragrances &amp; festival bundles unlock extra
                bank discounts and early-bird deals.
              </p>

              {subscribed ? (
                <div className="mt-4 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 text-xs font-bold">
                  <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>You&apos;re on the VIP list for {activeFestival.shortName} &amp; upcoming drops!</span>
                </div>
              ) : (
                <form onSubmit={handleAlertSubmit} className="mt-4 flex flex-col sm:flex-row gap-2.5 max-w-lg">
                  <label htmlFor="footer-alert-email" className="sr-only">
                    Email address for festival deal alerts
                  </label>
                  <input
                    id="footer-alert-email"
                    type="email"
                    required
                    value={alertEmail}
                    onChange={(e) => setAlertEmail(e.target.value)}
                    placeholder="Enter your email for VIP sale alerts"
                    className="flex-1 h-10 px-3.5 rounded-xl bg-white/10 border border-white/15 text-white placeholder:text-slate-400 text-xs sm:text-sm focus:bg-white/15 focus:border-white/40 focus:outline-none"
                  />
                  <button
                    type="submit"
                    style={{ backgroundColor: activeFestival.ctaBg }}
                    className="h-10 px-4 rounded-xl hover:brightness-110 text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 shrink-0 transition-all"
                  >
                    <BellRing className="w-4 h-4" aria-hidden="true" />
                    <span>{t('notifyMe')}</span>
                  </button>
                </form>
              )}

              {/* Compact Trust Pillars */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5 pt-4 border-t border-white/10 text-[11px]">
                <div className="flex items-center gap-2 text-slate-300">
                  <Award className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
                  <span className="font-semibold">100% Authentic</span>
                </div>
                <div className="flex items-center gap-2 text-slate-300">
                  <Truck className="w-4 h-4 text-sky-400 shrink-0" aria-hidden="true" />
                  <span className="font-semibold">Express Dispatch</span>
                </div>
                <div className="flex items-center gap-2 text-slate-300">
                  <RefreshCw className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
                  <span className="font-semibold">7-Day Returns</span>
                </div>
                <div className="flex items-center gap-2 text-slate-300">
                  <Lock className="w-4 h-4 text-violet-400 shrink-0" aria-hidden="true" />
                  <span className="font-semibold">Encrypted Pay</span>
                </div>
              </div>
            </div>

            {/* Right Bento Card: Shop Smart Experience */}
            <div className="lg:col-span-5 rounded-2xl bg-gradient-to-br from-white/[0.06] to-white/[0.02] border border-white/10 p-5 sm:p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 text-amber-300 text-xs font-extrabold uppercase tracking-wider mb-2">
                  <Smartphone className="w-4 h-4" aria-hidden="true" />
                  <span>Flipkart Mobile &amp; Smart Assist</span>
                </div>
                <h3 className="font-display font-bold text-base sm:text-lg text-white">
                  Track deliveries, compare flagships &amp; build budget bundles anywhere
                </h3>
                <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
                  Seamless cross-device cart sync, live festive themes, and 1-tap repeat orders
                  built for effortless everyday shopping.
                </p>
              </div>

              <div className="mt-5 flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() => showToast('iOS & Android companion experience coming soon', 'info')}
                  className="h-9 px-3.5 rounded-xl bg-white text-slate-900 hover:bg-[#FFE500] text-xs font-extrabold inline-flex items-center gap-1.5 transition-colors"
                >
                  <span>Get Mobile App</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
                <Link
                  to="/category/smartphones"
                  className="h-9 px-3.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
                >
                  <span>Browse 5G Flagships</span>
                </Link>
              </div>
            </div>
          </div>

          {/* Middle 6-Column Directory */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-8 text-xs pt-2">
            {FOOTER_COLUMNS.map((col) => (
              <div key={col.heading}>
                <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-3">
                  {col.heading}
                </h4>
                <ul className="space-y-2">
                  {col.links.map((link) => (
                    <li key={link.label}>
                      {link.category ? (
                        <Link
                          to={`/category/${link.category}`}
                          className="text-left text-slate-300 hover:text-white hover:translate-x-0.5 font-medium transition-all inline-block"
                        >
                          {link.label}
                        </Link>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleLinkClick(link)}
                          className="text-left text-slate-300 hover:text-white hover:translate-x-0.5 font-medium transition-all"
                        >
                          {link.label}
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}

            {/* Mail Us */}
            <div className="col-span-2 sm:col-span-1 lg:border-l lg:border-white/10 lg:pl-6">
              <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-3">
                MAIL US:
              </h4>
              <address className="not-italic text-slate-300 leading-relaxed text-[11px]">
                Flipkart Internet Private Limited,
                <br />
                Buildings Alyssa, Begonia &amp;
                <br />
                Clove Embassy Tech Village,
                <br />
                Outer Ring Road, Devarabeesanahalli Village,
                <br />
                Bengaluru, 560103, Karnataka, India
              </address>

              <p className="text-[11px] font-bold text-slate-400 mt-4 mb-2">SOCIAL:</p>
              <div className="flex flex-wrap items-center gap-2">
                {SOCIAL_BRANDS.map((net) => (
                  <button
                    key={net.name}
                    type="button"
                    aria-label={net.name}
                    title={net.name}
                    onClick={() => showToast(net.msg, 'info')}
                    style={{ background: net.bg }}
                    className="w-8 h-8 rounded-full border border-white/15 inline-flex items-center justify-center shadow-sm hover:scale-110 transition-transform"
                  >
                    {net.svg}
                  </button>
                ))}
              </div>
            </div>

            {/* Registered Office Address */}
            <div className="col-span-2 sm:col-span-2 lg:col-span-1">
              <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-3">
                REGISTERED OFFICE:
              </h4>
              <address className="not-italic text-slate-300 leading-relaxed text-[11px]">
                Flipkart Internet Private Limited,
                <br />
                Buildings Alyssa, Begonia &amp; Clove Embassy Tech Village,
                <br />
                Bengaluru, 560103, Karnataka
                <br />
                CIN : U51109KA2012PTC066107
                <br />
                Telephone:{' '}
                <span className="text-sky-400 font-semibold">044-45614700</span>
              </address>
            </div>
          </div>
        </div>

        {/* Bottom Utility Bar */}
        <div className="relative z-10 border-t border-white/10 bg-black/25">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 text-xs">
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2.5 text-slate-200 font-medium">
              <button
                type="button"
                onClick={() => showToast('Seller registration opens soon', 'info')}
                className="inline-flex items-center gap-1.5 hover:text-white"
              >
                <Briefcase className="w-3.5 h-3.5 text-[#FFE500]" aria-hidden="true" />
                <span>Become a Seller</span>
              </button>
              <button
                type="button"
                onClick={() => showToast('Promote your brand with Flipkart Ads', 'info')}
                className="inline-flex items-center gap-1.5 hover:text-white"
              >
                <Megaphone className="w-3.5 h-3.5 text-[#FFE500]" aria-hidden="true" />
                <span>Advertise</span>
              </button>
              <button
                type="button"
                onClick={() => showToast('Digital Gift Cards available soon', 'info')}
                className="inline-flex items-center gap-1.5 hover:text-white"
              >
                <Gift className="w-3.5 h-3.5 text-[#FFE500]" aria-hidden="true" />
                <span>Gift Cards</span>
              </button>
              <button
                type="button"
                onClick={() => showToast('24x7 Help Center ready to assist you', 'info')}
                className="inline-flex items-center gap-1.5 hover:text-white"
              >
                <HelpCircle className="w-3.5 h-3.5 text-[#FFE500]" aria-hidden="true" />
                <span>Help Center</span>
              </button>
              <span className="text-slate-400">© 2007-2026 Flipkart.com</span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#10B981] mr-0.5 shrink-0" aria-hidden="true" />
              {PAYMENT_LOGOS.map((logo) => (
                <span
                  key={logo.name}
                  title={logo.name}
                  className="h-7 px-2.5 rounded-md bg-white border border-slate-200/80 shadow-2xs inline-flex items-center justify-center"
                >
                  {logo.svg}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}

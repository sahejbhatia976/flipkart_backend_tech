import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  BadgeCheck,
  ChevronRight,
  Globe,
  IndianRupee,
  PackageCheck,
  Rocket,
  ShieldCheck,
  Store,
  TrendingUp,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { api } from '../lib/api';

const SELLER_BENEFITS = [
  {
    icon: Globe,
    title: 'Reach Pan-India Shoppers',
    desc: 'Instant storefront placement across 5 curated categories, seasonal festivals, and live search suggestions.',
  },
  {
    icon: IndianRupee,
    title: 'Fast 7-Day Settlements',
    desc: 'Transparent fee structure with automated settlement statements and zero hidden listing charges.',
  },
  {
    icon: PackageCheck,
    title: 'Doorstep Pick-Up Logistics',
    desc: 'Schedule courier handovers right from your city with live tracking built into every customer order.',
  },
  {
    icon: TrendingUp,
    title: 'Smart Dynamic Tools',
    desc: 'Get featured automatically in Flash Drops, Compare Studio tables, and Profile Fit Matcher recommendations.',
  },
];

const LAUNCH_STEPS = [
  { step: '01', title: 'Apply Online', desc: 'Share your store name, category, and contact info in under 2 minutes.' },
  { step: '02', title: 'Quick Verification', desc: 'Verify business email, phone, and optional GSTIN with our onboarding desk.' },
  { step: '03', title: 'List Catalog', desc: 'Upload studio photos, pricing, and specs to appear across search & categories.' },
  { step: '04', title: 'Start Selling', desc: 'Receive live orders, pack shipments, and track payouts effortlessly.' },
];

export function SellerPage() {
  const { activeFestival, user, showToast } = useStore();

  const [storeName, setStoreName] = useState('');
  const [ownerName, setOwnerName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState('');
  const [category, setCategory] = useState('smartphones');
  const [city, setCity] = useState('');
  const [gstin, setGstin] = useState('');
  const [businessNote, setBusinessNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [receipt, setReceipt] = useState(null);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await api.submitSellerApplication({
        storeName,
        ownerName,
        email,
        phone,
        category,
        city,
        gstin,
        businessNote,
      });
      setReceipt(res?.application);
      showToast(`Application received: ${res?.application?.referenceId}`, 'success');
    } catch (err) {
      setError(err.message || 'Could not submit application.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
      className="max-w-7xl mx-auto px-4 sm:px-6 py-5 space-y-6"
    >
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
        <Link to="/" className="hover:text-[var(--theme-primary)]">Home</Link>
        <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
        <span className="text-slate-900 font-bold">Become a Seller</span>
      </nav>

      {/* Festive Hero */}
      <section
        style={{ background: activeFestival.bentoBg }}
        className="rounded-3xl p-6 sm:p-10 text-white shadow-lg grid grid-cols-1 lg:grid-cols-12 gap-8 items-center"
      >
        <div className="lg:col-span-7 space-y-4">
          <span
            style={{ backgroundColor: activeFestival.accent, color: activeFestival.accentText }}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-wider"
          >
            <Store className="w-3.5 h-3.5" aria-hidden="true" />
            Seller Hub · Zero Registration Fee
          </span>
          <h1 className="font-display font-extrabold text-3xl sm:text-4xl leading-tight">
            Launch your storefront & reach buyers across India
          </h1>
          <p className="text-sm sm:text-base text-white/85 max-w-xl leading-relaxed">
            Plug your catalog into seasonal festival storefronts, instant UPI checkout, live Group Shopping rooms, and side-by-side product comparisons.
          </p>
          <div className="grid grid-cols-3 gap-3 max-w-md pt-2">
            {[
              { label: 'Onboarding', value: '₹0 Free' },
              { label: 'Payout Cycle', value: '7 Days' },
              { label: 'Support', value: '24/7 Desk' },
            ].map((s) => (
              <div key={s.label} className="rounded-xl bg-white/12 border border-white/15 px-3 py-2.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-white/70">{s.label}</p>
                <p className="font-display font-extrabold text-base mt-0.5">{s.value}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Onboarding Application Form */}
        <div className="lg:col-span-5 bg-white text-slate-900 rounded-2xl p-5 sm:p-6 shadow-2xl">
          {receipt ? (
            <div className="py-6 text-center space-y-3">
              <BadgeCheck className="w-12 h-12 text-emerald-600 mx-auto" aria-hidden="true" />
              <h2 className="font-display font-extrabold text-xl text-slate-900">
                Application Submitted!
              </h2>
              <p className="text-sm text-slate-600">
                Store <span className="font-bold text-slate-900">{receipt.storeName}</span> is now queued for onboarding review.
              </p>
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 font-mono font-bold text-sm">
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                {receipt.referenceId}
              </div>
              <p className="text-xs text-slate-500">
                Save this reference ID. Our team will reach out with verification steps.
              </p>
              <button
                type="button"
                onClick={() => {
                  setReceipt(null);
                  setStoreName('');
                  setPhone('');
                  setCity('');
                  setGstin('');
                  setBusinessNote('');
                }}
                style={{ backgroundColor: activeFestival.primary }}
                className="h-10 px-5 rounded-xl text-white text-xs font-bold hover:brightness-110"
              >
                Register Another Store
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <h2 className="font-display font-extrabold text-lg text-slate-900 flex items-center gap-2">
                  <Rocket className="w-5 h-5" style={{ color: activeFestival.primary }} aria-hidden="true" />
                  Start Selling Today
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Persisted directly to MongoDB — receive your seller ID instantly.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="seller-store" className="block text-[11px] font-bold text-slate-700 mb-1">
                    Store Name *
                  </label>
                  <input
                    id="seller-store"
                    required
                    value={storeName}
                    onChange={(e) => setStoreName(e.target.value)}
                    placeholder="e.g. Bharat Tech Hub"
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:border-[var(--theme-primary)] focus:outline-none text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="seller-owner" className="block text-[11px] font-bold text-slate-700 mb-1">
                    Owner Name *
                  </label>
                  <input
                    id="seller-owner"
                    required
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                    placeholder="Your full name"
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:border-[var(--theme-primary)] focus:outline-none text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="seller-email" className="block text-[11px] font-bold text-slate-700 mb-1">
                    Business Email *
                  </label>
                  <input
                    id="seller-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="store@domain.com"
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:border-[var(--theme-primary)] focus:outline-none text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="seller-phone" className="block text-[11px] font-bold text-slate-700 mb-1">
                    Phone Number *
                  </label>
                  <input
                    id="seller-phone"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:border-[var(--theme-primary)] focus:outline-none text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="seller-category" className="block text-[11px] font-bold text-slate-700 mb-1">
                    Primary Category *
                  </label>
                  <select
                    id="seller-category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full h-9 px-2.5 rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:border-[var(--theme-primary)] focus:outline-none text-sm font-medium"
                  >
                    <option value="smartphones">Smartphones & Electronics</option>
                    <option value="beauty">Beauty & Skincare</option>
                    <option value="fragrances">Fragrances & Gifting</option>
                    <option value="furniture">Furniture & Decor</option>
                    <option value="groceries">Groceries & Essentials</option>
                    <option value="other">Other Category</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="seller-city" className="block text-[11px] font-bold text-slate-700 mb-1">
                    City *
                  </label>
                  <input
                    id="seller-city"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="e.g. Bengaluru"
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:border-[var(--theme-primary)] focus:outline-none text-sm"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="seller-gstin" className="block text-[11px] font-bold text-slate-700 mb-1">
                  GSTIN (Optional)
                </label>
                <input
                  id="seller-gstin"
                  value={gstin}
                  onChange={(e) => setGstin(e.target.value.toUpperCase())}
                  placeholder="22AAAAA0000A1Z5"
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:border-[var(--theme-primary)] focus:outline-none text-sm font-mono uppercase"
                />
              </div>

              <div>
                <label htmlFor="seller-note" className="block text-[11px] font-bold text-slate-700 mb-1">
                  About Your Catalog (Optional)
                </label>
                <textarea
                  id="seller-note"
                  rows={2}
                  value={businessNote}
                  onChange={(e) => setBusinessNote(e.target.value)}
                  placeholder="Number of SKUs, brand story, or warehouse locations..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:border-[var(--theme-primary)] focus:outline-none text-sm resize-none"
                />
              </div>

              {error && <p className="text-xs font-semibold text-rose-600">{error}</p>}

              <button
                type="submit"
                disabled={submitting}
                style={{ backgroundColor: activeFestival.primary }}
                className="w-full h-11 rounded-xl text-white text-sm font-extrabold shadow-md hover:brightness-110 disabled:opacity-60 transition-all"
              >
                {submitting ? 'Submitting Application...' : 'Submit Seller Application'}
              </button>
            </form>
          )}
        </div>
      </section>

      {/* Benefits Grid */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {SELLER_BENEFITS.map(({ icon: Icon, title, desc }) => (
          <div
            key={title}
            className="bg-white/95 rounded-2xl border border-slate-200/90 p-5 shadow-xs space-y-2.5"
          >
            <span
              style={{ backgroundColor: activeFestival.surfaceTint, color: activeFestival.primary }}
              className="w-10 h-10 rounded-xl inline-flex items-center justify-center"
            >
              <Icon className="w-5 h-5" aria-hidden="true" />
            </span>
            <h3 className="font-display font-bold text-base text-slate-900">{title}</h3>
            <p className="text-xs text-slate-600 leading-relaxed">{desc}</p>
          </div>
        ))}
      </section>

      {/* 4-Step Launch Roadmap */}
      <section className="bg-white/95 rounded-2xl border border-slate-200/90 p-6 shadow-xs">
        <h2 className="font-display font-bold text-xl text-slate-900 mb-5">
          4 Simple Steps to Go Live
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {LAUNCH_STEPS.map((s) => (
            <div key={s.step} className="space-y-1.5">
              <span
                style={{ color: activeFestival.primary }}
                className="font-display font-black text-2xl opacity-90"
              >
                {s.step}
              </span>
              <h3 className="font-bold text-sm text-slate-900">{s.title}</h3>
              <p className="text-xs text-slate-600 leading-relaxed">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>
    </motion.div>
  );
}

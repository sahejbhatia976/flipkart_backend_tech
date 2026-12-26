import { useMemo, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  Search,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { api } from '../lib/api';
import { FAQ_ITEMS, INFO_NAV_GROUPS, INFO_PAGES } from '../data/infoPages';
import { formatCategoryLabel } from '../lib/format';

export function InfoPage() {
  const { slug } = useParams();
  const { activeFestival, categories, user, showToast } = useStore();
  const page = INFO_PAGES[slug];

  const [faqQuery, setFaqQuery] = useState('');
  const [openFaqIdx, setOpenFaqIdx] = useState(0);

  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [ticketReceipt, setTicketReceipt] = useState(null);
  const [formError, setFormError] = useState('');

  const filteredFaqs = useMemo(() => {
    const q = faqQuery.trim().toLowerCase();
    if (!q) return FAQ_ITEMS;
    return FAQ_ITEMS.filter(
      (item) =>
        item.q.toLowerCase().includes(q) ||
        item.a.toLowerCase().includes(q) ||
        item.topic.toLowerCase().includes(q)
    );
  }, [faqQuery]);

  if (!page) {
    return <Navigate to="/info/about-us" replace />;
  }

  async function handleContactSubmit(e) {
    e.preventDefault();
    setFormError('');
    setSubmitting(true);
    try {
      const res = await api.submitSupportTicket({
        name,
        email,
        topic: 'Contact Us Inquiry',
        message,
      });
      setTicketReceipt(res?.ticket);
      setMessage('');
      showToast(`Inquiry submitted (${res?.ticket?.ticketId})`, 'success');
    } catch (err) {
      setFormError(err.message || 'Could not send message.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
      className="max-w-7xl mx-auto px-4 sm:px-6 py-5 space-y-5"
    >
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-slate-500">
        <Link to="/" className="hover:text-[var(--theme-primary)]">Home</Link>
        <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
        <span>{page.group}</span>
        <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
        <span className="text-slate-900 font-bold">{page.title}</span>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Sidebar Directory */}
        <aside className="lg:col-span-3 bg-white/95 rounded-2xl border border-slate-200/90 p-4 shadow-xs space-y-4 lg:sticky lg:top-32">
          {INFO_NAV_GROUPS.map((group) => (
            <div key={group.heading}>
              <h3 className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 px-2.5 mb-1.5">
                {group.heading}
              </h3>
              <ul className="space-y-0.5">
                {group.items.map((item) => {
                  const active = item.slug === slug;
                  return (
                    <li key={item.to}>
                      <Link
                        to={item.to}
                        style={
                          active
                            ? { backgroundColor: activeFestival.surfaceTint, color: activeFestival.primary }
                            : undefined
                        }
                        className={`block px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                          active ? 'font-bold' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                        }`}
                      >
                        {item.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </aside>

        {/* Main Content */}
        <article className="lg:col-span-9 space-y-5 min-w-0">
          {/* Hero Card */}
          <header
            style={{ background: activeFestival.bentoBg }}
            className="rounded-2xl p-6 sm:p-8 text-white shadow-md relative overflow-hidden"
          >
            <div className="relative z-10 max-w-2xl">
              <div className="flex flex-wrap items-center gap-2 mb-3">
                <span
                  style={{ backgroundColor: activeFestival.accent, color: activeFestival.accentText }}
                  className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider"
                >
                  {page.group}
                </span>
                {page.updated && (
                  <span className="text-[11px] font-medium text-white/80">{page.updated}</span>
                )}
              </div>
              <h1 className="font-display font-extrabold text-2xl sm:text-3xl leading-tight">
                {page.title}
              </h1>
              <p className="text-sm text-white/85 mt-2 leading-relaxed">{page.subtitle}</p>
            </div>

            {Array.isArray(page.highlights) && page.highlights.length > 0 && (
              <div className="relative z-10 grid grid-cols-1 sm:grid-cols-3 gap-3 mt-6">
                {page.highlights.map((h) => (
                  <div
                    key={h.label}
                    className="rounded-xl bg-white/12 border border-white/15 backdrop-blur-xs px-4 py-3"
                  >
                    <p className="text-[10px] uppercase tracking-wider font-bold text-white/70">
                      {h.label}
                    </p>
                    <p className="font-display font-bold text-sm sm:text-base mt-0.5">{h.value}</p>
                  </div>
                ))}
              </div>
            )}
          </header>

          {/* Editorial Sections */}
          {page.sections.map((section) => (
            <section
              key={section.heading}
              className="bg-white/95 rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-xs space-y-3"
            >
              <h2 className="font-display font-bold text-lg text-slate-900">{section.heading}</h2>
              {section.body && (
                <p className="text-sm text-slate-600 leading-relaxed">{section.body}</p>
              )}
              {Array.isArray(section.bullets) && (
                <ul className="space-y-2">
                  {section.bullets.map((b) => (
                    <li key={b} className="flex items-start gap-2.5 text-sm text-slate-700">
                      <CheckCircle2
                        className="w-4 h-4 mt-0.5 shrink-0"
                        style={{ color: activeFestival.primary }}
                        aria-hidden="true"
                      />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}

          {/* Embedded Contact Us Form */}
          {page.embedSupportForm && (
            <section className="bg-white/95 rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-xs">
              {ticketReceipt ? (
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-5 text-center space-y-2">
                  <ShieldCheck className="w-9 h-9 text-emerald-600 mx-auto" aria-hidden="true" />
                  <h3 className="font-display font-bold text-base text-emerald-900">
                    Inquiry Received — Ticket {ticketReceipt.ticketId}
                  </h3>
                  <p className="text-xs text-emerald-700">
                    Our 24/7 concierge team has logged your message and will respond to your email shortly.
                  </p>
                  <button
                    type="button"
                    onClick={() => setTicketReceipt(null)}
                    className="mt-2 h-9 px-4 rounded-lg bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700"
                  >
                    Send Another Message
                  </button>
                </div>
              ) : (
                <form onSubmit={handleContactSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="info-contact-name" className="block text-xs font-bold text-slate-700 mb-1">
                        Full Name *
                      </label>
                      <input
                        id="info-contact-name"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Your name"
                        className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:border-[var(--theme-primary)] focus:outline-none text-sm"
                      />
                    </div>
                    <div>
                      <label htmlFor="info-contact-email" className="block text-xs font-bold text-slate-700 mb-1">
                        Email Address *
                      </label>
                      <input
                        id="info-contact-email"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:border-[var(--theme-primary)] focus:outline-none text-sm"
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="info-contact-msg" className="block text-xs font-bold text-slate-700 mb-1">
                      Message *
                    </label>
                    <textarea
                      id="info-contact-msg"
                      required
                      minLength={10}
                      rows={4}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="How can our team help you?"
                      className="w-full px-3 py-2.5 rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:border-[var(--theme-primary)] focus:outline-none text-sm resize-y"
                    />
                  </div>
                  {formError && <p className="text-xs font-semibold text-rose-600">{formError}</p>}
                  <button
                    type="submit"
                    disabled={submitting}
                    style={{ backgroundColor: activeFestival.primary }}
                    className="h-10 px-5 rounded-lg text-white text-sm font-bold inline-flex items-center gap-2 hover:brightness-110 disabled:opacity-60"
                  >
                    <Send className="w-4 h-4" aria-hidden="true" />
                    {submitting ? 'Sending...' : 'Send Inquiry'}
                  </button>
                </form>
              )}
            </section>
          )}

          {/* Embedded Searchable FAQ */}
          {page.embedFaq && (
            <section className="bg-white/95 rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-xs space-y-4">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
                <input
                  type="search"
                  value={faqQuery}
                  onChange={(e) => setFaqQuery(e.target.value)}
                  placeholder="Search FAQs (orders, payments, returns, fit matcher...)"
                  className="w-full h-10 pl-10 pr-4 rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:border-[var(--theme-primary)] focus:outline-none text-sm"
                />
              </div>
              <div className="divide-y divide-slate-200/80">
                {filteredFaqs.map((item, idx) => {
                  const open = openFaqIdx === idx;
                  return (
                    <div key={item.q} className="py-3">
                      <button
                        type="button"
                        onClick={() => setOpenFaqIdx(open ? -1 : idx)}
                        className="w-full flex items-center justify-between gap-3 text-left"
                      >
                        <div>
                          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            {item.topic}
                          </span>
                          <p className="text-sm font-bold text-slate-900">{item.q}</p>
                        </div>
                        <ChevronDown
                          className={`w-4 h-4 text-slate-500 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`}
                          aria-hidden="true"
                        />
                      </button>
                      {open && (
                        <p className="text-sm text-slate-600 leading-relaxed mt-2 pr-6">{item.a}</p>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Embedded Live Sitemap */}
          {page.embedSitemap && (
            <section className="bg-white/95 rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-xs space-y-6">
              <div>
                <h2 className="font-display font-bold text-base text-slate-900 mb-3">
                  Storefront & Signature Features
                </h2>
                <div className="flex flex-wrap gap-2">
                  {[
                    { label: 'Home', to: '/' },
                    { label: 'All Products', to: '/category/all' },
                    { label: 'Top Deals', to: '/category/deals' },
                    { label: 'Top Rated', to: '/category/top-rated' },
                    { label: 'Real-Time Group Shopping', to: '/group' },
                    { label: 'Profile Fit Matcher', to: '/fit-matcher' },
                    { label: 'Product Comparison Studio', to: '/compare' },
                    { label: 'Become a Seller', to: '/sell' },
                    { label: '24/7 Customer Support', to: '/support' },
                    ...(categories || []).map((c) => ({
                      label: formatCategoryLabel(c),
                      to: `/category/${c}`,
                    })),
                  ].map((lnk) => (
                    <Link
                      key={lnk.to}
                      to={lnk.to}
                      style={{ backgroundColor: activeFestival.surfaceTint, color: activeFestival.primary }}
                      className="px-3.5 py-2 rounded-xl text-xs font-bold hover:brightness-95 transition-all"
                    >
                      {lnk.label}
                    </Link>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 pt-2 border-t border-slate-100">
                {INFO_NAV_GROUPS.map((g) => (
                  <div key={g.heading}>
                    <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 mb-2">
                      {g.heading}
                    </h3>
                    <ul className="space-y-1.5 text-sm">
                      {g.items.map((it) => (
                        <li key={it.to}>
                          <Link
                            to={it.to}
                            className="text-slate-700 hover:text-[var(--theme-primary)] font-medium"
                          >
                            {it.label} →
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Bottom CTAs */}
          {(page.cta || page.externalLink) && (
            <div className="flex flex-wrap items-center gap-3">
              {page.cta && (
                <Link
                  to={page.cta.to}
                  style={{ backgroundColor: activeFestival.primary }}
                  className="h-10 px-5 rounded-xl text-white text-sm font-bold inline-flex items-center gap-2 shadow-sm hover:brightness-110 transition-all"
                >
                  <span>{page.cta.label}</span>
                  <ChevronRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              )}
              {page.externalLink && (
                <a
                  href={page.externalLink.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-10 px-5 rounded-xl bg-white border border-slate-200 text-slate-800 text-sm font-bold inline-flex items-center gap-2 hover:bg-slate-50 transition-colors"
                >
                  <span>{page.externalLink.label}</span>
                  <ExternalLink className="w-4 h-4" aria-hidden="true" />
                </a>
              )}
            </div>
          )}
        </article>
      </div>
    </motion.div>
  );
}

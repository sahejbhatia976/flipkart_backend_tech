import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  CreditCard,
  Headphones,
  Package,
  RotateCcw,
  Search,
  Send,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { api } from '../lib/api';
import { FAQ_ITEMS } from '../data/infoPages';

const QUICK_TOPICS = [
  { icon: Package, label: 'Orders & Tracking', topic: 'Orders & Tracking', desc: 'Delivery ETAs & cancellations' },
  { icon: RotateCcw, label: 'Returns & Refunds', topic: 'Returns & Refunds', desc: '7-day replacements & payouts' },
  { icon: CreditCard, label: 'Payments & UPI', topic: 'Payments & UPI', desc: 'Cards, NetBanking & COD help' },
  { icon: Users, label: 'Group Cart & Features', topic: 'Group Cart & Features', desc: 'Invite links, Fit Matcher & Compare' },
];

export function SupportPage() {
  const { activeFestival, user, showToast } = useStore();

  const [faqQuery, setFaqQuery] = useState('');
  const [openFaqIdx, setOpenFaqIdx] = useState(0);

  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [orderId, setOrderId] = useState('');
  const [topic, setTopic] = useState('Orders & Tracking');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [ticket, setTicket] = useState(null);

  const filteredFaqs = useMemo(() => {
    const q = faqQuery.trim().toLowerCase();
    if (!q) return FAQ_ITEMS;
    return FAQ_ITEMS.filter(
      (i) =>
        i.q.toLowerCase().includes(q) ||
        i.a.toLowerCase().includes(q) ||
        i.topic.toLowerCase().includes(q)
    );
  }, [faqQuery]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await api.submitSupportTicket({
        name,
        email,
        orderId,
        topic,
        message,
      });
      setTicket(res?.ticket);
      setMessage('');
      setOrderId('');
      showToast(`Support ticket created: ${res?.ticket?.ticketId}`, 'success');
    } catch (err) {
      setError(err.message || 'Could not submit support ticket.');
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
        <span className="text-slate-900 font-bold">24/7 Customer Support</span>
      </nav>

      {/* Hero Banner */}
      <section
        style={{ background: activeFestival.bentoBg }}
        className="rounded-3xl p-6 sm:p-9 text-white shadow-lg flex flex-col lg:flex-row lg:items-center justify-between gap-6"
      >
        <div className="max-w-2xl space-y-3">
          <span
            style={{ backgroundColor: activeFestival.accent, color: activeFestival.accentText }}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-wider"
          >
            <Headphones className="w-3.5 h-3.5" aria-hidden="true" />
            24×7 Customer Care
          </span>
          <h1 className="font-display font-extrabold text-3xl sm:text-4xl leading-tight">
            How can we help you today?
          </h1>
          <p className="text-sm sm:text-base text-white/85">
            Search instant answers below or raise a live support ticket saved straight to our help desk with a trackable Ticket ID.
          </p>
        </div>

        <div className="flex flex-wrap lg:flex-col gap-3 shrink-0">
          <div className="rounded-xl bg-white/12 border border-white/15 px-4 py-3 flex items-center gap-2.5">
            <Clock className="w-4 h-4 shrink-0" style={{ color: activeFestival.accent }} aria-hidden="true" />
            <div>
              <p className="text-[10px] uppercase tracking-wider font-bold text-white/70">Avg Reply</p>
              <p className="font-display font-bold text-sm">Under 2 Hours</p>
            </div>
          </div>
          <div className="rounded-xl bg-white/12 border border-white/15 px-4 py-3 flex items-center gap-2.5">
            <ShieldCheck className="w-4 h-4 shrink-0" style={{ color: activeFestival.accent }} aria-hidden="true" />
            <div>
              <p className="text-[10px] uppercase tracking-wider font-bold text-white/70">Desk Phone</p>
              <p className="font-display font-bold text-sm">044-45614700</p>
            </div>
          </div>
        </div>
      </section>

      {/* Quick Topic Selector Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {QUICK_TOPICS.map(({ icon: Icon, label, topic: topicValue, desc }) => {
          const active = topic === topicValue;
          return (
            <button
              key={label}
              type="button"
              onClick={() => {
                setTopic(topicValue);
                document.getElementById('support-ticket-form')?.scrollIntoView({ behavior: 'smooth' });
              }}
              style={active ? { borderColor: activeFestival.primary } : undefined}
              className="text-left bg-white/95 rounded-2xl border-2 border-slate-200/90 hover:shadow-md p-4 transition-all space-y-2"
            >
              <span
                style={{ backgroundColor: activeFestival.surfaceTint, color: activeFestival.primary }}
                className="w-10 h-10 rounded-xl inline-flex items-center justify-center"
              >
                <Icon className="w-5 h-5" aria-hidden="true" />
              </span>
              <p className="font-display font-bold text-sm text-slate-900">{label}</p>
              <p className="text-xs text-slate-500">{desc}</p>
            </button>
          );
        })}
      </section>

      {/* FAQ + Live Support Ticket Form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-6 bg-white/95 rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-xs space-y-4">
          <h2 className="font-display font-bold text-lg text-slate-900">Instant Help & FAQs</h2>
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              type="search"
              value={faqQuery}
              onChange={(e) => setFaqQuery(e.target.value)}
              placeholder="Search answers (tracking, UPI, returns, sellers...)"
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
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed mt-2 pr-4">
                      {item.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        <section
          id="support-ticket-form"
          className="lg:col-span-6 bg-white/95 rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-xs"
        >
          {ticket ? (
            <div className="py-8 text-center space-y-3">
              <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" aria-hidden="true" />
              <h2 className="font-display font-extrabold text-xl text-slate-900">
                Support Ticket Created
              </h2>
              <p className="text-sm text-slate-600">
                Topic: <span className="font-bold text-slate-900">{ticket.topic}</span>
              </p>
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 font-mono font-bold text-sm">
                {ticket.ticketId}
              </div>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Keep this Ticket ID for reference. Our 24/7 support desk reviews open tickets continuously.
              </p>
              <button
                type="button"
                onClick={() => setTicket(null)}
                style={{ backgroundColor: activeFestival.primary }}
                className="h-10 px-5 rounded-xl text-white text-xs font-bold hover:brightness-110"
              >
                Create Another Ticket
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <h2 className="font-display font-bold text-lg text-slate-900">
                  Raise a 24/7 Support Ticket
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Need personal help? Submit details below and get an instant Ticket ID.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label htmlFor="sup-name" className="block text-xs font-bold text-slate-700 mb-1">
                    Full Name *
                  </label>
                  <input
                    id="sup-name"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name"
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:border-[var(--theme-primary)] focus:outline-none text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="sup-email" className="block text-xs font-bold text-slate-700 mb-1">
                    Email ID *
                  </label>
                  <input
                    id="sup-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:border-[var(--theme-primary)] focus:outline-none text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label htmlFor="sup-topic" className="block text-xs font-bold text-slate-700 mb-1">
                    Issue Category *
                  </label>
                  <select
                    id="sup-topic"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    className="w-full h-10 px-2.5 rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:border-[var(--theme-primary)] focus:outline-none text-sm font-medium"
                  >
                    <option value="Orders & Tracking">Orders & Tracking</option>
                    <option value="Returns & Refunds">Returns & Refunds</option>
                    <option value="Payments & UPI">Payments & UPI</option>
                    <option value="Group Cart & Features">Group Cart & Features</option>
                    <option value="Seller Inquiry">Seller Inquiry</option>
                    <option value="Security Concern">Security Concern</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="sup-order" className="block text-xs font-bold text-slate-700 mb-1">
                    Order ID (Optional)
                  </label>
                  <input
                    id="sup-order"
                    value={orderId}
                    onChange={(e) => setOrderId(e.target.value)}
                    placeholder="e.g. 6769a..."
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:border-[var(--theme-primary)] focus:outline-none text-sm font-mono"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="sup-msg" className="block text-xs font-bold text-slate-700 mb-1">
                  Describe Your Issue *
                </label>
                <textarea
                  id="sup-msg"
                  required
                  minLength={10}
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Share details so we can resolve this quickly..."
                  className="w-full px-3 py-2.5 rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:border-[var(--theme-primary)] focus:outline-none text-sm resize-y"
                />
              </div>

              {error && <p className="text-xs font-semibold text-rose-600">{error}</p>}

              <button
                type="submit"
                disabled={submitting}
                style={{ backgroundColor: activeFestival.primary }}
                className="w-full h-11 rounded-xl text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 shadow-md hover:brightness-110 disabled:opacity-60 transition-all"
              >
                <Send className="w-4 h-4" aria-hidden="true" />
                {submitting ? 'Submitting Ticket...' : 'Submit Support Ticket'}
              </button>
            </form>
          )}
        </section>
      </div>
    </motion.div>
  );
}

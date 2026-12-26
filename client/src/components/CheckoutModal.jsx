import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Banknote,
  Building2,
  CheckCircle2,
  CreditCard,
  Lock,
  MapPin,
  ShieldCheck,
  Smartphone,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { api } from '../lib/api';

const PAYMENT_OPTIONS = [
  {
    id: 'upi',
    label: 'UPI',
    subtitle: 'Google Pay, PhonePe, Paytm or any UPI ID',
    icon: Smartphone,
  },
  {
    id: 'card',
    label: 'Credit / Debit Card',
    subtitle: 'Visa, Mastercard, RuPay & Maestro',
    icon: CreditCard,
  },
  {
    id: 'netbanking',
    label: 'Net Banking',
    subtitle: 'SBI, HDFC, ICICI, Axis, Kotak & more',
    icon: Building2,
  },
  {
    id: 'cod',
    label: 'Cash on Delivery',
    subtitle: 'Pay by cash or QR at your doorstep',
    icon: Banknote,
  },
];

const BANKS = [
  'HDFC Bank',
  'State Bank of India (SBI)',
  'ICICI Bank',
  'Axis Bank',
  'Kotak Mahindra Bank',
  'Punjab National Bank',
];

function formatCardNumber(raw) {
  return raw
    .replace(/\D/g, '')
    .slice(0, 16)
    .replace(/(\d{4})(?=\d)/g, '$1 ');
}

function formatExpiry(raw) {
  const digits = raw.replace(/\D/g, '').slice(0, 4);
  if (digits.length >= 3) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return digits;
}

export function CheckoutModal({ open, items, totalAmount, onClose, onOrderComplete }) {
  const { token, user, clearLocalCartAfterOrder, showToast, formatPrice, activeFestival } = useStore();
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [street, setStreet] = useState('');
  const [city, setCity] = useState('');
  const [postalCode, setPostalCode] = useState('');

  const [paymentMethod, setPaymentMethod] = useState('upi');
  const [upiId, setUpiId] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [bankName, setBankName] = useState(BANKS[0]);

  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Sync user name & clear stale errors whenever the checkout portal opens
  useEffect(() => {
    if (!open) return;
    setError('');
    setFullName((prev) => prev || user?.name || '');
  }, [open, user]);

  // Prevent background scroll & close on Escape
  useEffect(() => {
    if (!open) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  const totalQty = items.reduce((s, i) => s + i.quantity, 0);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (!token) {
      setError('Please sign in to place your order.');
      return;
    }

    if (phone.replace(/\D/g, '').length < 10) {
      setError('Please enter a valid 10-digit phone number.');
      return;
    }

    if (!/^\d{5,6}$/.test(postalCode.trim())) {
      setError('Please enter a valid 5 or 6 digit postal code.');
      return;
    }

    const paymentDetails = {};
    if (paymentMethod === 'upi') {
      const cleanedUpi = upiId.trim();
      if (!cleanedUpi || !cleanedUpi.includes('@')) {
        setError('Please enter a valid UPI ID (for example: sahej@okhdfcbank).');
        return;
      }
      paymentDetails.upiId = cleanedUpi;
    } else if (paymentMethod === 'card') {
      const digits = cardNumber.replace(/\D/g, '');
      if (digits.length < 12) {
        setError('Please enter a valid card number.');
        return;
      }
      if (!/^\d{2}\/\d{2}$/.test(cardExpiry)) {
        setError('Please enter card expiry as MM/YY.');
        return;
      }
      if (!/^\d{3,4}$/.test(cardCvv)) {
        setError('Please enter a valid 3 or 4 digit CVV.');
        return;
      }
      // Never send raw PAN/CVV — only last 4 digits are sent for order summary
      paymentDetails.cardLast4 = digits.slice(-4);
    } else if (paymentMethod === 'netbanking') {
      paymentDetails.bankName = bankName;
    }

    setSubmitting(true);
    try {
      const payload = {
        items: items.map((i) => ({
          productId: i.product._id,
          title: i.product.title,
          price: i.unitPrice,
          quantity: i.quantity,
          thumbnail: i.product.thumbnail || '',
        })),
        shippingAddress: {
          fullName: fullName.trim(),
          phone: phone.trim(),
          street: street.trim(),
          city: city.trim(),
          postalCode: postalCode.trim(),
        },
        paymentMethod,
        paymentDetails,
      };
      const res = await api.placeOrder(token, payload);
      clearLocalCartAfterOrder();
      showToast(
        paymentMethod === 'cod'
          ? 'Order placed! Pay on delivery.'
          : 'Payment confirmed & order placed!'
      );
      onOrderComplete(res.data);
      onClose();
    } catch (err) {
      setError(err.message || 'Could not place order. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[100] bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkout-modal-title"
    >
      <div
        className="bg-white rounded-2xl max-w-2xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Sticky Header */}
        <div
          style={{ background: 'linear-gradient(135deg, var(--theme-primary), var(--theme-secondary))' }}
          className="px-5 sm:px-6 py-4 text-white flex items-center justify-between shrink-0"
        >
          <div className="flex items-center gap-2.5">
            <MapPin className="w-5 h-5" style={{ color: activeFestival.accent }} aria-hidden="true" />
            <div>
              <h2 id="checkout-modal-title" className="font-display font-bold text-lg leading-tight">
                Delivery &amp; Payment Checkout
              </h2>
              <p className="text-[11px] text-white/80">
                {totalQty} {totalQty === 1 ? 'item' : 'items'} · Server-verified {activeFestival.shortName} pricing
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close checkout"
            className="w-9 h-9 rounded-lg text-white/85 hover:text-white hover:bg-white/15 inline-flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form id="checkout-portal-form" onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
          {error && (
            <div
              role="alert"
              className="rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold px-4 py-3"
            >
              {error}
            </div>
          )}

          {/* Compact Items Summary */}
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-2">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
              Order Summary ({totalQty} {totalQty === 1 ? 'item' : 'items'})
            </p>
            <div className="max-h-32 overflow-y-auto divide-y divide-slate-200/70 pr-1">
              {items.map((item) => (
                <div key={item.product._id} className="py-2 first:pt-0 last:pb-0 flex items-center gap-3 text-xs">
                  <img
                    src={item.product.thumbnail || item.product.images?.[0]}
                    alt={item.product.title}
                    loading="lazy"
                    decoding="async"
                    className="w-10 h-10 rounded-lg bg-white border border-slate-200 object-contain p-1 shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-slate-800 truncate">{item.product.title}</p>
                    <p className="text-slate-500">Qty: {item.quantity}</p>
                  </div>
                  <span className="font-display font-bold text-slate-900 shrink-0">
                    {formatPrice(item.unitPrice * item.quantity)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Step 1: Delivery Address */}
          <div className="space-y-3">
            <h3 className="font-display font-bold text-sm text-slate-900 flex items-center gap-2">
              <span
                style={{ backgroundColor: activeFestival.primary }}
                className="w-5 h-5 rounded-full text-white text-[11px] font-extrabold inline-flex items-center justify-center"
              >
                1
              </span>
              Delivery Address
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="ship-name" className="block text-xs font-bold text-slate-700 mb-1">
                  Full Name
                </label>
                <input
                  id="ship-name"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Sahej Bhatia"
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm text-slate-900 focus:border-[var(--theme-primary)] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="ship-phone" className="block text-xs font-bold text-slate-700 mb-1">
                  Phone Number
                </label>
                <input
                  id="ship-phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm text-slate-900 focus:border-[var(--theme-primary)] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="ship-street" className="block text-xs font-bold text-slate-700 mb-1">
                Street Address
              </label>
              <input
                id="ship-street"
                type="text"
                required
                value={street}
                onChange={(e) => setStreet(e.target.value)}
                placeholder="House / Flat, Street, Landmark"
                className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm text-slate-900 focus:border-[var(--theme-primary)] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="ship-city" className="block text-xs font-bold text-slate-700 mb-1">
                  City
                </label>
                <input
                  id="ship-city"
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="New Delhi"
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm text-slate-900 focus:border-[var(--theme-primary)] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="ship-pin" className="block text-xs font-bold text-slate-700 mb-1">
                  Postal Code (Pincode)
                </label>
                <input
                  id="ship-pin"
                  type="text"
                  required
                  maxLength={6}
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value)}
                  placeholder="110001"
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm text-slate-900 focus:border-[var(--theme-primary)] focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Step 2: Payment Method Choice */}
          <div className="space-y-3 pt-2 border-t border-slate-100">
            <h3 className="font-display font-bold text-sm text-slate-900 flex items-center gap-2">
              <span
                style={{ backgroundColor: activeFestival.primary }}
                className="w-5 h-5 rounded-full text-white text-[11px] font-extrabold inline-flex items-center justify-center"
              >
                2
              </span>
              Select Payment Method
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {PAYMENT_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const active = paymentMethod === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setPaymentMethod(opt.id);
                      setError('');
                    }}
                    aria-pressed={active}
                    style={
                      active
                        ? {
                            borderColor: 'var(--theme-primary)',
                            backgroundColor: 'var(--theme-surface-tint)',
                          }
                        : undefined
                    }
                    className={`p-3 rounded-xl border-2 text-left flex items-start gap-3 transition-all ${
                      active ? 'shadow-xs' : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <span
                      style={
                        active
                          ? { backgroundColor: 'var(--theme-primary)', color: '#fff' }
                          : undefined
                      }
                      className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                        active ? '' : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      <Icon className="w-4 h-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-slate-900">{opt.label}</p>
                      <p className="text-[11px] text-slate-500 leading-tight mt-0.5">{opt.subtitle}</p>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Dynamic Payment Inputs */}
            {paymentMethod === 'upi' && (
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-1.5">
                <label htmlFor="pay-upi" className="block text-xs font-bold text-slate-700">
                  Enter UPI ID
                </label>
                <input
                  id="pay-upi"
                  type="text"
                  required
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  placeholder="yourname@okhdfcbank"
                  className="w-full h-10 px-3 rounded-lg bg-white border border-slate-300 text-sm focus:border-[var(--theme-primary)] focus:outline-none"
                />
                <p className="text-[11px] text-slate-500">
                  Supports Google Pay, PhonePe, Paytm, BHIM &amp; Amazon Pay UPI.
                </p>
              </div>
            )}

            {paymentMethod === 'card' && (
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-3">
                <div>
                  <label htmlFor="pay-card" className="block text-xs font-bold text-slate-700 mb-1">
                    Card Number (demo simulation — only last 4 digits saved)
                  </label>
                  <input
                    id="pay-card"
                    type="text"
                    inputMode="numeric"
                    required
                    value={cardNumber}
                    onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
                    placeholder="4532 8910 2345 4242"
                    className="w-full h-10 px-3 rounded-lg bg-white border border-slate-300 text-sm font-mono focus:border-[var(--theme-primary)] focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="pay-exp" className="block text-xs font-bold text-slate-700 mb-1">
                      Expiry (MM/YY)
                    </label>
                    <input
                      id="pay-exp"
                      type="text"
                      inputMode="numeric"
                      required
                      value={cardExpiry}
                      onChange={(e) => setCardExpiry(formatExpiry(e.target.value))}
                      placeholder="08/29"
                      className="w-full h-10 px-3 rounded-lg bg-white border border-slate-300 text-sm font-mono focus:border-[var(--theme-primary)] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="pay-cvv" className="block text-xs font-bold text-slate-700 mb-1">
                      CVV
                    </label>
                    <input
                      id="pay-cvv"
                      type="password"
                      inputMode="numeric"
                      maxLength={4}
                      required
                      value={cardCvv}
                      onChange={(e) => setCardCvv(e.target.value.replace(/\D/g, '').slice(0, 4))}
                      placeholder="•••"
                      className="w-full h-10 px-3 rounded-lg bg-white border border-slate-300 text-sm font-mono focus:border-[var(--theme-primary)] focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            )}

            {paymentMethod === 'netbanking' && (
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-1.5">
                <label htmlFor="pay-bank" className="block text-xs font-bold text-slate-700">
                  Choose Your Bank
                </label>
                <select
                  id="pay-bank"
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg bg-white border border-slate-300 text-sm font-semibold text-slate-800 focus:border-[var(--theme-primary)] focus:outline-none"
                >
                  {BANKS.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {paymentMethod === 'cod' && (
              <div className="rounded-xl bg-emerald-50/70 border border-emerald-200 p-3.5 text-xs text-emerald-900 font-medium flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#059669] shrink-0" aria-hidden="true" />
                <span>Pay with cash or UPI QR scan directly to the delivery partner. Zero extra COD fee.</span>
              </div>
            )}
          </div>
        </form>

        {/* Sticky Footer Action */}
        <div className="px-5 sm:px-6 py-4 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
          <div>
            <p className="text-[11px] text-slate-500 font-semibold flex items-center gap-1">
              <Lock className="w-3 h-3 text-[#059669]" aria-hidden="true" />
              Total Payable ({paymentMethod.toUpperCase()})
            </p>
            <p className="font-display font-extrabold text-xl text-slate-900">
              {formatPrice(totalAmount)}
            </p>
          </div>

          <button
            type="submit"
            form="checkout-portal-form"
            disabled={submitting}
            style={{ backgroundColor: activeFestival.ctaBg }}
            className="h-11 px-6 rounded-xl hover:brightness-110 disabled:opacity-60 text-white font-bold text-sm inline-flex items-center justify-center gap-2 shadow-sm transition-all"
          >
            <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
            {submitting
              ? 'Processing...'
              : paymentMethod === 'cod'
                ? 'Place COD Order'
                : `Pay & Place Order`}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

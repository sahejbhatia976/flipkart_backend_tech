import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Banknote,
  Building2,
  CheckCircle2,
  CreditCard,
  Package,
  RefreshCw,
  Smartphone,
  X,
  XCircle,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { api } from '../lib/api';

const TRACK_STEPS = ['placed', 'processing', 'shipped', 'delivered'];

function getPaymentSummary(order) {
  const method = order.paymentMethod || 'cod';
  const details = order.paymentDetails || {};
  if (method === 'upi') {
    return {
      icon: Smartphone,
      label: details.upiId ? `UPI (${details.upiId})` : 'UPI',
    };
  }
  if (method === 'card') {
    return {
      icon: CreditCard,
      label: details.cardLast4 ? `Card •••• ${details.cardLast4}` : 'Card',
    };
  }
  if (method === 'netbanking') {
    return {
      icon: Building2,
      label: details.bankName ? `Net Banking (${details.bankName})` : 'Net Banking',
    };
  }
  return { icon: Banknote, label: 'Cash on Delivery' };
}

export function OrdersModal({ open, onClose }) {
  const { token, formatPrice, showToast, activeFestival } = useStore();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [cancellingId, setCancellingId] = useState('');

  const loadOrders = useCallback(async () => {
    if (!token) {
      setOrders([]);
      setError('Please sign in to view your orders.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await api.getOrders(token);
      setOrders(Array.isArray(res?.data) ? res.data : []);
    } catch (err) {
      setError(err.message || 'Could not load orders right now.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (!open) return undefined;
    loadOrders();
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
  }, [open, loadOrders, onClose]);

  async function handleCancelOrder(orderId) {
    setCancellingId(orderId);
    try {
      const res = await api.cancelOrder(token, orderId);
      const updated = res?.data;
      if (updated) {
        setOrders((prev) => prev.map((o) => (o._id === orderId ? updated : o)));
      }
      showToast('Order cancelled successfully', 'info');
    } catch (err) {
      showToast(err.message || 'Could not cancel order', 'info');
    } finally {
      setCancellingId('');
    }
  }

  if (!open) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[100] bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="orders-modal-title"
    >
      <div
        className="bg-white rounded-2xl max-w-3xl w-full max-h-[88vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          style={{ background: 'linear-gradient(135deg, var(--theme-primary), var(--theme-secondary))' }}
          className="px-5 sm:px-6 py-4 text-white flex items-center justify-between shrink-0"
        >
          <div className="flex items-center gap-2.5">
            <Package className="w-5 h-5" style={{ color: activeFestival.accent }} aria-hidden="true" />
            <div>
              <h2 id="orders-modal-title" className="font-display font-bold text-lg leading-tight">
                Your Orders Portal
              </h2>
              <p className="text-[11px] text-white/80">
                Track deliveries, payment status &amp; order history
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close orders"
            className="w-9 h-9 rounded-lg text-white/85 hover:text-white hover:bg-white/15 inline-flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4 bg-slate-50/60">
          {loading ? (
            <div className="space-y-3 animate-pulse">
              {[1, 2].map((i) => (
                <div key={i} className="h-36 rounded-2xl bg-slate-200/70" />
              ))}
            </div>
          ) : error ? (
            <div className="rounded-2xl bg-white border border-red-200 p-8 text-center space-y-3">
              <AlertCircle className="w-10 h-10 text-red-500 mx-auto" aria-hidden="true" />
              <p className="text-sm font-bold text-slate-900">{error}</p>
              {token && (
                <button
                  type="button"
                  onClick={loadOrders}
                  style={{ backgroundColor: activeFestival.primary }}
                  className="h-9 px-4 rounded-xl text-white text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                  Retry
                </button>
              )}
            </div>
          ) : orders.length === 0 ? (
            <div className="rounded-2xl bg-white border border-slate-200 p-10 text-center space-y-3">
              <Package className="w-12 h-12 text-slate-300 mx-auto" aria-hidden="true" />
              <h3 className="font-display font-bold text-base text-slate-900">
                No orders placed yet
              </h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Once you complete checkout, your live delivery tracking and payment receipt will appear right here.
              </p>
              <Link
                to="/category/all"
                onClick={onClose}
                style={{ backgroundColor: activeFestival.primary }}
                className="inline-flex items-center h-9 px-4 rounded-xl text-white text-xs font-bold"
              >
                Start Shopping
              </Link>
            </div>
          ) : (
            orders.map((order) => {
              const pay = getPaymentSummary(order);
              const PayIcon = pay.icon;
              const isCancelled = order.status === 'cancelled';
              const stepIdx = Math.max(0, TRACK_STEPS.indexOf(order.status));
              const payStatus = order.paymentStatus || (order.paymentMethod === 'cod' ? 'pending' : 'paid');

              return (
                <article
                  key={order._id}
                  className="rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4 bg-white shadow-xs"
                >
                  {/* Top Order Meta */}
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3">
                    <div>
                      <span className="text-xs font-extrabold text-slate-800 uppercase tracking-wide">
                        Order #{order._id.slice(-8)}
                      </span>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {new Date(order.createdAt).toLocaleString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase inline-flex items-center gap-1 ${
                          isCancelled
                            ? 'bg-red-100 text-red-700'
                            : 'bg-emerald-100 text-[#059669]'
                        }`}
                      >
                        {isCancelled ? (
                          <XCircle className="w-3 h-3" aria-hidden="true" />
                        ) : (
                          <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                        )}
                        {order.status}
                      </span>

                      <span className="font-display font-extrabold text-base text-slate-900">
                        {formatPrice(order.totalAmount)}
                      </span>
                    </div>
                  </div>

                  {/* Tracking Timeline */}
                  {!isCancelled && (
                    <div className="grid grid-cols-4 gap-2 pt-1">
                      {TRACK_STEPS.map((st, idx) => {
                        const done = idx <= stepIdx;
                        return (
                          <div key={st} className="space-y-1">
                            <div
                              className="h-1.5 rounded-full transition-colors"
                              style={{
                                backgroundColor: done ? '#059669' : '#E2E8F0',
                              }}
                            />
                            <p
                              className={`text-[10px] font-bold uppercase text-center ${
                                done ? 'text-[#059669]' : 'text-slate-400'
                              }`}
                            >
                              {st}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Line Items with Thumbnails */}
                  <div className="space-y-2.5">
                    {order.items.map((item, i) => (
                      <div key={item.productId + i} className="flex items-center gap-3 text-sm">
                        <img
                          src={item.thumbnail || '/images/phones/iphone-13-pro.webp'}
                          alt={item.title}
                          width={48}
                          height={48}
                          loading="lazy"
                          decoding="async"
                          className="w-12 h-12 rounded-xl bg-slate-50 border border-slate-200 object-contain p-1 shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <Link
                            to={`/product/${item.productId}`}
                            onClick={onClose}
                            className="font-bold text-xs sm:text-sm text-slate-900 hover:text-[var(--theme-primary)] truncate block"
                          >
                            {item.title}
                          </Link>
                          <p className="text-[11px] text-slate-500">
                            Qty: {item.quantity} × {formatPrice(item.price)}
                          </p>
                        </div>
                        <span className="font-display font-bold text-xs sm:text-sm text-slate-900 shrink-0">
                          {formatPrice(item.price * item.quantity)}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Payment + Address + Cancel */}
                  <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800 font-bold">
                          <PayIcon className="w-3.5 h-3.5 text-[var(--theme-primary)]" aria-hidden="true" />
                          {pay.label}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                            payStatus === 'paid'
                              ? 'bg-emerald-50 text-[#059669] border border-emerald-200'
                              : payStatus === 'refunded'
                                ? 'bg-amber-50 text-amber-800 border border-amber-200'
                                : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {payStatus === 'pending' ? 'Pay on Delivery' : payStatus}
                        </span>
                      </div>

                      <p className="text-[11px] text-slate-500">
                        Ship to: <strong className="text-slate-700">{order.shippingAddress?.fullName}</strong>,{' '}
                        {order.shippingAddress?.street}, {order.shippingAddress?.city}{' '}
                        {order.shippingAddress?.postalCode}
                      </p>
                    </div>

                    {(order.status === 'placed' || order.status === 'processing') && (
                      <button
                        type="button"
                        disabled={cancellingId === order._id}
                        onClick={() => handleCancelOrder(order._id)}
                        className="h-8 px-3 rounded-lg border border-red-200 text-red-700 hover:bg-red-50 disabled:opacity-50 text-xs font-bold shrink-0 self-start sm:self-center transition-colors"
                      >
                        {cancellingId === order._id ? 'Cancelling...' : 'Cancel Order'}
                      </button>
                    )}
                  </div>
                </article>
              );
            })
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}

import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { getDiscountedPrice } from '../lib/format';

export function CartDrawer({ open, onClose, onCheckout, onOpenAuth }) {
  const { user, cartItems, products, updateCartQty, removeFromCart, activeFestival, formatPrice } = useStore();

  if (!open) return null;

  const productMap = new Map(products.map((p) => [p._id, p]));
  const enriched = cartItems
    .map((item) => {
      const product = productMap.get(item.productId);
      if (!product) return null;
      const unitPrice = product.pricing?.finalPrice ?? getDiscountedPrice(product.price, product.discountPercentage);
      return {
        ...item,
        product,
        unitPrice,
        lineTotal: unitPrice * item.quantity,
        mrpTotal: Math.round(product.price * item.quantity),
      };
    })
    .filter(Boolean);

  const subtotal = enriched.reduce((sum, i) => sum + i.lineTotal, 0);
  const mrpSum = enriched.reduce((sum, i) => sum + i.mrpTotal, 0);
  const savings = Math.max(0, mrpSum - subtotal);

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex justify-end"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Shopping Cart"
    >
      <aside
        className="bg-white w-full max-w-md h-full flex flex-col shadow-2xl border-l border-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-[var(--theme-primary)]" aria-hidden="true" />
            <h2 className="font-display font-bold text-lg text-slate-900">
              Your {activeFestival.cartLabel || 'Cart'} ({enriched.reduce((s, i) => s + i.quantity, 0)})
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close cart"
            className="w-10 h-10 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 inline-flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Items */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {enriched.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <div className="w-16 h-16 rounded-2xl bg-[var(--theme-surface-tint)] text-[var(--theme-primary)] flex items-center justify-center mb-4">
                <ShoppingBag className="w-8 h-8" aria-hidden="true" />
              </div>
              <h3 className="font-display font-bold text-slate-900 text-lg mb-1">
                Your cart is empty
              </h3>
              <p className="text-sm text-slate-500 max-w-xs">
                Browse smartphones, beauty, groceries, and home essentials to add items here.
              </p>
            </div>
          ) : (
            enriched.map(({ product, quantity, unitPrice, lineTotal }) => (
              <div
                key={product._id}
                className="flex gap-3.5 p-3 rounded-xl border border-slate-200 bg-slate-50/70"
              >
                <img
                  src={product.thumbnail}
                  alt={product.title}
                  loading="lazy"
                  decoding="async"
                  className="w-20 h-20 rounded-lg object-contain bg-white border border-slate-200 p-1.5 shrink-0"
                />

                <div className="flex-1 min-w-0">
                  <h3 className="font-display font-semibold text-sm text-slate-900 truncate">
                    {product.title}
                  </h3>
                  <p className="text-xs text-slate-500 mb-2">
                    {formatPrice(unitPrice)} each
                  </p>

                  <div className="flex items-center justify-between gap-2">
                    <div className="inline-flex items-center rounded-lg border border-slate-300 bg-white">
                      <button
                        type="button"
                        aria-label={`Decrease quantity of ${product.title}`}
                        onClick={() => updateCartQty(product._id, quantity - 1)}
                        className="w-8 h-8 flex items-center justify-center text-slate-700 hover:bg-slate-100 rounded-l-lg"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-8 text-center text-xs font-bold text-slate-900">
                        {quantity}
                      </span>
                      <button
                        type="button"
                        aria-label={`Increase quantity of ${product.title}`}
                        onClick={() => updateCartQty(product._id, Math.min(99, quantity + 1))}
                        className="w-8 h-8 flex items-center justify-center text-slate-700 hover:bg-slate-100 rounded-r-lg"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="font-display font-bold text-sm text-slate-900">
                        {formatPrice(lineTotal)}
                      </span>
                      <button
                        type="button"
                        aria-label={`Remove ${product.title} from cart`}
                        onClick={() => removeFromCart(product._id)}
                        className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Summary Footer */}
        {enriched.length > 0 && (
          <div className="p-5 border-t border-slate-200 bg-slate-50 space-y-3">
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Price ({enriched.reduce((s, i) => s + i.quantity, 0)} items)</span>
                <span>{formatPrice(mrpSum)}</span>
              </div>
              {savings > 0 && (
                <div className="flex justify-between text-[#059669] font-semibold">
                  <span>Discount Savings</span>
                  <span>−{formatPrice(savings)}</span>
                </div>
              )}
              <div className="flex justify-between font-display font-bold text-base text-slate-900 pt-2 border-t border-slate-200">
                <span>Total Amount</span>
                <span>{formatPrice(subtotal)}</span>
              </div>
            </div>

            {user ? (
              <button
                type="button"
                onClick={() => onCheckout(enriched, subtotal)}
                className="w-full h-12 rounded-xl bg-[var(--theme-cta)] hover:bg-[var(--theme-cta-hover)] text-white font-bold text-sm inline-flex items-center justify-center gap-2 shadow-sm transition-colors"
              >
                Proceed to Checkout
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAuth();
                }}
                className="w-full h-12 rounded-xl bg-[var(--theme-primary)] hover:bg-[var(--theme-primary-dark)] text-white font-bold text-sm inline-flex items-center justify-center gap-2 shadow-sm transition-colors"
              >
                Sign In to Checkout
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>
        )}
      </aside>
    </div>
  );
}

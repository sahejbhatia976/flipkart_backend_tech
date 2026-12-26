import { useEffect, useState } from 'react';
import { BrowserRouter, Link, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { CheckCircle2, Scale, X } from 'lucide-react';
import { StoreProvider, useStore } from './context/StoreContext';
import { FestivalAmbience } from './components/FestivalAmbience';
import { FestiveLoader } from './components/FestiveLoader';
import { Navbar } from './components/Navbar';
import { CategoryShowcaseStrip } from './components/CategoryShowcaseStrip';
import { CartDrawer } from './components/CartDrawer';
import { AuthModal } from './components/AuthModal';
import { CheckoutModal } from './components/CheckoutModal';
import { OrdersModal } from './components/OrdersModal';
import { CompareModal } from './components/CompareModal';
import { Footer } from './components/Footer';
import { HomePage } from './pages/HomePage';
import { CategoryPage } from './pages/CategoryPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { SearchPage } from './pages/SearchPage';
import { GroupShoppingPage } from './pages/GroupShoppingPage';
import { ProfileFitPage } from './pages/ProfileFitPage';
import { ComparePage } from './pages/ComparePage';
import { InfoPage } from './pages/InfoPage';
import { SellerPage } from './pages/SellerPage';
import { SupportPage } from './pages/SupportPage';
import { getDiscountedPrice } from './lib/format';

function ScrollToTop() {
  const { pathname, search } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname, search]);
  return null;
}

function StorefrontShell() {
  const { user, toast, activeFestival, addToCart, showToast, loadingCatalog, loaderReplayKey } = useStore();
  const location = useLocation();

  const [cartOpen, setCartOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [ordersOpen, setOrdersOpen] = useState(false);
  const [checkoutData, setCheckoutData] = useState(null);
  const [compareItems, setCompareItems] = useState([]);
  const [compareOpen, setCompareOpen] = useState(false);

  function handleToggleCompare(product) {
    const exists = compareItems.some((i) => i._id === product._id);
    if (exists) {
      setCompareItems((prev) => prev.filter((i) => i._id !== product._id));
      return;
    }
    if (compareItems.length >= 4) {
      showToast('You can compare up to 4 products at once', 'info');
      return;
    }
    setCompareItems((prev) => [...prev, product]);
    showToast(`Added ${product.title} to compare`, 'info');
  }

  async function handleBuyNow(product, qty) {
    await addToCart(product, qty);
    if (user) {
      const unitPrice = product.pricing?.finalPrice ?? getDiscountedPrice(product.price, product.discountPercentage);
      setCheckoutData({
        items: [{ product, quantity: qty, unitPrice }],
        totalAmount: unitPrice * qty,
      });
    } else {
      showToast('Sign in to complete checkout', 'info');
      setAuthOpen(true);
    }
  }

  return (
    <div
      id="top"
      style={{ backgroundColor: activeFestival.pageBg }}
      className="min-h-screen flex flex-col relative transition-colors duration-500"
    >
      <ScrollToTop />

      {/* Animated Festive Theme Loader (Christmas Reindeer Sleigh + Chimes, Diwali Diyas, Holi Gulal, etc.) */}
      <FestiveLoader loadingCatalog={loadingCatalog} replayKey={loaderReplayKey} />

      {/* Global Festival Ambience (Falling Snow on Christmas, Lights on Diwali, etc.) */}
      <FestivalAmbience />

      <div className="relative z-10 flex-1 flex flex-col min-w-0 w-full overflow-x-clip">
        <Navbar
          onOpenCart={() => setCartOpen(true)}
          onOpenAuth={() => setAuthOpen(true)}
          onOpenOrders={() => setOrdersOpen(true)}
        />

        <CategoryShowcaseStrip />

        <main className="flex-1">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
            >
              <Routes location={location}>
                <Route
                  path="/"
                  element={
                    <HomePage
                      compareItems={compareItems}
                      onToggleCompare={handleToggleCompare}
                    />
                  }
                />
                <Route
                  path="/category/:slug"
                  element={
                    <CategoryPage
                      compareItems={compareItems}
                      onToggleCompare={handleToggleCompare}
                    />
                  }
                />
                <Route
                  path="/product/:id"
                  element={
                    <ProductDetailPage
                      onBuyNow={handleBuyNow}
                      onOpenAuth={() => setAuthOpen(true)}
                      compareItems={compareItems}
                      onToggleCompare={handleToggleCompare}
                    />
                  }
                />
                <Route
                  path="/search"
                  element={
                    <SearchPage
                      compareItems={compareItems}
                      onToggleCompare={handleToggleCompare}
                    />
                  }
                />
                <Route
                  path="/group"
                  element={
                    <GroupShoppingPage
                      onOpenAuth={() => setAuthOpen(true)}
                      onCheckoutGroup={(items, totalAmount) => {
                        setCheckoutData({ items, totalAmount });
                      }}
                    />
                  }
                />
                <Route
                  path="/group/:code"
                  element={
                    <GroupShoppingPage
                      onOpenAuth={() => setAuthOpen(true)}
                      onCheckoutGroup={(items, totalAmount) => {
                        setCheckoutData({ items, totalAmount });
                      }}
                    />
                  }
                />
                <Route path="/fit-matcher" element={<ProfileFitPage />} />
                <Route
                  path="/compare"
                  element={
                    <ComparePage
                      compareItems={compareItems}
                      setCompareItems={setCompareItems}
                    />
                  }
                />
                <Route path="/sell" element={<SellerPage />} />
                <Route path="/support" element={<SupportPage />} />
                <Route path="/info/:slug" element={<InfoPage />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </motion.div>
          </AnimatePresence>
        </main>

        <Footer />
      </div>

      {/* Floating Side-by-Side Compare Dock */}
      {compareItems.length > 0 && (
        <div className="fixed bottom-4 left-4 z-40 bg-slate-900 text-white rounded-2xl shadow-2xl border border-white/15 px-3.5 py-2.5 flex items-center gap-3 max-w-[calc(100vw-2rem)]">
          <div className="flex items-center -space-x-2">
            {compareItems.map((item) => (
              <img
                key={item._id}
                src={item.thumbnail || item.images?.[0]}
                alt={item.title}
                width={36}
                height={36}
                loading="lazy"
                decoding="async"
                className="w-9 h-9 rounded-full bg-white object-contain p-1 border-2 border-slate-900"
              />
            ))}
          </div>
          <div className="text-xs">
            <p className="font-bold">Compare ({compareItems.length}/4)</p>
            <p className="text-[11px] text-slate-400 hidden sm:block">Side-by-side studio ready</p>
          </div>
          <Link
            to={`/compare?ids=${compareItems.map((i) => i._id).join(',')}`}
            style={{ backgroundColor: activeFestival.ctaBg }}
            className="h-8 px-3 rounded-xl text-white text-xs font-bold inline-flex items-center gap-1.5 hover:brightness-110 transition-all shrink-0"
          >
            <Scale className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Compare</span>
          </Link>
          <button
            type="button"
            onClick={() => setCompareItems([])}
            aria-label="Clear compare list"
            className="w-7 h-7 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 inline-flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        onOpenAuth={() => setAuthOpen(true)}
        onCheckout={(items, totalAmount) => {
          setCartOpen(false);
          setCheckoutData({ items, totalAmount });
        }}
      />

      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />

      <CheckoutModal
        open={Boolean(checkoutData)}
        items={checkoutData?.items || []}
        totalAmount={checkoutData?.totalAmount || 0}
        onClose={() => setCheckoutData(null)}
        onOrderComplete={() => setOrdersOpen(true)}
      />

      <OrdersModal open={ordersOpen} onClose={() => setOrdersOpen(false)} />

      <CompareModal
        open={compareOpen}
        items={compareItems}
        onClose={() => setCompareOpen(false)}
        onRemoveItem={(id) => {
          setCompareItems((prev) => {
            const next = prev.filter((i) => i._id !== id);
            if (next.length === 0) setCompareOpen(false);
            return next;
          });
        }}
        onClearAll={() => {
          setCompareItems([]);
          setCompareOpen(false);
        }}
        onAddToCart={(p) => addToCart(p, 1)}
      />

      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl shadow-lg text-sm font-bold inline-flex items-center gap-2 ${
            toast.tone === 'info'
              ? 'bg-slate-900 text-white'
              : 'bg-[#059669] text-white'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <StoreProvider>
        <BrowserRouter>
          <StorefrontShell />
        </BrowserRouter>
      </StoreProvider>
    </MotionConfig>
  );
}

import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { AlertCircle, ArrowRight } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { HeroCarousel } from '../components/HeroCarousel';
import { HomeShowcaseSections } from '../components/HomeShowcaseSections';
import { ProductCard } from '../components/ProductCard';

export function HomePage({ compareItems, onToggleCompare }) {
  const navigate = useNavigate();
  const { products, loadingCatalog, catalogError, addToCart, activeFestival, t } = useStore();

  const trendingProducts = [...products]
    .sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))
    .slice(0, 8);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.25 }}
      className="pb-6"
    >
      <HeroCarousel products={products} />

      {catalogError ? (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6">
          <div className="bg-white rounded-2xl border border-red-200 p-8 text-center">
            <AlertCircle className="w-10 h-10 text-red-500 mx-auto mb-3" aria-hidden="true" />
            <h2 className="font-display font-bold text-lg text-slate-900 mb-1">
              Unable to load catalog right now
            </h2>
            <p className="text-sm text-slate-600">{catalogError}</p>
          </div>
        </div>
      ) : loadingCatalog ? (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="bg-white rounded-xl border border-slate-200 p-4 animate-pulse">
              <div className="aspect-square bg-slate-200 rounded-lg mb-4" />
              <div className="h-3 bg-slate-200 rounded w-1/3 mb-2" />
              <div className="h-4 bg-slate-200 rounded w-3/4 mb-2" />
              <div className="h-5 bg-slate-200 rounded w-1/2" />
            </div>
          ))}
        </div>
      ) : (
        <>
          <HomeShowcaseSections
            products={products}
            onSelectProduct={(p) => navigate(`/product/${p._id}`)}
          />

          {/* Curated Trending Section linking to dedicated /category/all page */}
          <section
            aria-label="Trending products"
            className="max-w-7xl mx-auto px-4 sm:px-6 pt-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div>
                <h2 className="font-display font-bold text-lg sm:text-xl text-slate-900">
                  {t('trendingHeading')}
                </h2>
                <p className="text-xs text-slate-500">
                  Highest-rated picks across every department
                </p>
              </div>
              <Link
                to="/category/all"
                style={{ backgroundColor: activeFestival.primary }}
                className="h-9 px-4 rounded-full text-white text-xs font-bold inline-flex items-center gap-1.5 hover:brightness-95 transition-all"
              >
                <span>{t('exploreAll')} ({products.length})</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {trendingProducts.map((product) => (
                <ProductCard
                  key={product._id}
                  product={product}
                  onAddToCart={(p) => addToCart(p, 1)}
                  isCompared={compareItems.some((i) => i._id === product._id)}
                  onToggleCompare={onToggleCompare}
                />
              ))}
            </div>
          </section>
        </>
      )}
    </motion.div>
  );
}

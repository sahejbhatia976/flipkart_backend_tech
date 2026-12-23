import { Link, useLocation } from 'react-router-dom';
import {
  Armchair,
  BadgePercent,
  Droplets,
  Flower2,
  LayoutGrid,
  ShoppingBasket,
  Smartphone,
  Sparkles,
  Star,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';

const STRIP_ITEMS = [
  { id: 'home', labelKey: 'forYou', path: '/', icon: Sparkles, tint: 'bg-red-50 text-red-700' },
  { id: 'smartphones', labelKey: 'mobiles', path: '/category/smartphones', icon: Smartphone, tint: 'bg-slate-100 text-slate-800' },
  { id: 'beauty', labelKey: 'beauty', path: '/category/beauty', icon: Flower2, tint: 'bg-rose-50 text-rose-700' },
  { id: 'fragrances', labelKey: 'fragrances', path: '/category/fragrances', icon: Droplets, tint: 'bg-amber-50 text-amber-800' },
  { id: 'furniture', labelKey: 'furniture', path: '/category/furniture', icon: Armchair, tint: 'bg-emerald-50 text-emerald-800' },
  { id: 'groceries', labelKey: 'groceries', path: '/category/groceries', icon: ShoppingBasket, tint: 'bg-green-50 text-green-800' },
  { id: 'deals', labelKey: 'topDeals', path: '/category/deals', icon: BadgePercent, tint: 'bg-orange-50 text-orange-700' },
  { id: 'top-rated', labelKey: 'topRatedPill', path: '/category/top-rated', icon: Star, tint: 'bg-yellow-50 text-amber-700' },
  { id: 'all', labelKey: 'allProducts', path: '/category/all', icon: LayoutGrid, tint: 'bg-slate-100 text-slate-700' },
];

export function CategoryShowcaseStrip() {
  const { pathname } = useLocation();
  const { categories, t } = useStore();

  const visibleItems = STRIP_ITEMS.filter(
    (item) =>
      ['home', 'deals', 'top-rated', 'all'].includes(item.id) ||
      categories.length === 0 ||
      categories.includes(item.id)
  );

  return (
    <nav
      aria-label="Browse product category pages"
      className="w-full min-w-0 max-w-7xl mx-auto px-0 sm:px-6 pt-0 sm:pt-3 overflow-hidden"
    >
      <div className="w-full min-w-0 bg-white/95 backdrop-blur-xs sm:rounded-2xl border-b sm:border border-slate-200/90 shadow-[0_1px_6px_rgba(15,23,42,0.04)] overflow-hidden">
        <div className="flex items-stretch justify-start lg:justify-between gap-1 sm:gap-2 overflow-x-auto px-3 sm:px-5 py-2.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {visibleItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              item.path === '/'
                ? pathname === '/'
                : pathname === item.path;

            return (
              <Link
                key={item.id}
                to={item.path}
                aria-current={isActive ? 'page' : undefined}
                style={isActive ? { backgroundColor: 'var(--theme-surface-tint)' } : undefined}
                className={`group relative shrink-0 min-w-[74px] sm:min-w-[84px] flex flex-col items-center gap-1.5 px-2.5 py-2 rounded-xl transition-colors ${
                  isActive ? '' : 'hover:bg-slate-50'
                }`}
              >
                <span
                  className={`w-10 h-10 rounded-2xl flex items-center justify-center transition-transform duration-200 group-hover:-translate-y-0.5 ${item.tint}`}
                >
                  <Icon className="w-5 h-5" aria-hidden="true" />
                </span>
                <span
                  style={isActive ? { color: 'var(--theme-primary)' } : undefined}
                  className={`text-[11px] sm:text-xs font-semibold whitespace-nowrap ${
                    isActive ? 'font-bold' : 'text-slate-700 group-hover:text-slate-900'
                  }`}
                >
                  {t(item.labelKey)}
                </span>
                {isActive && (
                  <span
                    aria-hidden="true"
                    style={{ backgroundColor: 'var(--theme-primary)' }}
                    className="absolute bottom-0.5 left-3 right-3 h-[2.5px] rounded-full"
                  />
                )}
              </Link>
            );
          })}
        </div>
      </div>
    </nav>
  );
}

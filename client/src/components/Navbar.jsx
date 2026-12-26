import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bell,
  CalendarDays,
  Check,
  ChevronDown,
  Flame,
  Flag,
  Globe,
  Headphones,
  LogOut,
  MoreVertical,
  Package,
  Palette,
  Ruler,
  Scale,
  Search,
  ShoppingBag,
  Smartphone,
  Snowflake,
  Sparkles,
  Store,
  User,
  Users,
  Wind,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useDebounce } from '../hooks/useDebounce';
import { api } from '../lib/api';
import { SELECTABLE_FESTIVAL_LIST } from '../lib/festivalCalendar';
import { CURRENCIES, LANGUAGES } from '../lib/i18n';

export function FestivalMotifIcon({ motif, className = 'w-3.5 h-3.5' }) {
  switch (motif) {
    case 'diya':
      return <Flame className={className} aria-hidden="true" />;
    case 'colors':
      return <Palette className={className} aria-hidden="true" />;
    case 'snowflake':
      return <Snowflake className={className} aria-hidden="true" />;
    case 'kite':
      return <Wind className={className} aria-hidden="true" />;
    case 'tricolor':
      return <Flag className={className} aria-hidden="true" />;
    default:
      return <Sparkles className={className} aria-hidden="true" />;
  }
}

export function Navbar({ onOpenCart, onOpenAuth, onOpenOrders }) {
  const {
    user,
    logout,
    cartItems,
    showToast,
    activeFestival,
    festivalOverride,
    setFestivalOverride,
    replayFestiveLoader,
    calendarInfo,
    languagePref,
    setLanguagePref,
    activeLanguage,
    currencyPref,
    setCurrencyPref,
    activeCurrency,
    detectedLocale,
    activeGroupCode,
    formatPrice,
    t,
  } = useStore();
  const navigate = useNavigate();
  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebounce(searchInput.trim(), 300);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchSuggestions, setSearchSuggestions] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [festivalMenuOpen, setFestivalMenuOpen] = useState(false);
  const [regionOpen, setRegionOpen] = useState(false);
  const searchRef = useRef(null);
  const moreRef = useRef(null);
  const festivalRef = useRef(null);
  const regionRef = useRef(null);
  const totalCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  useEffect(() => {
    function handleOutside(e) {
      if (searchRef.current && !searchRef.current.contains(e.target)) setSearchOpen(false);
      if (moreRef.current && !moreRef.current.contains(e.target)) setMoreOpen(false);
      if (festivalRef.current && !festivalRef.current.contains(e.target)) setFestivalMenuOpen(false);
      if (regionRef.current && !regionRef.current.contains(e.target)) setRegionOpen(false);
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    if (debouncedSearch.length < 2) {
      setSearchSuggestions([]);
      setSearchLoading(false);
      return;
    }

    const controller = new AbortController();
    setSearchLoading(true);
    api
      .searchProducts(debouncedSearch, { limit: 5, signal: controller.signal })
      .then((list) => {
        if (!controller.signal.aborted) {
          setSearchSuggestions(Array.isArray(list) ? list : []);
        }
      })
      .catch((err) => {
        if (err?.name !== 'AbortError') {
          setSearchSuggestions([]);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setSearchLoading(false);
      });

    return () => controller.abort();
  }, [debouncedSearch]);

  function handleSearchSubmit(e) {
    e.preventDefault();
    const trimmed = searchInput.trim();
    setSearchOpen(false);
    if (!trimmed) {
      navigate('/category/all');
      return;
    }
    navigate(`/search?q=${encodeURIComponent(trimmed)}`);
  }

  const cartLabel = activeFestival.id === 'christmas' ? t('giftBag') : t('cart');
  const activeCurrCfg = CURRENCIES[activeCurrency] || CURRENCIES.INR;

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/90 shadow-[0_2px_14px_rgba(15,23,42,0.06)]">
      {/* Live Indian & Holiday Festival Calendar Banner + Region/Language/Currency + Snow + Theme Switcher */}
      <div
        className="text-white transition-all duration-500"
        style={{ background: activeFestival.stripBg }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 min-h-[38px] py-1 flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold tracking-wider uppercase shrink-0 shadow-xs"
              style={{
                backgroundColor: activeFestival.accent,
                color: activeFestival.accentText,
              }}
            >
              <FestivalMotifIcon motif={activeFestival.motif} className="w-3 h-3" />
              <span>{activeFestival.badge}</span>
            </span>
            <span className="truncate text-white/95 hidden lg:inline">
              {activeFestival.greeting}
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 ml-auto">
            {/* Language & Currency Auto-Adapt Switcher */}
            <div className="relative" ref={regionRef}>
              <button
                type="button"
                onClick={() => setRegionOpen((prev) => !prev)}
                aria-expanded={regionOpen}
                aria-label="Change language and currency"
                className="h-6 px-2.5 rounded-full bg-white/15 hover:bg-white/25 border border-white/25 text-white text-[11px] font-bold inline-flex items-center gap-1 transition-colors"
              >
                <Globe className="w-3 h-3" aria-hidden="true" />
                <span>
                  {activeLanguage.toUpperCase()} · {activeCurrCfg.symbol.trim()} {activeCurrency}
                </span>
                <ChevronDown className="w-3 h-3 opacity-80" aria-hidden="true" />
              </button>

              {regionOpen && (
                <div className="absolute right-0 mt-2 w-72 rounded-2xl bg-white text-slate-800 border border-slate-200 shadow-2xl p-3 z-50 space-y-3">
                  <div className="border-b border-slate-100 pb-2">
                    <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                      {t('regionTitle')}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Detected: {detectedLocale.language.toUpperCase()} · {detectedLocale.currency}
                    </p>
                  </div>

                  {/* Language Picker */}
                  <div>
                    <p className="text-[11px] font-bold text-slate-600 mb-1.5">{t('languageLabel')}</p>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setLanguagePref('auto');
                          showToast(`Language set to Auto (${detectedLocale.language.toUpperCase()})`, 'info');
                        }}
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                          languagePref === 'auto'
                            ? 'bg-[var(--theme-surface-tint)] border-[var(--theme-primary)] text-[var(--theme-primary)]'
                            : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                        }`}
                      >
                        {t('autoLabel')} ({detectedLocale.language.toUpperCase()})
                      </button>
                      {Object.values(LANGUAGES).map((lang) => (
                        <button
                          key={lang.code}
                          type="button"
                          onClick={() => {
                            setLanguagePref(lang.code);
                            showToast(`Language: ${lang.nativeLabel}`, 'info');
                          }}
                          className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                            languagePref === lang.code
                              ? 'bg-[var(--theme-surface-tint)] border-[var(--theme-primary)] text-[var(--theme-primary)]'
                              : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                          }`}
                        >
                          {lang.nativeLabel}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Currency Picker */}
                  <div>
                    <p className="text-[11px] font-bold text-slate-600 mb-1.5">{t('currencyLabel')}</p>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setCurrencyPref('auto');
                          showToast(`Currency set to Auto (${detectedLocale.currency})`, 'info');
                        }}
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                          currencyPref === 'auto'
                            ? 'bg-[var(--theme-surface-tint)] border-[var(--theme-primary)] text-[var(--theme-primary)]'
                            : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                        }`}
                      >
                        {t('autoLabel')} ({detectedLocale.currency})
                      </button>
                      {Object.values(CURRENCIES).map((curr) => (
                        <button
                          key={curr.code}
                          type="button"
                          onClick={() => {
                            setCurrencyPref(curr.code);
                            showToast(`Currency switched to ${curr.name} (${curr.symbol.trim()})`, 'info');
                          }}
                          className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                            currencyPref === curr.code
                              ? 'bg-[var(--theme-surface-tint)] border-[var(--theme-primary)] text-[var(--theme-primary)]'
                              : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                          }`}
                        >
                          {curr.symbol.trim()} {curr.code}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Indian Festival Theme Switcher */}
            <div className="relative" ref={festivalRef}>
              <button
                type="button"
                onClick={() => setFestivalMenuOpen((prev) => !prev)}
                aria-expanded={festivalMenuOpen}
                aria-label="Change festival calendar theme"
                className="h-6 px-2 rounded-full bg-white/15 hover:bg-white/25 border border-white/25 text-white text-[11px] font-bold inline-flex items-center gap-1 transition-colors"
              >
                <CalendarDays className="w-3 h-3" aria-hidden="true" />
                <span className="hidden sm:inline">{activeFestival.shortName}</span>
                <ChevronDown className="w-3 h-3 opacity-80" aria-hidden="true" />
              </button>

              {festivalMenuOpen && (
                <div className="absolute right-0 mt-2 w-72 rounded-2xl bg-white text-slate-800 border border-slate-200 shadow-2xl p-2 z-50">
                  <div className="px-2.5 py-1.5 border-b border-slate-100 mb-1">
                    <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                      Festival Calendar Themes
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Next up: {calendarInfo.upcoming.theme.shortName} ({calendarInfo.upcoming.label})
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setFestivalOverride('auto');
                      replayFestiveLoader();
                      setFestivalMenuOpen(false);
                      showToast(
                        `Synced with live calendar: ${calendarInfo.activeTheme.name}`,
                        'info'
                      );
                    }}
                    className={`w-full px-2.5 py-2 rounded-xl text-left text-xs font-bold flex items-center justify-between transition-colors ${
                      festivalOverride === 'auto'
                        ? 'bg-[var(--theme-surface-tint)] text-[var(--theme-primary)]'
                        : 'hover:bg-slate-50 text-slate-800'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <CalendarDays className="w-3.5 h-3.5" aria-hidden="true" />
                      Auto (Today · {calendarInfo.activeTheme.shortName})
                    </span>
                    {festivalOverride === 'auto' && <Check className="w-3.5 h-3.5" />}
                  </button>

                  <div className="mt-1 space-y-0.5 max-h-64 overflow-y-auto">
                    {SELECTABLE_FESTIVAL_LIST.map((fest) => {
                      const selected = festivalOverride === fest.id;
                      return (
                        <button
                          key={fest.id}
                          type="button"
                          onClick={() => {
                            setFestivalOverride(fest.id);
                            replayFestiveLoader();
                            setFestivalMenuOpen(false);
                            showToast(`Switched theme to ${fest.name}`, 'info');
                          }}
                          className={`w-full px-2.5 py-2 rounded-xl text-left text-xs font-semibold flex items-center justify-between transition-colors ${
                            selected
                              ? 'bg-slate-100 text-slate-900 font-bold'
                              : 'hover:bg-slate-50 text-slate-700'
                          }`}
                        >
                          <span className="flex items-center gap-2">
                            <span
                              className="w-3.5 h-3.5 rounded-full border border-black/10 shrink-0"
                              style={{ background: fest.heroBg }}
                            />
                            <span>{fest.name}</span>
                          </span>
                          {selected && <Check className="w-3.5 h-3.5 text-emerald-600" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Main Navigation Row */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center gap-3 sm:gap-5">
        <Link
          to="/"
          className="flex items-center gap-2 shrink-0 rounded-lg px-1 py-0.5 hover:opacity-95 transition-opacity"
        >
          <span
            className="w-9 h-9 rounded-xl font-display font-black text-xl italic flex items-center justify-center shadow-xs transition-colors duration-300"
            style={{
              backgroundColor: activeFestival.primary,
              color: activeFestival.accent,
            }}
          >
            f
          </span>
          <div className="leading-none">
            <span
              className="font-display font-extrabold text-lg sm:text-xl tracking-tight italic block transition-colors duration-300"
              style={{ color: activeFestival.primary }}
            >
              Flipkart
            </span>
            <span className="text-[10px] font-bold text-slate-500 flex items-center gap-0.5 mt-0.5">
              Explore <span style={{ color: activeFestival.secondary }} className="font-extrabold">Plus</span>
              <Sparkles className="w-2.5 h-2.5" style={{ color: activeFestival.accent, fill: activeFestival.accent }} aria-hidden="true" />
            </span>
          </div>
        </Link>

        {/* Search Form with Debounced Live Suggestions */}
        <form
          ref={searchRef}
          onSubmit={handleSearchSubmit}
          className="order-3 sm:order-2 w-full sm:w-auto sm:flex-1 max-w-2xl relative"
        >
          <label htmlFor="store-search" className="sr-only">
            {t('searchPlaceholder')}
          </label>
          <Search
            className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none transition-colors"
            style={{ color: activeFestival.primary }}
            aria-hidden="true"
          />
          <input
            id="store-search"
            type="search"
            value={searchInput}
            onFocus={() => setSearchOpen(true)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') setSearchOpen(false);
            }}
            onChange={(e) => {
              setSearchInput(e.target.value);
              setSearchOpen(true);
            }}
            placeholder={t('searchPlaceholder')}
            autoComplete="off"
            className="w-full h-10 pl-10 pr-10 rounded-lg bg-slate-100/90 text-slate-900 placeholder:text-slate-500 text-sm font-medium border border-slate-200 focus:bg-white focus:border-[var(--theme-primary)] focus:outline-none transition-colors"
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => {
                setSearchInput('');
                setSearchSuggestions([]);
              }}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 flex items-center justify-center rounded-md text-slate-500 hover:text-slate-800 hover:bg-slate-200/70"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          {searchOpen && debouncedSearch.length >= 2 && (
            <div
              role="listbox"
              aria-label="Search suggestions"
              className="absolute left-0 right-0 top-11 z-50 bg-white rounded-xl border border-slate-200 shadow-xl overflow-hidden"
            >
              {searchLoading ? (
                <div className="px-4 py-3 space-y-2.5">
                  {[0, 1, 2].map((i) => (
                    <div key={i} className="flex items-center gap-3 animate-pulse">
                      <div className="w-9 h-9 rounded-lg bg-slate-200 shrink-0" />
                      <div className="flex-1 space-y-1.5">
                        <div className="h-3 bg-slate-200 rounded w-2/3" />
                        <div className="h-2.5 bg-slate-100 rounded w-1/3" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : searchSuggestions.length === 0 ? (
                <p className="px-4 py-3 text-xs font-semibold text-slate-500">
                  No instant matches for &quot;{debouncedSearch}&quot;
                </p>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {searchSuggestions.map((item) => (
                    <li key={item._id}>
                      <Link
                        to={`/product/${item._id}`}
                        onClick={() => setSearchOpen(false)}
                        className="flex items-center gap-3 px-3.5 py-2.5 hover:bg-slate-50 transition-colors"
                      >
                        <img
                          src={item.thumbnail || item.images?.[0]}
                          alt=""
                          loading="lazy"
                          decoding="async"
                          className="w-9 h-9 rounded-lg bg-slate-50 border border-slate-100 object-contain p-0.5 shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-slate-900 truncate">{item.title}</p>
                          <p className="text-[11px] text-slate-500 truncate">{item.brand}</p>
                        </div>
                        <span className="text-xs font-extrabold text-slate-900 shrink-0">
                          {formatPrice(item.pricing?.finalPrice ?? item.price)}
                        </span>
                      </Link>
                    </li>
                  ))}
                  <li>
                    <button
                      type="submit"
                      style={{ color: activeFestival.primary }}
                      className="w-full px-4 py-2 text-xs font-bold text-center hover:bg-slate-50 transition-colors"
                    >
                      View all results for &quot;{searchInput.trim()}&quot; →
                    </button>
                  </li>
                </ul>
              )}
            </div>
          )}
        </form>

        {/* Right Actions */}
        <div className="order-2 sm:order-3 ml-auto flex items-center gap-1.5 sm:gap-2.5">
          {user ? (
            <div className="flex items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={onOpenOrders}
                className="h-10 px-3 rounded-lg hover:bg-slate-100 text-slate-800 text-sm font-semibold inline-flex items-center gap-1.5 transition-colors"
              >
                <Package className="w-4 h-4" style={{ color: activeFestival.primary }} aria-hidden="true" />
                <span className="hidden md:inline">{t('orders')}</span>
              </button>

              <div className="hidden lg:flex items-center gap-1.5 px-3 h-10 rounded-lg bg-slate-100 border border-slate-200 text-slate-800 text-sm font-semibold">
                <User className="w-4 h-4" style={{ color: activeFestival.primary }} aria-hidden="true" />
                <span className="max-w-[120px] truncate">
                  {user.name || user.email.split('@')[0]}
                </span>
              </div>

              <button
                type="button"
                onClick={logout}
                aria-label={t('signOut')}
                title={t('signOut')}
                className="h-10 px-2.5 rounded-lg hover:bg-slate-100 text-slate-600 hover:text-slate-900 inline-flex items-center justify-center transition-colors"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="h-10 px-3.5 sm:px-4 rounded-lg text-slate-800 hover:bg-[var(--theme-primary)] hover:text-white text-sm font-semibold inline-flex items-center gap-1.5 transition-colors group"
            >
              <User className="w-4 h-4 text-slate-700 group-hover:text-white transition-colors" aria-hidden="true" />
              <span>{t('login')}</span>
              <ChevronDown className="w-3.5 h-3.5 opacity-70 hidden sm:inline" aria-hidden="true" />
            </button>
          )}

          <button
            type="button"
            onClick={() => showToast('Seller onboarding portal opens soon', 'info')}
            className="hidden xl:inline-flex h-10 px-3 rounded-lg hover:bg-slate-100 text-slate-800 text-sm font-semibold items-center gap-1.5 transition-colors"
          >
            <Store className="w-4 h-4 text-slate-700" aria-hidden="true" />
            <span>{t('becomeSeller')}</span>
          </button>

          {/* Profile Fit Matcher Link */}
          <Link
            to="/fit-matcher"
            aria-label="Profile fit matcher"
            className="h-10 px-2.5 sm:px-3 rounded-lg hover:bg-slate-100 text-slate-800 text-sm font-semibold inline-flex items-center gap-1.5 transition-colors"
          >
            <Ruler className="w-4 h-4" style={{ color: activeFestival.primary }} aria-hidden="true" />
            <span className="hidden lg:inline">Fit Matcher</span>
          </Link>

          {/* Product Comparison Studio Link */}
          <Link
            to="/compare"
            aria-label="Product comparison studio"
            className="h-10 px-2.5 sm:px-3 rounded-lg hover:bg-slate-100 text-slate-800 text-sm font-semibold inline-flex items-center gap-1.5 transition-colors"
          >
            <Scale className="w-4 h-4" style={{ color: activeFestival.primary }} aria-hidden="true" />
            <span className="hidden xl:inline">Compare</span>
          </Link>

          {/* Group Shopping Room Link */}
          <Link
            to={activeGroupCode ? `/group/${activeGroupCode}` : '/group'}
            aria-label="Real-time group shopping"
            className="h-10 px-2.5 sm:px-3 rounded-lg hover:bg-slate-100 text-slate-800 text-sm font-semibold inline-flex items-center gap-1.5 transition-colors relative"
          >
            <span className="relative inline-flex">
              <Users className="w-4 h-4" style={{ color: activeFestival.primary }} aria-hidden="true" />
              {activeGroupCode && (
                <span className="w-2 h-2 rounded-full bg-emerald-500 absolute -top-0.5 -right-0.5 animate-pulse" />
              )}
            </span>
            <span className="hidden md:inline">Group Shop</span>
          </Link>

          <button
            type="button"
            onClick={onOpenCart}
            aria-label={`Open ${cartLabel} (${totalCount} items)`}
            className="h-10 px-3 sm:px-3.5 rounded-lg hover:bg-slate-100 text-slate-900 text-sm font-semibold inline-flex items-center gap-2 transition-colors relative"
          >
            <span className="relative inline-flex">
              <ShoppingBag className="w-5 h-5 text-slate-800" aria-hidden="true" />
              <span
                className="absolute -top-2 -right-2 min-w-[18px] h-[18px] px-1 rounded-full text-white text-[10px] font-extrabold inline-flex items-center justify-center shadow-xs transition-colors"
                style={{ backgroundColor: activeFestival.ctaBg }}
              >
                {totalCount}
              </span>
            </span>
            <span className="hidden sm:inline">{cartLabel}</span>
          </button>

          <div className="relative" ref={moreRef}>
            <button
              type="button"
              onClick={() => setMoreOpen((prev) => !prev)}
              aria-expanded={moreOpen}
              aria-label={t('moreOptions')}
              className="h-10 w-9 rounded-lg hover:bg-slate-100 text-slate-700 inline-flex items-center justify-center transition-colors"
            >
              <MoreVertical className="w-4 h-4" />
            </button>

            {moreOpen && (
              <div className="absolute right-0 mt-2 w-56 rounded-xl bg-white border border-slate-200 shadow-xl py-1.5 z-50 text-sm text-slate-700">
                <button
                  type="button"
                  onClick={() => {
                    setMoreOpen(false);
                    showToast('24x7 Customer Care is ready to assist you', 'info');
                  }}
                  className="w-full px-4 py-2.5 text-left hover:bg-slate-50 flex items-center gap-3 font-medium"
                >
                  <Headphones className="w-4 h-4 text-[var(--theme-primary)]" aria-hidden="true" />
                  <span>{t('customerCare')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMoreOpen(false);
                    showToast('Price-drop alerts enabled for your browser', 'info');
                  }}
                  className="w-full px-4 py-2.5 text-left hover:bg-slate-50 flex items-center gap-3 font-medium"
                >
                  <Bell className="w-4 h-4 text-[var(--theme-primary)]" aria-hidden="true" />
                  <span>{t('notifications')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMoreOpen(false);
                    showToast('Seller registration opens soon', 'info');
                  }}
                  className="w-full px-4 py-2.5 text-left hover:bg-slate-50 flex items-center gap-3 font-medium xl:hidden"
                >
                  <Store className="w-4 h-4 text-[var(--theme-primary)]" aria-hidden="true" />
                  <span>{t('becomeSeller')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMoreOpen(false);
                    showToast('Mobile shopping experience works right in your browser', 'info');
                  }}
                  className="w-full px-4 py-2.5 text-left hover:bg-slate-50 flex items-center gap-3 font-medium"
                >
                  <Smartphone className="w-4 h-4 text-[var(--theme-primary)]" aria-hidden="true" />
                  <span>{t('downloadApp')}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}

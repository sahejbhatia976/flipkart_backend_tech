import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../lib/api';
import {
  FESTIVAL_THEMES,
  getCalendarFestivalResolution,
} from '../lib/festivalCalendar';
import {
  CURRENCIES,
  LANGUAGES,
  detectLocalePreferences,
  formatMoney,
  translateKey,
} from '../lib/i18n';
import { computeDynamicPricing, getActiveFlashWindow } from '../lib/pricing';
import { setGlobalCurrency } from '../lib/format';

const StoreContext = createContext(null);

const TOKEN_KEY = 'flipkart_mern_token';
const GUEST_CART_KEY = 'flipkart_mern_guest_cart';
const FESTIVAL_PREF_KEY = 'flipkart_festival_theme';
const AMBIENCE_PREF_KEY = 'flipkart_ambience_enabled';
const LANGUAGE_PREF_KEY = 'flipkart_language_pref';
const CURRENCY_PREF_KEY = 'flipkart_currency_pref';
const ACTIVE_GROUP_KEY = 'flipkart_active_group_code';
const FIT_PROFILE_KEY = 'flipkart_fit_profile';

function readStoredFitProfile() {
  try {
    const raw = localStorage.getItem(FIT_PROFILE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function readGuestCart() {
  try {
    const raw = localStorage.getItem(GUEST_CART_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function StoreProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY) || '');
  const [user, setUser] = useState(null);
  const [cartItems, setCartItems] = useState(() => (localStorage.getItem(TOKEN_KEY) ? [] : readGuestCart()));
  const cartItemsRef = useRef(cartItems);
  useEffect(() => {
    cartItemsRef.current = cartItems;
  }, [cartItems]);
  const [rawProducts, setRawProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [flashSlot, setFlashSlot] = useState(() => getActiveFlashWindow().slotIndex);
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [catalogError, setCatalogError] = useState('');
  const [toast, setToast] = useState(null);
  const [festivalOverride, setFestivalOverrideState] = useState(
    () => localStorage.getItem(FESTIVAL_PREF_KEY) || 'auto'
  );
  const [ambienceEnabled, setAmbienceEnabledState] = useState(() => {
    const saved = localStorage.getItem(AMBIENCE_PREF_KEY);
    return saved === null ? true : saved === 'true';
  });
  const [detectedLocale] = useState(() => detectLocalePreferences());
  const [languagePref, setLanguagePrefState] = useState(
    () => localStorage.getItem(LANGUAGE_PREF_KEY) || 'auto'
  );
  const [currencyPref, setCurrencyPrefState] = useState(
    () => localStorage.getItem(CURRENCY_PREF_KEY) || 'auto'
  );
  const [activeGroupCode, setActiveGroupCodeState] = useState(
    () => localStorage.getItem(ACTIVE_GROUP_KEY) || ''
  );
  const [fitProfile, setFitProfileState] = useState(() => readStoredFitProfile());
  const [loaderReplayKey, setLoaderReplayKey] = useState(0);

  const replayFestiveLoader = useCallback(() => {
    setLoaderReplayKey((k) => k + 1);
  }, []);

  const saveFitProfile = useCallback(
    async (metrics) => {
      setFitProfileState(metrics);
      try {
        localStorage.setItem(FIT_PROFILE_KEY, JSON.stringify(metrics));
      } catch {
        // Ignore storage failures
      }
      if (token) {
        try {
          const res = await api.saveFitProfile(token, metrics);
          if (res?.data) {
            setFitProfileState(res.data);
            localStorage.setItem(FIT_PROFILE_KEY, JSON.stringify(res.data));
          }
        } catch {
          // Local save already succeeded
        }
      }
    },
    [token]
  );

  const clearFitProfile = useCallback(async () => {
    setFitProfileState(null);
    try {
      localStorage.removeItem(FIT_PROFILE_KEY);
    } catch {
      // Ignore storage failures
    }
    if (token) {
      try {
        await api.deleteFitProfile(token);
      } catch {
        // Ignore API failure on clear
      }
    }
  }, [token]);

  // Sync saved MongoDB FitProfile when user signs in
  useEffect(() => {
    if (!token) return undefined;
    let active = true;
    (async () => {
      try {
        const res = await api.getFitProfile(token);
        if (active && res?.data) {
          setFitProfileState(res.data);
          localStorage.setItem(FIT_PROFILE_KEY, JSON.stringify(res.data));
        }
      } catch {
        // Keep local profile if unavailable
      }
    })();
    return () => {
      active = false;
    };
  }, [token]);

  const setActiveGroupCode = useCallback((code) => {
    const cleaned = String(code || '').trim().toUpperCase();
    setActiveGroupCodeState(cleaned);
    try {
      if (cleaned) localStorage.setItem(ACTIVE_GROUP_KEY, cleaned);
      else localStorage.removeItem(ACTIVE_GROUP_KEY);
    } catch {
      // Ignore storage failures
    }
  }, []);

  const activeLanguage =
    languagePref !== 'auto' && LANGUAGES[languagePref]
      ? languagePref
      : detectedLocale.language;

  const activeCurrency =
    currencyPref !== 'auto' && CURRENCIES[currencyPref]
      ? currencyPref
      : detectedLocale.currency;

  setGlobalCurrency(activeCurrency);

  const setLanguagePref = useCallback((lang) => {
    setLanguagePrefState(lang);
    try {
      localStorage.setItem(LANGUAGE_PREF_KEY, lang);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const setCurrencyPref = useCallback((curr) => {
    setCurrencyPrefState(curr);
    try {
      localStorage.setItem(CURRENCY_PREF_KEY, curr);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const t = useCallback((key) => translateKey(activeLanguage, key), [activeLanguage]);

  const formatPrice = useCallback(
    (baseAmount) => formatMoney(baseAmount, activeCurrency),
    [activeCurrency]
  );

  const [calendarInfo] = useState(() => getCalendarFestivalResolution());

  const activeFestival = useMemo(() => {
    if (festivalOverride !== 'auto' && FESTIVAL_THEMES[festivalOverride]) {
      return FESTIVAL_THEMES[festivalOverride];
    }
    return calendarInfo.activeTheme;
  }, [festivalOverride, calendarInfo]);

  // Check every 30s whether the 4-hour Lightning Flash Sale window rotated
  useEffect(() => {
    const id = window.setInterval(() => {
      const nextSlot = getActiveFlashWindow().slotIndex;
      setFlashSlot((prev) => (prev !== nextSlot ? nextSlot : prev));
    }, 30000);
    return () => window.clearInterval(id);
  }, []);

  // Recompute live dynamic sale pricing from original MRP whenever festival theme or flash window changes
  const products = useMemo(() => {
    void flashSlot;
    return rawProducts.map((p) => ({
      ...p,
      pricing: computeDynamicPricing(p, activeFestival.id),
    }));
  }, [rawProducts, activeFestival.id, flashSlot]);

  const updateProductRating = useCallback((productId, newRating) => {
    if (!newRating) return;
    setRawProducts((prev) =>
      prev.map((p) => (p._id === productId ? { ...p, rating: newRating } : p))
    );
  }, []);

  useEffect(() => {
    document.documentElement.lang = activeLanguage === 'hi-en' ? 'en-IN' : activeLanguage;
  }, [activeLanguage]);

  const setFestivalOverride = useCallback((themeId) => {
    setFestivalOverrideState(themeId);
    try {
      localStorage.setItem(FESTIVAL_PREF_KEY, themeId);
    } catch {
      // Ignore storage failures
    }
  }, []);

  const setAmbienceEnabled = useCallback((nextVal) => {
    setAmbienceEnabledState(Boolean(nextVal));
    try {
      localStorage.setItem(AMBIENCE_PREF_KEY, String(Boolean(nextVal)));
    } catch {
      // Ignore storage failures
    }
  }, []);

  // Apply dynamic Indian Festival Calendar CSS variables across the entire document
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--theme-primary', activeFestival.primary);
    root.style.setProperty('--theme-primary-dark', activeFestival.primaryDark);
    root.style.setProperty('--theme-secondary', activeFestival.secondary || activeFestival.primary);
    root.style.setProperty('--theme-accent', activeFestival.accent);
    root.style.setProperty('--theme-accent-text', activeFestival.accentText);
    root.style.setProperty('--theme-cta', activeFestival.ctaBg);
    root.style.setProperty('--theme-cta-hover', activeFestival.ctaHover);
    root.style.setProperty('--theme-page-bg', activeFestival.pageBg);
    root.style.setProperty('--theme-surface-tint', activeFestival.surfaceTint);
    root.style.setProperty('--theme-border-tint', activeFestival.borderTint || '#E2E8F0');
  }, [activeFestival]);

  const showToast = useCallback((message, tone = 'success') => {
    const id = Date.now();
    setToast({ id, message, tone });
    setTimeout(() => {
      setToast((curr) => (curr?.id === id ? null : curr));
    }, 3000);
  }, []);

  // Load products & categories from Express + MongoDB
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        setLoadingCatalog(true);
        const [prodList, catList] = await Promise.all([api.getProducts(), api.getCategories()]);
        if (!active) return;
        setRawProducts(Array.isArray(prodList) ? prodList : []);
        setCategories(Array.isArray(catList) ? catList : []);
        setCatalogError('');
      } catch (err) {
        if (!active) return;
        setCatalogError(err.message || 'Unable to load catalog from backend.');
      } finally {
        if (active) setLoadingCatalog(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // Restore session + server cart if JWT token is stored
  useEffect(() => {
    if (!token) return;
    let active = true;
    (async () => {
      try {
        const [{ user: me }, cartRes] = await Promise.all([api.me(token), api.getCart(token)]);
        if (!active) return;
        setUser(me);
        setCartItems(cartRes?.data?.items || []);
      } catch {
        if (!active) return;
        localStorage.removeItem(TOKEN_KEY);
        setToken('');
        setUser(null);
        setCartItems(readGuestCart());
      }
    })();
    return () => {
      active = false;
    };
  }, [token]);

  const syncGuestCartToServer = useCallback(async (authToken) => {
    const guest = readGuestCart();
    for (const item of guest) {
      try {
        await api.addToCart(authToken, item.productId, item.quantity);
      } catch {
        // Ignore single-item merge failure
      }
    }
    localStorage.removeItem(GUEST_CART_KEY);
    const fresh = await api.getCart(authToken);
    setCartItems(fresh?.data?.items || []);
  }, []);

  const login = useCallback(async (email, password) => {
    const res = await api.login({ email, password });
    localStorage.setItem(TOKEN_KEY, res.token);
    setToken(res.token);
    setUser(res.user);
    await syncGuestCartToServer(res.token);
    showToast(`Welcome back, ${res.user.name || res.user.email}`);
    return res.user;
  }, [showToast, syncGuestCartToServer]);

  const signup = useCallback(async (name, email, password) => {
    const res = await api.signup({ name, email, password });
    localStorage.setItem(TOKEN_KEY, res.token);
    setToken(res.token);
    setUser(res.user);
    await syncGuestCartToServer(res.token);
    showToast(`Account created for ${res.user.name || res.user.email}`);
    return res.user;
  }, [showToast, syncGuestCartToServer]);

  const logout = useCallback(() => {
    api.logout().catch(() => {});
    localStorage.removeItem(TOKEN_KEY);
    setToken('');
    setUser(null);
    setCartItems([]);
    showToast('Signed out', 'info');
  }, [showToast]);

  const addToCart = useCallback(async (product, quantity = 1) => {
    const productId = product._id;
    const prevSnapshot = cartItemsRef.current;
    const existing = prevSnapshot.find((i) => i.productId === productId);
    const next = existing
      ? prevSnapshot.map((i) =>
          i.productId === productId ? { ...i, quantity: Math.min(99, i.quantity + quantity) } : i
        )
      : [...prevSnapshot, { productId, quantity }];
    cartItemsRef.current = next;
    setCartItems(next);
    if (!token) localStorage.setItem(GUEST_CART_KEY, JSON.stringify(next));
    showToast(`Added "${product.title}" to cart`);

    if (token) {
      try {
        const res = await api.addToCart(token, productId, quantity);
        setCartItems(res?.data?.items || []);
      } catch (err) {
        setCartItems(prevSnapshot);
        showToast(err?.message || 'Could not add item — reverted', 'info');
      }
    }
  }, [token, showToast]);

  const updateCartQty = useCallback(async (productId, quantity) => {
    const prevSnapshot = cartItemsRef.current;
    const next =
      quantity <= 0
        ? prevSnapshot.filter((i) => i.productId !== productId)
        : prevSnapshot.map((i) => (i.productId === productId ? { ...i, quantity } : i));
    cartItemsRef.current = next;
    setCartItems(next);
    if (!token) localStorage.setItem(GUEST_CART_KEY, JSON.stringify(next));

    if (token) {
      try {
        const res = await api.updateCartItem(token, productId, quantity);
        setCartItems(res?.data?.items || []);
      } catch (err) {
        setCartItems(prevSnapshot);
        showToast(err?.message || 'Could not update quantity — reverted', 'info');
      }
    }
  }, [token, showToast]);

  const removeFromCart = useCallback(async (productId) => {
    const prevSnapshot = cartItemsRef.current;
    const next = prevSnapshot.filter((i) => i.productId !== productId);
    cartItemsRef.current = next;
    setCartItems(next);
    if (!token) localStorage.setItem(GUEST_CART_KEY, JSON.stringify(next));
    showToast('Removed from cart', 'info');

    if (token) {
      try {
        const res = await api.removeCartItem(token, productId);
        setCartItems(res?.data?.items || []);
      } catch (err) {
        setCartItems(prevSnapshot);
        showToast(err?.message || 'Could not remove item — reverted', 'info');
      }
    }
  }, [token, showToast]);

  const clearLocalCartAfterOrder = useCallback(() => {
    setCartItems([]);
    localStorage.removeItem(GUEST_CART_KEY);
  }, []);

  return (
    <StoreContext.Provider
      value={{
        token,
        user,
        products,
        categories,
        cartItems,
        loadingCatalog,
        catalogError,
        toast,
        activeFestival,
        festivalOverride,
        setFestivalOverride,
        ambienceEnabled,
        setAmbienceEnabled,
        calendarInfo,
        languagePref,
        setLanguagePref,
        activeLanguage,
        currencyPref,
        setCurrencyPref,
        activeCurrency,
        detectedLocale,
        activeGroupCode,
        setActiveGroupCode,
        fitProfile,
        saveFitProfile,
        clearFitProfile,
        loaderReplayKey,
        replayFestiveLoader,
        t,
        formatPrice,
        updateProductRating,
        showToast,
        login,
        signup,
        logout,
        addToCart,
        updateCartQty,
        removeFromCart,
        clearLocalCartAfterOrder,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}

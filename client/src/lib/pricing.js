// Client mirror of server/pricing.js so UI prices react instantaneously when
// switching Festival Calendar Themes or when a 4-hour Flash Sale window rotates.
// All prices are strictly computed from the untouched original MRP (product.price).

export const FESTIVAL_BOOST_RULES = {
  christmas: { default: 8, smartphones: 10, fragrances: 12, beauty: 12, furniture: 9, groceries: 6 },
  'year-end': { default: 10, smartphones: 12, fragrances: 10, beauty: 10, furniture: 11, groceries: 7 },
  diwali: { default: 12, smartphones: 16, furniture: 15, fragrances: 13, beauty: 12, groceries: 9 },
  holi: { default: 10, beauty: 14, fragrances: 14, smartphones: 9, furniture: 8, groceries: 8 },
  navratri: { default: 10, beauty: 13, fragrances: 13, furniture: 11, smartphones: 10, groceries: 7 },
  'makar-sankranti': { default: 7, groceries: 11, furniture: 9, beauty: 8, fragrances: 8, smartphones: 7 },
  'republic-day': { default: 9, smartphones: 12, furniture: 10, fragrances: 9, beauty: 9, groceries: 7 },
  'independence-day': { default: 9, smartphones: 12, furniture: 10, fragrances: 9, beauty: 9, groceries: 7 },
  'raksha-bandhan': { default: 8, fragrances: 12, beauty: 12, smartphones: 9, furniture: 8, groceries: 6 },
  classic: { default: 0 },
};

const FLASH_ROTATION_CATEGORIES = [
  'smartphones',
  'fragrances',
  'beauty',
  'furniture',
  'groceries',
];

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
const FLASH_WINDOW_MS = 4 * 60 * 60 * 1000;
const FLASH_EXTRA_PCT = 5;
const MAX_TOTAL_DISCOUNT_PCT = 65;

export function getActiveFlashWindow(nowMs = Date.now()) {
  const istMs = nowMs + IST_OFFSET_MS;
  const slotIndex = Math.floor(istMs / FLASH_WINDOW_MS);
  const slotEndIstMs = (slotIndex + 1) * FLASH_WINDOW_MS;
  const flashEndsAtMs = slotEndIstMs - IST_OFFSET_MS;
  const category = FLASH_ROTATION_CATEGORIES[slotIndex % FLASH_ROTATION_CATEGORIES.length];

  return {
    slotIndex,
    category,
    extraPct: FLASH_EXTRA_PCT,
    flashEndsAtMs,
  };
}

export function computeDynamicPricing(product, festivalId = 'classic', nowMs = Date.now()) {
  const originalPrice = Math.max(0, Number(product?.price) || 0);
  const baseDiscountPct = Math.min(70, Math.max(0, Number(product?.discountPercentage) || 0));
  const category = String(product?.category || '').toLowerCase();

  const rules = FESTIVAL_BOOST_RULES[festivalId] || FESTIVAL_BOOST_RULES.classic;
  const festivalBoostPct =
    rules[category] !== undefined ? rules[category] : rules.default || 0;

  const flash = getActiveFlashWindow(nowMs);
  const isFlashDeal = category === flash.category;
  const flashBoostPct = isFlashDeal ? flash.extraPct : 0;

  const totalDiscountPct = Math.min(
    MAX_TOTAL_DISCOUNT_PCT,
    Math.round(baseDiscountPct + festivalBoostPct + flashBoostPct)
  );

  const baseSalePrice = Math.max(1, Math.round(originalPrice * (1 - baseDiscountPct / 100)));
  const finalPrice = Math.max(1, Math.round(originalPrice * (1 - totalDiscountPct / 100)));
  const savingsAmount = Math.max(0, Math.round(originalPrice - finalPrice));
  const extraSaleSavings = Math.max(0, Math.round(baseSalePrice - finalPrice));

  let saleLabel = 'Everyday Offer';
  if (festivalBoostPct > 0 && isFlashDeal) {
    saleLabel = 'Festival + Flash Drop';
  } else if (festivalBoostPct > 0) {
    saleLabel = 'Festival Sale Price';
  } else if (isFlashDeal) {
    saleLabel = 'Lightning Flash Deal';
  }

  return {
    originalPrice,
    baseDiscountPct: Math.round(baseDiscountPct),
    festivalBoostPct,
    flashBoostPct,
    totalDiscountPct,
    baseSalePrice,
    finalPrice,
    savingsAmount,
    extraSaleSavings,
    isFlashDeal,
    flashCategory: flash.category,
    flashEndsAtMs: flash.flashEndsAtMs,
    festivalId,
    saleLabel,
  };
}

export function formatCountdown(targetMs, nowMs = Date.now()) {
  const diff = Math.max(0, Math.floor((targetMs - nowMs) / 1000));
  const hrs = Math.floor(diff / 3600);
  const mins = Math.floor((diff % 3600) / 60);
  const secs = diff % 60;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

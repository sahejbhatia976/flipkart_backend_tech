// Authoritative server-side Dynamic Sale Pricing Engine
// Always computes live sale prices from the untouched original MongoDB Product.price (MRP).

const FESTIVAL_WINDOWS = [
  { id: "makar-sankranti", start: "2026-01-13", end: "2026-01-16" },
  { id: "republic-day", start: "2026-01-24", end: "2026-01-27" },
  { id: "holi", start: "2026-03-01", end: "2026-03-06" },
  { id: "independence-day", start: "2026-08-13", end: "2026-08-17" },
  { id: "raksha-bandhan", start: "2026-08-25", end: "2026-08-30" },
  { id: "navratri", start: "2026-10-11", end: "2026-10-20" },
  { id: "diwali", start: "2026-11-04", end: "2026-11-12" },
  { id: "christmas", start: "2026-12-20", end: "2026-12-28" },
  { id: "year-end", start: "2026-12-29", end: "2027-01-03" },
  { id: "makar-sankranti", start: "2027-01-13", end: "2027-01-16" },
  { id: "republic-day", start: "2027-01-24", end: "2027-01-27" },
  { id: "holi", start: "2027-03-19", end: "2027-03-24" },
  { id: "independence-day", start: "2027-08-13", end: "2027-08-17" },
  { id: "raksha-bandhan", start: "2027-08-15", end: "2027-08-19" },
  { id: "raksha-bandhan", start: "2027-09-10", end: "2027-09-14" },
  { id: "navratri", start: "2027-09-30", end: "2027-10-09" },
  { id: "diwali", start: "2027-10-26", end: "2027-11-01" },
  { id: "christmas", start: "2027-12-20", end: "2027-12-28" },
  { id: "year-end", start: "2027-12-29", end: "2028-01-03" },
];

const FESTIVAL_BOOST_RULES = {
  christmas: { default: 8, smartphones: 10, fragrances: 12, beauty: 12, furniture: 9, groceries: 6 },
  "year-end": { default: 10, smartphones: 12, fragrances: 10, beauty: 10, furniture: 11, groceries: 7 },
  diwali: { default: 12, smartphones: 16, furniture: 15, fragrances: 13, beauty: 12, groceries: 9 },
  holi: { default: 10, beauty: 14, fragrances: 14, smartphones: 9, furniture: 8, groceries: 8 },
  navratri: { default: 10, beauty: 13, fragrances: 13, furniture: 11, smartphones: 10, groceries: 7 },
  "makar-sankranti": { default: 7, groceries: 11, furniture: 9, beauty: 8, fragrances: 8, smartphones: 7 },
  "republic-day": { default: 9, smartphones: 12, furniture: 10, fragrances: 9, beauty: 9, groceries: 7 },
  "independence-day": { default: 9, smartphones: 12, furniture: 10, fragrances: 9, beauty: 9, groceries: 7 },
  "raksha-bandhan": { default: 8, fragrances: 12, beauty: 12, smartphones: 9, furniture: 8, groceries: 6 },
  classic: { default: 0 },
};

const FLASH_ROTATION_CATEGORIES = [
  "smartphones",
  "fragrances",
  "beauty",
  "furniture",
  "groceries",
];

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
const FLASH_WINDOW_HOURS = 4;
const FLASH_WINDOW_MS = FLASH_WINDOW_HOURS * 60 * 60 * 1000;
const FLASH_EXTRA_PCT = 5;
const MAX_TOTAL_DISCOUNT_PCT = 65;

function getIstIsoDate(nowMs) {
  const ist = new Date(nowMs + IST_OFFSET_MS);
  const y = ist.getUTCFullYear();
  const m = String(ist.getUTCMonth() + 1).padStart(2, "0");
  const d = String(ist.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getActiveFestivalId(nowMs = Date.now()) {
  const iso = getIstIsoDate(nowMs);
  const match = FESTIVAL_WINDOWS.find((w) => iso >= w.start && iso <= w.end);
  return match ? match.id : "classic";
}

function getFlashWindow(nowMs = Date.now()) {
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

function computeDynamicPrice(product, festivalOverrideId, nowMs = Date.now()) {
  const originalPrice = Math.max(0, Number(product?.price) || 0);
  const baseDiscountPct = Math.min(70, Math.max(0, Number(product?.discountPercentage) || 0));
  const category = String(product?.category || "").toLowerCase();

  const festivalId =
    festivalOverrideId && FESTIVAL_BOOST_RULES[festivalOverrideId]
      ? festivalOverrideId
      : getActiveFestivalId(nowMs);

  const rules = FESTIVAL_BOOST_RULES[festivalId] || FESTIVAL_BOOST_RULES.classic;
  const festivalBoostPct =
    rules[category] !== undefined ? rules[category] : rules.default || 0;

  const flash = getFlashWindow(nowMs);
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

  let saleLabel = "Everyday Offer";
  if (festivalBoostPct > 0 && isFlashDeal) {
    saleLabel = "Festival + Flash Drop";
  } else if (festivalBoostPct > 0) {
    saleLabel = "Festival Sale Price";
  } else if (isFlashDeal) {
    saleLabel = "Lightning Flash Deal";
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

function attachDynamicPricing(productDoc, festivalOverrideId, nowMs = Date.now()) {
  const plain =
    productDoc && typeof productDoc.toObject === "function"
      ? productDoc.toObject()
      : { ...productDoc };
  return {
    ...plain,
    pricing: computeDynamicPrice(plain, festivalOverrideId, nowMs),
  };
}

module.exports = {
  FESTIVAL_BOOST_RULES,
  FLASH_ROTATION_CATEGORIES,
  getActiveFestivalId,
  getFlashWindow,
  computeDynamicPrice,
  attachDynamicPricing,
};

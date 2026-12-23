import { formatMoney } from './i18n';

let currentCurrencyCode = 'INR';

export function setGlobalCurrency(code) {
  currentCurrencyCode = code || 'INR';
}

export function getDiscountedPrice(price, discountPercentage = 0) {
  const discounted = price * (1 - discountPercentage / 100);
  return Math.max(1, Math.round(discounted));
}

export function formatCurrency(amount, currencyOverride) {
  return formatMoney(amount, currencyOverride || currentCurrencyCode);
}

export function formatCategoryLabel(category) {
  return String(category || '')
    .replace(/-/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

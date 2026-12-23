import { getDiscountedPrice } from './format';
import { computeProductFit } from './fitMatcher';

// Curated specs for side-by-side hardware & dimensional comparison
const RICH_SPECS = {
  'iphone 9': {
    widthMm: '67.3 mm',
    display: '4.7" Retina HD',
    camera: '12 MP OIS',
    battery: 'Compact All-Day',
    connectivity: '4G LTE / Wi-Fi 6',
  },
  'iphone 13 pro': {
    widthMm: '71.5 mm',
    display: '6.1" Super Retina XDR 120Hz',
    camera: '12 MP Triple Pro + LiDAR',
    battery: '3,095 mAh · Fast Charge',
    connectivity: '5G / MagSafe',
  },
  'samsung galaxy s22': {
    widthMm: '70.6 mm',
    display: '6.1" Dynamic AMOLED 120Hz',
    camera: '50 MP Triple Pro-Grade',
    battery: '3,700 mAh · 25W Fast',
    connectivity: '5G / Wi-Fi 6',
  },
  'pixel 7': {
    widthMm: '73.2 mm',
    display: '6.3" OLED 90Hz',
    camera: '50 MP Octa PD Dual',
    battery: '4,355 mAh · Adaptive',
    connectivity: '5G / Tensor G2',
  },
  'realme xt': {
    widthMm: '75.2 mm',
    display: '6.4" Super AMOLED',
    camera: '64 MP Quad AI',
    battery: '4,000 mAh · 20W VOOC',
    connectivity: '4G Dual SIM / USB-C',
  },
  'annibale colombo bed': {
    footprint: '195 × 210 cm',
    capacity: 'Up to 260 kg',
    material: 'Solid Italian Hardwood',
  },
  'annibale colombo sofa': {
    footprint: '225 × 96 cm',
    capacity: 'Up to 320 kg',
    material: 'Velvet Upholstery & Oak',
  },
  'bedside table african cherry': {
    footprint: '52 × 42 cm',
    capacity: 'Up to 60 kg',
    material: 'African Cherry Veneer',
  },
  'knoll saarinen executive conference chair': {
    footprint: '66 × 64 cm',
    capacity: 'Up to 135 kg',
    material: 'Molded Shell & Steel',
  },
  'wooden bathroom sink with mirror': {
    footprint: '90 × 50 cm',
    capacity: 'Up to 120 kg',
    material: 'Treated Teak & Glass',
  },
};

export function enrichForComparison(products, fitProfile) {
  return products.map((p) => {
    const originalPrice = Math.max(0, Number(p.price) || 0);
    const finalPrice = p.pricing?.finalPrice ?? getDiscountedPrice(originalPrice, p.discountPercentage);
    const totalDiscountPct = p.pricing?.totalDiscountPct ?? Math.round(p.discountPercentage || 0);
    const baseDiscountPct = p.pricing?.baseDiscountPct ?? Math.round(p.discountPercentage || 0);
    const festivalBoostPct = p.pricing?.festivalBoostPct ?? 0;
    const flashBoostPct = p.pricing?.flashBoostPct ?? 0;
    const savingsAmount = Math.max(0, originalPrice - finalPrice);
    const rating = Number(p.rating ?? 4.5);
    const fit = fitProfile ? computeProductFit(p, fitProfile) : null;

    // Normalized composite value score (0-100)
    const ratingComponent = (rating / 5) * 45;
    const discountComponent = Math.min(35, totalDiscountPct * 1.15);
    const fitComponent = fit ? (fit.score / 100) * 20 : 12;
    const overallScore = Math.min(99, Math.round(ratingComponent + discountComponent + fitComponent));

    const richSpec = RICH_SPECS[String(p.title || '').toLowerCase().trim()] || {};

    return {
      product: p,
      _id: p._id,
      title: p.title,
      brand: p.brand || p.category,
      category: p.category,
      thumbnail: p.thumbnail || p.images?.[0],
      originalPrice,
      finalPrice,
      totalDiscountPct,
      baseDiscountPct,
      festivalBoostPct,
      flashBoostPct,
      savingsAmount,
      rating,
      stock: Number(p.stock ?? 0),
      saleLabel: p.pricing?.saleLabel || 'Standard Offer',
      isFlashDeal: Boolean(p.pricing?.isFlashDeal),
      fit,
      overallScore,
      richSpec,
    };
  });
}

export function findComparisonWinners(enriched) {
  if (!enriched.length) {
    return { bestValueId: null, topRatedId: null, lowestPriceId: null, bestFitId: null };
  }
  const bestValueId = enriched.reduce((a, b) => (b.overallScore > a.overallScore ? b : a))._id;
  const topRatedId = enriched.reduce((a, b) => (b.rating > a.rating ? b : a))._id;
  const lowestPriceId = enriched.reduce((a, b) => (b.finalPrice < a.finalPrice ? b : a))._id;
  const withFit = enriched.filter((x) => x.fit);
  const bestFitId =
    withFit.length > 0
      ? withFit.reduce((a, b) => (b.fit.score > a.fit.score ? b : a))._id
      : null;

  return { bestValueId, topRatedId, lowestPriceId, bestFitId };
}

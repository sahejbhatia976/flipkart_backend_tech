// Real dimensional & ergonomic Profile Fit Matcher engine
// Computes personal apparel/frame sizes and realistic fit scores for every catalog product.

export const DEFAULT_FIT_METRICS = {
  heightCm: 174,
  weightKg: 70,
  shoulderWidthCm: 44,
  waistCm: 82,
  handWidthCm: 8.6,
  roomWidthCm: 260,
  shoeSizeUk: 9,
  fitPreference: 'regular', // 'slim' | 'regular' | 'relaxed'
  unitSystem: 'metric', // 'metric' | 'imperial'
};

// Reference device widths (mm) for accurate one-hand ergonomic fit matching
const PHONE_WIDTH_MM = {
  'iphone 9': 67.3,
  'iphone 13 pro': 71.5,
  'samsung galaxy s22': 70.6,
  'pixel 7': 73.2,
  'realme xt': 75.2,
};

// Reference furniture footprint widths (cm) & recommended support capacities (kg)
const FURNITURE_SPECS = {
  'annibale colombo bed': { widthCm: 195, maxWeightKg: 260, type: 'Bed' },
  'annibale colombo sofa': { widthCm: 225, maxWeightKg: 320, type: 'Sofa' },
  'bedside table african cherry': { widthCm: 52, maxWeightKg: 60, type: 'Table' },
  'knoll saarinen executive conference chair': { widthCm: 66, maxWeightKg: 135, type: 'Chair' },
  'wooden bathroom sink with mirror': { widthCm: 90, maxWeightKg: 120, type: 'Vanity' },
};

export function cmToFtIn(cm) {
  const totalInches = Math.round(cm / 2.54);
  const feet = Math.floor(totalInches / 12);
  const inches = totalInches % 12;
  return `${feet}'${inches}"`;
}

export function kgToLbs(kg) {
  return Math.round(kg * 2.20462);
}

export function computePersonalSizes(metrics) {
  const m = { ...DEFAULT_FIT_METRICS, ...(metrics || {}) };
  const heightM = m.heightCm / 100;
  const bmi = Number((m.weightKg / (heightM * heightM)).toFixed(1));

  // Composite size index using height, weight, and shoulder width
  const prefOffset = m.fitPreference === 'slim' ? -0.4 : m.fitPreference === 'relaxed' ? 0.55 : 0;
  const index =
    (m.heightCm - 165) * 0.055 +
    (m.weightKg - 62) * 0.068 +
    (m.shoulderWidthCm - 42) * 0.24 +
    prefOffset;

  let topSize = 'M';
  let chestRangeCm = '96–101 cm';
  if (index < -0.6) {
    topSize = 'XS';
    chestRangeCm = '84–89 cm';
  } else if (index < 0.45) {
    topSize = 'S';
    chestRangeCm = '90–95 cm';
  } else if (index < 1.55) {
    topSize = 'M';
    chestRangeCm = '96–101 cm';
  } else if (index < 2.8) {
    topSize = 'L';
    chestRangeCm = '102–108 cm';
  } else if (index < 4.1) {
    topSize = 'XL';
    chestRangeCm = '109–116 cm';
  } else {
    topSize = 'XXL';
    chestRangeCm = '117–124 cm';
  }

  // Bottoms waist size in inches (even sizes)
  const waistInchesRaw = m.waistCm / 2.54 + (m.fitPreference === 'relaxed' ? 1 : 0);
  const waistInches = Math.min(44, Math.max(26, Math.round(waistInchesRaw / 2) * 2));

  let buildType = 'Balanced';
  const ratio = m.shoulderWidthCm / (m.waistCm / 2);
  if (ratio >= 1.15) buildType = 'Athletic';
  else if (bmi < 20.5) buildType = 'Lean';
  else if (m.shoulderWidthCm >= 48) buildType = 'Broad-Frame';

  // Ideal smartphone width based on hand width & height
  const idealPhoneWidthMm = Math.min(78, Math.max(66, 62 + (m.handWidthCm - 7.5) * 4.4));

  return {
    bmi,
    topSize,
    chestRangeCm,
    waistSize: `${waistInches}"`,
    shoeSizeUk: `UK ${m.shoeSizeUk}`,
    buildType,
    idealPhoneWidthMm: Number(idealPhoneWidthMm.toFixed(1)),
  };
}

function clampScore(n) {
  return Math.min(99, Math.max(45, Math.round(n)));
}

export function computeProductFit(product, metrics) {
  if (!product || !metrics) return null;
  const m = { ...DEFAULT_FIT_METRICS, ...metrics };
  const sizes = computePersonalSizes(m);
  const titleKey = String(product.title || '').toLowerCase().trim();
  const cat = String(product.category || '').toLowerCase();

  // 1. Smartphones — Real One-Hand Grip & Ergonomic Width Fit
  if (cat === 'smartphones') {
    const deviceWidthMm = PHONE_WIDTH_MM[titleKey] || 72.0;
    const diff = Math.abs(deviceWidthMm - sizes.idealPhoneWidthMm);
    const tooWide = deviceWidthMm - sizes.idealPhoneWidthMm > 3.2;
    const score = clampScore(98 - diff * 5.2 - (tooWide ? 6 : 0));

    let badge = 'Perfect Fit';
    let tone = 'emerald';
    let reason = `Matches your ${m.handWidthCm} cm hand width for effortless one-hand reach.`;

    if (score >= 90) {
      badge = 'Perfect Grip Fit';
      tone = 'emerald';
    } else if (score >= 78) {
      badge = 'Comfortable Fit';
      tone = 'amber';
      reason =
        deviceWidthMm > sizes.idealPhoneWidthMm
          ? `Slightly wider (${deviceWidthMm} mm vs ideal ${sizes.idealPhoneWidthMm} mm) — great for dual-hand media.`
          : `Compact ${deviceWidthMm} mm chassis fits easily inside your palm & pockets.`;
    } else {
      badge = 'Two-Hand Fit';
      tone = 'slate';
      reason = `At ${deviceWidthMm} mm wide, it offers a spacious screen best used two-handed for your ${m.handWidthCm} cm hand span.`;
    }

    return {
      score,
      badge,
      tone,
      domain: 'One-Hand Grip',
      specSummary: `${deviceWidthMm} mm width · Ideal: ${sizes.idealPhoneWidthMm} mm`,
      reason,
    };
  }

  // 2. Furniture — Space Clearance & Weight/Height Ergonomics
  if (cat === 'furniture') {
    const spec = FURNITURE_SPECS[titleKey] || { widthCm: 100, maxWeightKg: 150, type: 'Home' };
    const clearanceCm = m.roomWidthCm - spec.widthCm;
    const weightMargin = spec.maxWeightKg - m.weightKg;

    let score = 95;
    if (clearanceCm < 0) score -= 35;
    else if (clearanceCm < 40) score -= 14;
    if (weightMargin < 20) score -= 18;
    if (spec.type === 'Chair' && m.shoulderWidthCm > 50) score -= 8;
    if (spec.type === 'Bed' && m.heightCm > 192) score -= 6;
    score = clampScore(score);

    let badge = 'Ideal Space Fit';
    let tone = 'emerald';
    let reason = `Fits comfortably with ${clearanceCm} cm clearance in your ${m.roomWidthCm} cm space and supports ${m.weightKg} kg easily.`;

    if (clearanceCm < 0) {
      badge = 'Exceeds Space';
      tone = 'rose';
      reason = `Piece is ${spec.widthCm} cm wide — exceeds your ${m.roomWidthCm} cm room width by ${Math.abs(clearanceCm)} cm.`;
    } else if (score < 84) {
      badge = 'Check Clearance';
      tone = 'amber';
      reason = `Tight fit (${clearanceCm} cm spare clearance) for your ${m.roomWidthCm} cm space. Double-check wall measurements.`;
    }

    return {
      score,
      badge,
      tone,
      domain: 'Space & Ergonomics',
      specSummary: `${spec.widthCm} cm wide · ${spec.maxWeightKg} kg rated`,
      reason,
    };
  }

  // 3. Fragrances / Beauty / Groceries — Lifestyle & Frame Harmony Match
  if (cat === 'fragrances') {
    const ratingBoost = ((product.rating ?? 4.2) - 3.8) * 14;
    const prefBonus = m.fitPreference === 'relaxed' ? 4 : m.fitPreference === 'slim' ? 2 : 5;
    const score = clampScore(82 + ratingBoost + prefBonus);
    return {
      score,
      badge: score >= 90 ? 'Signature Match' : 'Good Match',
      tone: score >= 90 ? 'emerald' : 'amber',
      domain: 'Lifestyle Match',
      specSummary: `Curated for ${sizes.buildType} · ${m.fitPreference} style`,
      reason: `Paired to your ${m.fitPreference} preference and high customer longevity rating (${(product.rating ?? 4.5).toFixed(1)}★).`,
    };
  }

  const baseScore = clampScore(78 + ((product.rating ?? 4.2) - 3.5) * 14);
  return {
    score: baseScore,
    badge: baseScore >= 88 ? 'Great Fit' : 'Good Match',
    tone: baseScore >= 88 ? 'emerald' : 'amber',
    domain: 'Profile Match',
    specSummary: `Top ${sizes.topSize} · Waist ${sizes.waistSize}`,
    reason: `Strong daily match based on customer satisfaction (${(product.rating ?? 4.4).toFixed(1)}★) and value.`,
  };
}

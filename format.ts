import { CurrencyCode, NumberSystem } from '../types/studio';

export function formatStudioNumber(
  value: number,
  system: NumberSystem = 'indian',
  options?: { compact?: boolean; signed?: boolean }
): string {
  const sign = options?.signed && value > 0 ? '+' : value < 0 ? '-' : '';
  const abs = Math.abs(value);

  if (options?.compact === false) {
    return sign + abs.toLocaleString(system === 'indian' ? 'en-IN' : 'en-US');
  }

  if (system === 'indian') {
    if (abs >= 10_000_000) {
      return `${sign}${(abs / 10_000_000).toFixed(1).replace(/\.0$/, '')} cr`;
    }
    if (abs >= 100_000) {
      const lakhs = abs / 100_000;
      return `${sign}${lakhs >= 100 ? Math.round(lakhs) : lakhs.toFixed(1)} lakh`;
    }
    if (abs >= 1_000) {
      const k = abs / 1_000;
      return `${sign}${k >= 100 ? Math.round(k) : k.toFixed(1).replace(/\.0$/, '')}K`;
    }
    return `${sign}${abs.toLocaleString('en-IN')}`;
  } else {
    if (abs >= 1_000_000_000) {
      return `${sign}${(abs / 1_000_000_000).toFixed(1).replace(/\.0$/, '')}B`;
    }
    if (abs >= 1_000_000) {
      return `${sign}${(abs / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
    }
    if (abs >= 1_000) {
      const k = abs / 1_000;
      return `${sign}${k >= 100 ? Math.round(k) : k.toFixed(1).replace(/\.0$/, '')}K`;
    }
    return `${sign}${abs.toLocaleString('en-US')}`;
  }
}

export function formatExactSubscribers(value: number, system: NumberSystem = 'indian'): string {
  if (value < 10_000) {
    return value.toLocaleString(system === 'indian' ? 'en-IN' : 'en-US');
  }
  return formatStudioNumber(value, system);
}

export function getCurrencySymbol(currency: CurrencyCode): string {
  switch (currency) {
    case 'INR':
      return '₹';
    case 'EUR':
      return '€';
    default:
      return '$';
  }
}

export function formatCurrency(amount: number, currency: CurrencyCode): string {
  const sym = getCurrencySymbol(currency);
  const locale = currency === 'INR' ? 'en-IN' : 'en-US';
  return `${sym}${amount.toLocaleString(locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function isSafeMediaUrl(url: string | undefined | null): boolean {
  if (!url) return false;
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(url)) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

/** Generate a realistic 28-point curve matching a target total */
export function generateSeriesForTotal(
  total: number,
  pattern: 'spiky' | 'steady' | 'rising' | 'cumulative' = 'spiky',
  points = 28
): number[] {
  if (total <= 0) return Array(points).fill(0);

  if (pattern === 'cumulative') {
    const arr: number[] = [];
    for (let i = 0; i < points; i++) {
      const t = i / (points - 1);
      const val = Math.round(total * (0.04 + 0.96 * Math.pow(t, 1.35)));
      arr.push(val);
    }
    return arr;
  }

  const baseWeights: number[] = [];
  for (let i = 0; i < points; i++) {
    if (pattern === 'spiky') {
      const wave =
        i === 6
          ? 3.4
          : i === 9
          ? 2.2
          : i === 13
          ? 1.9
          : i === 18
          ? 2.6
          : i === 22
          ? 1.5
          : 0.25 + ((i * 7 + 3) % 10) * 0.08;
      baseWeights.push(wave);
    } else if (pattern === 'rising') {
      const trend = 0.35 + (i / points) * 1.45 + (((i * 5) % 7) - 3) * 0.08;
      baseWeights.push(Math.max(0.1, trend));
    } else {
      const steady = 0.8 + Math.sin(i * 0.6) * 0.25 + (((i * 3) % 5) - 2) * 0.06;
      baseWeights.push(Math.max(0.2, steady));
    }
  }

  const weightSum = baseWeights.reduce((a, b) => a + b, 0);
  return baseWeights.map((w) => Math.max(0, Math.round((w / weightSum) * total)));
}

export function scaleSeriesToTotal(existing: number[], newTotal: number): number[] {
  const sum = existing.reduce((a, b) => a + b, 0);
  if (sum <= 0) return generateSeriesForTotal(newTotal, 'spiky', existing.length || 28);
  const ratio = newTotal / sum;
  return existing.map((v) => Math.max(0, Math.round(v * ratio)));
}

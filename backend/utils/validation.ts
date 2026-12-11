export const VALID_ORDER_STATUSES = [
  'Pending',
  'Confirmed',
  'Shipped',
  'Delivered',
  'Cancelled',
] as const;

export type OrderStatus = (typeof VALID_ORDER_STATUSES)[number];

export function isNonEmptyString(val: unknown, maxLen = 500): val is string {
  return typeof val === 'string' && val.trim().length > 0 && val.trim().length <= maxLen;
}

export function isValidEmail(val: unknown): val is string {
  if (typeof val !== 'string') return false;
  const trimmed = val.trim();
  return trimmed.length <= 190 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
}

export function parsePositiveInt(val: unknown): number | null {
  const num = Number(val);
  if (!Number.isInteger(num) || num <= 0) return null;
  return num;
}

export function parseNonNegativeInt(val: unknown): number | null {
  const num = Number(val);
  if (!Number.isInteger(num) || num < 0) return null;
  return num;
}

export function parsePositivePrice(val: unknown): number | null {
  const num = Number(val);
  if (!Number.isFinite(num) || num <= 0 || num > 1_000_000) return null;
  return Math.round(num * 100) / 100;
}

export function sanitizeImageUrl(val: unknown): string | null {
  if (typeof val !== 'string') return null;
  const trimmed = val.trim();
  if (!trimmed || trimmed.length > 500) return null;

  // Allow safe internal asset paths, uploaded files, and SVG illustration keys
  if (
    trimmed.startsWith('/src/assets/') ||
    trimmed.startsWith('/uploads/') ||
    trimmed.startsWith('svg://')
  ) {
    return trimmed;
  }

  // Allow strictly https:// or http:// external URLs (block javascript:, data:, vbscript:)
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return trimmed;
    }
    return null;
  } catch {
    return null;
  }
}

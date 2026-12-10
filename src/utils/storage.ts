export const STORAGE_KEYS = {
  bag: 'posterpop_v1_bag',
  orders: 'posterpop_v1_orders',
  quotes: 'posterpop_v1_quotes',
  inquiries: 'posterpop_v1_inquiries',
} as const;

export function sanitizeInput(value: string, maxLen = 200): string {
  return String(value ?? '')
    .replace(/[\u0000-\u001F\u007F<>]/g, '')
    .trim()
    .slice(0, maxLen);
}

export function isValidIndianMobile(raw: string): boolean {
  const digits = String(raw ?? '').replace(/\D/g, '');
  if (digits.length === 10) return /^[6-9]\d{9}$/.test(digits);
  if (digits.length === 12 && digits.startsWith('91')) {
    return /^[6-9]\d{9}$/.test(digits.slice(2));
  }
  return false;
}

export function readStorageList<T>(key: string): T[] {
  try {
    if (typeof localStorage === 'undefined') return [];
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

export function writeStorageList<T>(key: string, items: T[]): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(key, JSON.stringify(items.slice(0, 50)));
  } catch {
    // Ignore storage quota errors
  }
}

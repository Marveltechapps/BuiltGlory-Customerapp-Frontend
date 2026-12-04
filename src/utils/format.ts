/** Indian number grouping, e.g. 8500000 → 85,00,000 (toLocaleString('en-IN')). */
export function groupIN(n: number): string {
  const neg = n < 0;
  const [int, dec] = Math.abs(Math.round(n * 100) / 100).toString().split('.');
  const last3 = int.slice(-3);
  const rest = int.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  const out = (rest ? rest + ',' : '') + last3 + (dec ? '.' + dec : '');
  return (neg ? '-' : '') + out;
}

/** Price label used across the design: ₹ 85 L, ₹ 2.45 Cr, ₹ 5,862. */
export function formatINR(n: number | null | undefined): string {
  if (n == null || !Number.isFinite(n)) return '—';
  if (n >= 10000000) return `₹ ${(n / 10000000).toFixed(2).replace(/\.00$/, '')} Cr`;
  if (n >= 100000) return `₹ ${(n / 100000).toFixed(2).replace(/\.00$/, '')} L`;
  return `₹ ${groupIN(n)}`;
}

export function formatRupees(n: number): string {
  return `₹ ${groupIN(n)}`;
}

export function fromIsoDate(iso: string): Date {
  const [year, month, day] = iso.slice(0, 10).split('-').map(part => parseInt(part, 10) || 0);
  return new Date(year, month - 1, day);
}

export function isoDate(value: Date): string {
  return `${value.getFullYear()}-${pad2(value.getMonth() + 1)}-${pad2(value.getDate())}`;
}

export function dateKey(value: string | Date): string {
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}/.test(value)) return value.slice(0, 10);
  return isoDate(value instanceof Date ? value : new Date(value));
}

export function timeAgo(value: Date | string | null | undefined, now = Date.now()): string {
  if (!value) return '';
  const time = value instanceof Date ? value.getTime() : new Date(value).getTime();
  if (!Number.isFinite(time)) return '';
  const diff = Math.max(0, now - time);
  if (diff < 60_000) return 'Just now';
  if (diff < 24 * 3_600_000) return `${Math.floor(diff / 3_600_000)}h ago`;
  if (diff < 48 * 3_600_000) return 'Yesterday';
  return `${Math.floor(diff / 86_400_000)} days ago`;
}

export function shortAge(value: Date, now = Date.now()): string {
  const diff = Math.max(0, now - value.getTime());
  if (diff < 24 * 3_600_000) return `${Math.max(1, Math.floor(diff / 3_600_000))}h`;
  return `${Math.floor(diff / 86_400_000)}d`;
}

export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const DAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function asDate(value: string | Date | null | undefined): Date | null {
  if (value == null || value === '') return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isFinite(date.getTime()) ? date : null;
}

export function toDate(value: string | Date | null | undefined): Date {
  return asDate(value) ?? new Date(NaN);
}

export function formatShortDate(value: string | Date | null | undefined): string {
  const date = asDate(value);
  if (!date) return '';
  return `${MONTHS[date.getMonth()]} ${date.getDate()}`;
}

export function formatLongDate(value: string | Date | null | undefined): string {
  const date = asDate(value);
  if (!date) return '';
  return `${MONTHS[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
}

export function formatDate(value: string | Date | null | undefined): string {
  return formatShortDate(value);
}

export function formatTime(value: string | Date | null | undefined): string {
  const date = asDate(value);
  if (!date) return '';
  const suffix = date.getHours() >= 12 ? 'PM' : 'AM';
  const hours = date.getHours() % 12 || 12;
  return `${hours}:${pad2(date.getMinutes())} ${suffix}`;
}

export function formatDateTime(value: string | Date | null | undefined): string {
  const date = formatShortDate(value);
  const time = formatTime(value);
  if (date && time) return `${date}, ${time}`;
  return date || time;
}

export function dayBucket(value: Date, now = new Date()): string {
  const start = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const days = Math.round((start(now) - start(value)) / 86_400_000);
  if (days <= 0) return 'Today';
  if (days === 1) return 'Yesterday';
  return `${MONTHS[value.getMonth()]} ${value.getDate()}`;
}

export function formatPhone(value: string | null | undefined): string {
  const digits = String(value || '').replace(/\D/g, '');
  const local = digits.length > 10 ? digits.slice(-10) : digits;
  if (local.length !== 10) return value ? String(value) : '';
  return `+91 ${local.slice(0, 5)} ${local.slice(5)}`;
}

export function initials(name: string | null | undefined): string {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'BG';
  const last = parts.length > 1 ? parts[parts.length - 1][0] : '';
  return `${parts[0][0]}${last}`.toUpperCase();
}

export function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

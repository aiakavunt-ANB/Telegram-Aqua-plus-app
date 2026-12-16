import type { Lang } from './types';

/** Tailwind klasslarni shartli birlashtirish */
export function cn(...parts: unknown[]): string {
  return parts.filter((p): p is string => typeof p === 'string' && p.length > 0).join(' ');
}

/** Valyuta belgisi — NEXT_PUBLIC_CURRENCY orqali o'zgartiriladi (default: TL) */
export const CURRENCY = process.env.NEXT_PUBLIC_CURRENCY || 'TL';

/** 6900 → "6.900" (turkcha ming ajratgich) */
export function money(n: number | string | undefined | null): string {
  return Number(n || 0).toLocaleString('tr-TR');
}

/** Narxni valyuta bilan: "6.900 TL" yoki "Kelishilgan holda" */
export function priceLabel(n: number, lang: Lang, freeText?: string): string {
  if (!n || n <= 0) return freeText ?? (lang === 'ru' ? 'Договорная' : 'Kelishilgan holda');
  return `${money(n)} ${CURRENCY}`;
}

/** Chegirma foizi */
export function discountPercent(price: number, oldPrice: number): number | null {
  if (!oldPrice || !price || oldPrice <= price) return null;
  return Math.round(((oldPrice - price) / oldPrice) * 100);
}

/**
 * Mamlakat kodi. NEXT_PUBLIC_PHONE_CC orqali o'zgartiriladi (default: 90 — Turkiya).
 * Masalan O'zbekiston uchun: NEXT_PUBLIC_PHONE_CC=998
 */
export const PHONE_CC = (process.env.NEXT_PUBLIC_PHONE_CC || '90').replace(/\D/g, '');

/** Raqamni formatlash: +90 532 123 45 67 */
export function formatPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  const d = digits.startsWith(PHONE_CC) ? digits.slice(PHONE_CC.length) : digits;
  const p = d.slice(0, 10);
  // 3-3-2-2 (TR) yoki 2-3-2-2 (UZ) — kod uzunligiga qarab
  const g = PHONE_CC === '998' ? [2, 3, 2, 2] : [3, 3, 2, 2];
  const parts: string[] = [];
  let i = 0;
  for (const n of g) {
    const chunk = p.slice(i, i + n);
    if (!chunk) break;
    parts.push(chunk);
    i += n;
  }
  return `+${PHONE_CC}${parts.length ? ' ' + parts.join(' ') : ''}`;
}

/** Forma uchun namuna: "+90 532 123 45 67" */
export function phonePlaceholder(): string {
  return PHONE_CC === '998' ? '+998 90 123 45 67' : '+90 532 123 45 67';
}

export function isValidPhone(raw: string): boolean {
  const digits = raw.replace(/\D/g, '');
  // Mamlakat kodi bilan 9–15 raqam; boshqa davlat raqamlariga ham ruxsat
  return digits.length >= 9 && digits.length <= 15;
}

/** "2026-12-15" → "15.12.2026" */
export function formatDate(iso: string | Date, lang: Lang = 'uz'): string {
  const d = typeof iso === 'string' ? new Date(iso) : iso;
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString(lang === 'ru' ? 'ru-RU' : 'ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export function formatDateTime(iso: string | Date, lang: Lang = 'uz'): string {
  const d = typeof iso === 'string' ? new Date(iso) : iso;
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/** Bugundan boshlab N kun uchun YYYY-MM-DD */
export function dateInputValue(offsetDays = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

/** Rasm URL'ini to'liq qiladi */
export function imageUrl(src: string | undefined | null): string {
  if (!src) return '';
  if (/^(https?:)?\/\//.test(src) || src.startsWith('data:')) return src;
  const base = (process.env.NEXT_PUBLIC_API_URL || '').replace(/\/+$/, '');
  return `${base}${src.startsWith('/') ? '' : '/'}${src}`;
}

/** Matndagi *qalin* va qator uzilishlarini HTML'ga aylantirish (xavfsiz) */
export function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string
  );
}

export function simpleMarkdown(text: string): string {
  return escapeHtml(text)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<strong>$1</strong>')
    .replace(/\n/g, '<br/>');
}

export function debounce<T extends (...args: any[]) => void>(fn: T, ms = 300) {
  let timer: ReturnType<typeof setTimeout>;
  return (...args: Parameters<T>) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), ms);
  };
}

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Kichik, chiroyli initsiallar avatar uchun */
export function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('');
}

export const STATUS_COLOR: Record<string, string> = {
  new: 'bg-aqua-100 text-aqua-800 border-aqua-200',
  confirmed: 'bg-indigo-100 text-indigo-800 border-indigo-200',
  in_progress: 'bg-amber-100 text-amber-800 border-amber-200',
  done: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  cancelled: 'bg-red-100 text-red-700 border-red-200',
};

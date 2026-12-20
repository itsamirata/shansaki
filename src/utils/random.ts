const PERSIAN_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];

/** Secure uniform random float in [0, 1) */
export function secureRandom(): number {
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const arr = new Uint32Array(1);
    crypto.getRandomValues(arr);
    return arr[0] / (0xffffffff + 1);
  }
  return Math.random();
}

/** Secure random integer in [min, max] inclusive */
export function randomInt(min: number, max: number): number {
  const lo = Math.ceil(Math.min(min, max));
  const hi = Math.floor(Math.max(min, max));
  return Math.floor(secureRandom() * (hi - lo + 1)) + lo;
}

/** Pick one random item from a non-empty array */
export function pickRandom<T>(items: T[]): T {
  return items[randomInt(0, items.length - 1)];
}

/** Fisher-Yates shuffle returning a new array */
export function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(secureRandom() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/** Deterministic integer hash for daily lucky number */
export function hashString(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash);
}

/** Convert ASCII digits to Persian digits */
export function toPersianDigits(value: number | string): string {
  return String(value).replace(/\d/g, (d) => PERSIAN_DIGITS[Number(d)]);
}

/** Convert Persian/Arabic digits in user input to ASCII digits */
export function toEnglishDigits(value: string): string {
  return value
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 1776))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 1632));
}

/** Parse multiline or comma-separated list cleanly */
export function parseListInput(text: string): string[] {
  return text
    .split(/[\n\r,،]+/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

/** Format timestamp as friendly Persian relative string */
export function formatPersianTime(ts: number): string {
  const diffSec = Math.floor((Date.now() - ts) / 1000);
  if (diffSec < 45) return 'همین الان';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${toPersianDigits(diffMin)} دقیقه پیش`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${toPersianDigits(diffHour)} ساعت پیش`;
  const diffDay = Math.floor(diffHour / 24);
  if (diffDay === 1) return 'دیروز';
  if (diffDay < 7) return `${toPersianDigits(diffDay)} روز پیش`;
  try {
    return new Intl.DateTimeFormat('fa-IR', {
      month: 'short',
      day: 'numeric',
    }).format(new Date(ts));
  } catch {
    return `${toPersianDigits(diffDay)} روز پیش`;
  }
}

/** Generate a random HEX color and approximate Persian name */
export function generateRandomColor(): {
  hex: string;
  rgb: string;
  name: string;
  isLight: boolean;
} {
  const h = randomInt(0, 359);
  const s = randomInt(48, 88);
  const l = randomInt(32, 68);
  const { r, g, b } = hslToRgb(h, s, l);
  const hex =
    '#' +
    [r, g, b]
      .map((n) => n.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase();
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;

  let name = 'آبی';
  if (h < 15 || h >= 345) name = l < 44 ? 'زرشکی' : 'قرمز';
  else if (h < 35) name = l < 46 ? 'مسی' : 'نارنجی';
  else if (h < 58) name = 'زرد طلایی';
  else if (h < 85) name = 'سبز لیمویی';
  else if (h < 148) name = l < 44 ? 'سبز یشمی' : 'سبز زمردی';
  else if (h < 176) name = 'سبزآبی';
  else if (h < 200) name = 'فیروزه‌ای';
  else if (h < 224) name = 'آبی آسمانی';
  else if (h < 252) name = l < 42 ? 'آبی کاربنی' : 'آبی نیلی';
  else if (h < 284) name = l > 56 ? 'یاسی' : 'بنفش';
  else if (h < 322) name = 'ارغوانی';
  else name = 'صورتی';

  return {
    hex,
    rgb: `${r}, ${g}, ${b}`,
    name,
    isLight: luminance > 0.62,
  };
}

function hslToRgb(h: number, s: number, l: number): { r: number; g: number; b: number } {
  const sn = s / 100;
  const ln = l / 100;
  const k = (n: number) => (n + h / 30) % 12;
  const a = sn * Math.min(ln, 1 - ln);
  const f = (n: number) => ln - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return {
    r: Math.round(255 * f(0)),
    g: Math.round(255 * f(8)),
    b: Math.round(255 * f(4)),
  };
}

import type { ToolMeta } from '../types/app';

export const TOOLS: ToolMeta[] = [
  {
    id: 'wheel',
    title: 'گردونه شانس',
    subtitle: 'چرخش جذاب و انتخاب برنده',
    category: 'primary',
    accent: 'from-cyan-400 via-sky-500 to-blue-600',
    glowColor: 'rgba(34, 211, 238, 0.25)',
  },
  {
    id: 'dice',
    title: 'تاس',
    subtitle: 'تاس شش‌وجهی و چندوجهی',
    category: 'primary',
    accent: 'from-blue-400 via-indigo-500 to-violet-600',
    glowColor: 'rgba(99, 102, 241, 0.25)',
  },
  {
    id: 'coin',
    title: 'شیر یا خط',
    subtitle: 'پرتاب سکه سه‌بعدی و سریع',
    category: 'primary',
    accent: 'from-teal-400 via-cyan-500 to-blue-500',
    glowColor: 'rgba(45, 212, 191, 0.25)',
  },
  {
    id: 'raffle',
    title: 'قرعه‌کشی',
    subtitle: 'انتخاب چند برنده بدون تکرار',
    category: 'primary',
    accent: 'from-violet-400 via-purple-500 to-indigo-600',
    glowColor: 'rgba(139, 92, 246, 0.25)',
  },
  {
    id: 'number',
    title: 'عدد تصادفی',
    subtitle: 'انتخاب عدد در بازه دلخواه',
    category: 'primary',
    accent: 'from-sky-400 via-blue-500 to-indigo-600',
    glowColor: 'rgba(56, 189, 248, 0.25)',
  },
  {
    id: 'picker',
    title: 'انتخاب تصادفی',
    subtitle: 'گزینش سریع از فهرست شما',
    category: 'primary',
    accent: 'from-cyan-400 via-blue-500 to-purple-600',
    glowColor: 'rgba(59, 130, 246, 0.25)',
  },
  {
    id: 'teams',
    title: 'گروه‌بندی',
    subtitle: 'تقسیم عادلانه افراد در تیم‌ها',
    category: 'primary',
    accent: 'from-indigo-400 via-violet-500 to-purple-600',
    glowColor: 'rgba(129, 140, 248, 0.25)',
  },
  {
    id: 'letter',
    title: 'حرف تصادفی فارسی',
    subtitle: 'مناسب اسم فامیل و بازی‌ها',
    category: 'more',
    accent: 'from-teal-400 to-blue-500',
    glowColor: 'rgba(20, 184, 166, 0.22)',
  },
  {
    id: 'color',
    title: 'رنگ تصادفی',
    subtitle: 'الهام رنگی و پالت چهارگانه',
    category: 'more',
    accent: 'from-cyan-400 to-violet-500',
    glowColor: 'rgba(139, 92, 246, 0.22)',
  },
  {
    id: 'either',
    title: 'انتخاب بین دو گزینه',
    subtitle: 'تصمیم فوری بین الف یا ب',
    category: 'more',
    accent: 'from-blue-400 to-purple-500',
    glowColor: 'rgba(59, 130, 246, 0.22)',
  },
  {
    id: 'shuffle',
    title: 'ترتیب تصادفی افراد',
    subtitle: 'تعیین نوبت و بُر زدن فهرست',
    category: 'more',
    accent: 'from-sky-400 to-indigo-500',
    glowColor: 'rgba(56, 189, 248, 0.22)',
  },
  {
    id: 'lucky',
    title: 'عدد شانس',
    subtitle: 'عدد و رنگ شانس امروز شما',
    category: 'more',
    accent: 'from-violet-400 to-cyan-500',
    glowColor: 'rgba(167, 139, 250, 0.22)',
  },
];

export const TOOL_MAP = new Map<string, ToolMeta>(TOOLS.map((t) => [t.id, t]));

export function getToolIconVariant(toolId: string): 0 | 1 | 2 | 3 {
  const index = TOOLS.findIndex((t) => t.id === toolId);
  return ((index >= 0 ? index : 0) % 4) as 0 | 1 | 2 | 3;
}

export const WHEEL_PALETTE = [
  '#0891b2', // cyan-600
  '#4f46e5', // indigo-600
  '#2563eb', // blue-600
  '#7c3aed', // violet-600
  '#0d9488', // teal-600
  '#6366f1', // indigo-500
  '#0284c7', // sky-600
  '#9333ea', // purple-600
];

export const WHEEL_PRESETS = [
  {
    label: 'ناهار چی بخوریم؟',
    items: ['قرمه‌سبزی', 'پیتزا', 'کباب کوبیده', 'پاستا', 'سوخاری', 'سوشی'],
  },
  {
    label: 'فیلم امشب',
    items: ['کمدی', 'معمایی', 'علمی‌تخیلی', 'انیمیشن', 'ماجراجویی', 'درام'],
  },
  {
    label: 'تفریح آخر هفته',
    items: ['کافه', 'سینما', 'کوهنوردی', 'پارک', 'بازی رومیزی', 'دورهمی'],
  },
  {
    label: 'بله یا خیر',
    items: ['بله!', 'خیر', 'شاید', 'دوباره بپرس'],
  },
];

export const PERSIAN_ALPHABET = [
  'آ', 'ا', 'ب', 'پ', 'ت', 'ث', 'ج', 'چ',
  'ح', 'خ', 'د', 'ذ', 'ر', 'ز', 'ژ', 'س',
  'ش', 'ص', 'ض', 'ط', 'ظ', 'ع', 'غ', 'ف',
  'ق', 'ک', 'گ', 'ل', 'م', 'ن', 'و', 'ه', 'ی',
];

export const RARE_PERSIAN_LETTERS = new Set(['ث', 'ذ', 'ژ', 'ص', 'ض', 'ط', 'ظ', 'غ']);

export const DICE_SIDES_OPTIONS = [4, 6, 8, 10, 12, 20];

export const LUCKY_MESSAGES = [
  'امروز فرصت‌های تازه به سمت تو می‌آیند.',
  'یه تصمیم شجاعانه می‌تونه مسیرت رو روشن‌تر کنه.',
  'خوش‌شانسی یعنی آمادگی وقتی که زمانش می‌رسه.',
  'یک خبر خوش در راهه، لبخند یادت نره.',
  'به حس درونی خودت اعتماد کن، راه درسته.',
  'امروز زمان خوبی برای شروع یه کار کوچیک و جدیدِ.',
  'انرژی مثبتی که می‌فرستی زودتر از انتظارت برمی‌گرده.',
  'سادگی کلید بهترین انتخاب‌های امروزته.',
  'یک دیدار یا پیام غیرمنتظره حال‌وهوات رو عوض می‌کنه.',
  'قدم اول رو بردار، بقیه‌اش خودش چیده می‌شه.',
];

export const LUCKY_COLORS = [
  { name: 'فیروزه‌ای روشن', hex: '#22d3ee' },
  { name: 'آبی اقیانوسی', hex: '#3b82f6' },
  { name: 'بنفش یاسی', hex: '#a78bfa' },
  { name: 'سبز زمردی', hex: '#34d399' },
  { name: 'آبی نیلی', hex: '#818cf8' },
  { name: 'ارغوانی ملایم', hex: '#c084fc' },
  { name: 'سبزآبی دریایی', hex: '#2dd4bf' },
  { name: 'آبی آسمانی', hex: '#38bdf8' },
];

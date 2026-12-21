import type { AppTheme } from '../types/app';

export type AppPaletteId = 'cyan' | 'violet' | 'rose' | 'emerald' | 'amber' | 'crimson';

export interface PaletteModeMeta {
  /** Exact canvas background hex (used for meta theme-color, Eitaa chrome, and preview card) */
  canvas: string;
  /** Primary surface tint for palette preview card */
  surface: string;
  /** Border tint for palette preview card */
  border: string;
  /** Three accent stops shown in preview swatches and used in canvas graphics */
  swatches: [string, string, string];
  /** Wheel ring gradient stops */
  wheelRing: [string, string, string];
  /** Wheel center dot color */
  wheelCenterDot: string;
  /** Subtle ambient ring/glow color on canvas */
  textPrimary: string;
}

export interface AppPaletteDefinition {
  id: AppPaletteId;
  name: string;
  subtitle: string;
  light: PaletteModeMeta;
  dark: PaletteModeMeta;
  /** Eight distinct, harmonious slice colors for WheelTool */
  wheelColors: string[];
  /** Confetti colors matching this palette */
  confettiColors: string[];
}

export const DEFAULT_PALETTE_ID: AppPaletteId = 'cyan';

/**
 * Single source of truth for Shansaki's 7 curated palettes.
 * Each palette defines distinct, balanced Light and Dark identities.
 */
export const APP_PALETTES: AppPaletteDefinition[] = [
  {
    id: 'cyan',
    name: 'فیروزه‌ای',
    subtitle: 'آرام و مدرن',
    light: {
      canvas: '#eef4fb',
      surface: '#f8fbff',
      border: '#cde1f2',
      swatches: ['#06b6d4', '#3b82f6', '#7c3aed'],
      wheelRing: ['rgba(6,182,212,0.85)', 'rgba(59,130,246,0.75)', 'rgba(124,58,237,0.85)'],
      wheelCenterDot: '#0891b2',
      textPrimary: '#0f172a',
    },
    dark: {
      canvas: '#070b14',
      surface: '#111b2e',
      border: '#243a57',
      swatches: ['#22d3ee', '#60a5fa', '#a78bfa'],
      wheelRing: ['rgba(34,211,238,0.78)', 'rgba(59,130,246,0.65)', 'rgba(139,92,246,0.78)'],
      wheelCenterDot: '#22d3ee',
      textPrimary: '#f1f5f9',
    },
    wheelColors: [
      '#0891b2',
      '#4f46e5',
      '#2563eb',
      '#7c3aed',
      '#0d9488',
      '#6366f1',
      '#0284c7',
      '#9333ea',
    ],
    confettiColors: ['#22d3ee', '#3b82f6', '#8b5cf6', '#a78bfa', '#2dd4bf', '#f8fafc'],
  },
  {
    id: 'violet',
    name: 'بنفش شب',
    subtitle: 'لطیف و خلاقانه',
    light: {
      canvas: '#f4f1fb',
      surface: '#faf8ff',
      border: '#dcd1f2',
      swatches: ['#7c3aed', '#9333ea', '#6366f1'],
      wheelRing: ['rgba(124,58,237,0.88)', 'rgba(147,51,234,0.78)', 'rgba(99,102,241,0.84)'],
      wheelCenterDot: '#7c3aed',
      textPrimary: '#1e1338',
    },
    dark: {
      canvas: '#0c0817',
      surface: '#1b1430',
      border: '#382a5c',
      swatches: ['#a78bfa', '#c084fc', '#818cf8'],
      wheelRing: ['rgba(167,139,250,0.82)', 'rgba(192,132,252,0.7)', 'rgba(129,140,248,0.78)'],
      wheelCenterDot: '#a78bfa',
      textPrimary: '#f5f3ff',
    },
    wheelColors: [
      '#7c3aed',
      '#6d28d9',
      '#9333ea',
      '#4f46e5',
      '#a855f7',
      '#6366f1',
      '#7e22ce',
      '#8b5cf6',
    ],
    confettiColors: ['#a78bfa', '#c084fc', '#818cf8', '#e879f9', '#7c3aed', '#faf5ff'],
  },
  {
    id: 'rose',
    name: 'صورتی رز',
    subtitle: 'دل‌نشین و گرم',
    light: {
      canvas: '#fbf1f5',
      surface: '#fff8fb',
      border: '#f0d0de',
      swatches: ['#e11d74', '#ec4899', '#a855f7'],
      wheelRing: ['rgba(225,29,116,0.84)', 'rgba(236,72,153,0.76)', 'rgba(168,85,247,0.78)'],
      wheelCenterDot: '#db2777',
      textPrimary: '#2c1020',
    },
    dark: {
      canvas: '#140910',
      surface: '#261420',
      border: '#4f2842',
      swatches: ['#f472b6', '#fb7185', '#d8b4fe'],
      wheelRing: ['rgba(244,114,182,0.8)', 'rgba(251,113,133,0.68)', 'rgba(192,132,252,0.76)'],
      wheelCenterDot: '#f472b6',
      textPrimary: '#fdf2f8',
    },
    wheelColors: [
      '#db2777',
      '#be185d',
      '#e11d48',
      '#9333ea',
      '#c026d3',
      '#ec4899',
      '#a21caf',
      '#9d174d',
    ],
    confettiColors: ['#f472b6', '#fb7185', '#e879f9', '#fda4af', '#c084fc', '#fff1f2'],
  },
  {
    id: 'emerald',
    name: 'سبز زمردی',
    subtitle: 'تازه و متعادل',
    light: {
      canvas: '#eef7f3',
      surface: '#f7fcfa',
      border: '#c3e5d7',
      swatches: ['#059669', '#0d9488', '#16a34a'],
      wheelRing: ['rgba(5,150,105,0.86)', 'rgba(13,148,136,0.78)', 'rgba(22,163,74,0.82)'],
      wheelCenterDot: '#059669',
      textPrimary: '#0c261c',
    },
    dark: {
      canvas: '#06120e',
      surface: '#0f241d',
      border: '#1f4739',
      swatches: ['#34d399', '#2dd4bf', '#4ade80'],
      wheelRing: ['rgba(52,211,153,0.8)', 'rgba(45,212,191,0.68)', 'rgba(74,222,128,0.76)'],
      wheelCenterDot: '#34d399',
      textPrimary: '#ecfdf5',
    },
    wheelColors: [
      '#059669',
      '#0d9488',
      '#15803d',
      '#047857',
      '#0f766e',
      '#16a34a',
      '#0e7490',
      '#10b981',
    ],
    confettiColors: ['#34d399', '#2dd4bf', '#4ade80', '#6ee7b7', '#059669', '#ecfdf5'],
  },
  {
    id: 'amber',
    name: 'نارنجی کهربایی',
    subtitle: 'پرانرژی و صمیمی',
    light: {
      canvas: '#fcf5ec',
      surface: '#fffbf5',
      border: '#eed7bc',
      swatches: ['#ea580c', '#d97706', '#e11d48'],
      wheelRing: ['rgba(234,88,12,0.86)', 'rgba(217,119,6,0.78)', 'rgba(225,29,72,0.76)'],
      wheelCenterDot: '#ea580c',
      textPrimary: '#2b1608',
    },
    dark: {
      canvas: '#140c06',
      surface: '#26180d',
      border: '#4d311b',
      swatches: ['#fb923c', '#fbbf24', '#fb7185'],
      wheelRing: ['rgba(251,146,60,0.82)', 'rgba(251,191,36,0.68)', 'rgba(251,113,133,0.72)'],
      wheelCenterDot: '#fb923c',
      textPrimary: '#fff7ed',
    },
    wheelColors: [
      '#ea580c',
      '#d97706',
      '#c2410c',
      '#b45309',
      '#dc2626',
      '#e11d48',
      '#ca8a04',
      '#f97316',
    ],
    confettiColors: ['#fb923c', '#fbbf24', '#fdba74', '#fb7185', '#f59e0b', '#fff7ed'],
  },
  {
    id: 'crimson',
    name: 'قرمز یاقوتی',
    subtitle: 'جسور و کلاسیک',
    light: {
      canvas: '#fbf0f1',
      surface: '#fff7f8',
      border: '#eccdd0',
      swatches: ['#dc2626', '#e11d48', '#c2410c'],
      wheelRing: ['rgba(220,38,38,0.85)', 'rgba(225,29,72,0.78)', 'rgba(194,65,12,0.78)'],
      wheelCenterDot: '#dc2626',
      textPrimary: '#2d0f12',
    },
    dark: {
      canvas: '#15080a',
      surface: '#281316',
      border: '#52252c',
      swatches: ['#f87171', '#fb7185', '#fb923c'],
      wheelRing: ['rgba(248,113,113,0.8)', 'rgba(251,113,133,0.7)', 'rgba(251,146,60,0.72)'],
      wheelCenterDot: '#f87171',
      textPrimary: '#fef2f2',
    },
    wheelColors: [
      '#dc2626',
      '#be123c',
      '#b91c1c',
      '#e11d48',
      '#9f1239',
      '#c2410c',
      '#991b1b',
      '#ea580c',
    ],
    confettiColors: ['#f87171', '#fb7185', '#fca5a5', '#fb923c', '#e11d48', '#fef2f2'],
  },
];

export const PALETTE_MAP = new Map<AppPaletteId, AppPaletteDefinition>(
  APP_PALETTES.map((palette) => [palette.id, palette])
);

export function isValidPaletteId(value: unknown): value is AppPaletteId {
  return typeof value === 'string' && PALETTE_MAP.has(value as AppPaletteId);
}

export function resolvePaletteId(value: unknown): AppPaletteId {
  return isValidPaletteId(value) ? value : DEFAULT_PALETTE_ID;
}

export function getPalette(id: AppPaletteId | undefined): AppPaletteDefinition {
  return PALETTE_MAP.get(resolvePaletteId(id)) ?? APP_PALETTES[0];
}

export function getPaletteCanvasHex(theme: AppTheme, paletteId: AppPaletteId | undefined): string {
  const palette = getPalette(paletteId);
  return palette[theme].canvas;
}

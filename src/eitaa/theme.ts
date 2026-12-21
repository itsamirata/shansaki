import { DEFAULT_PALETTE_ID, getPaletteCanvasHex, type AppPaletteId } from '../data/palettes';
import { eitaaSdk } from './sdk';
import type { EitaaThemeParams } from './types';

const THEME_PARAM_TO_CSS: Array<[keyof EitaaThemeParams, string]> = [
  ['bg_color', '--tg-theme-bg-color'],
  ['text_color', '--tg-theme-text-color'],
  ['hint_color', '--tg-theme-hint-color'],
  ['link_color', '--tg-theme-link-color'],
  ['button_color', '--tg-theme-button-color'],
  ['button_text_color', '--tg-theme-button-text-color'],
  ['secondary_bg_color', '--tg-theme-secondary-bg-color'],
  ['header_bg_color', '--tg-theme-header-bg-color'],
  ['bottom_bar_bg_color', '--tg-theme-bottom-bar-bg-color'],
  ['accent_text_color', '--tg-theme-accent-text-color'],
  ['section_bg_color', '--tg-theme-section-bg-color'],
  ['section_header_text_color', '--tg-theme-section-header-text-color'],
  ['subtitle_text_color', '--tg-theme-subtitle-text-color'],
  ['destructive_text_color', '--tg-theme-destructive-text-color'],
];

const HEX_COLOR_RE = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;

function isSafeColor(value: unknown): value is string {
  return typeof value === 'string' && HEX_COLOR_RE.test(value.trim());
}

/**
 * Publishes Eitaa themeParams as CSS variables for environment harmony
 * without overriding Shansaki's own Liquid Glass color palette.
 */
export function applyEitaaThemeParams(): 'light' | 'dark' | null {
  if (typeof document === 'undefined') return null;
  const root = document.documentElement;
  const params = eitaaSdk.getThemeParams();

  for (const [key, cssVar] of THEME_PARAM_TO_CSS) {
    const val = params[key];
    if (isSafeColor(val)) {
      root.style.setProperty(cssVar, val.trim());
    }
  }

  return eitaaSdk.getColorScheme();
}

/**
 * Syncs Eitaa WebView chrome colors with Shansaki's active theme and palette.
 */
export function syncEitaaChromeTheme(
  theme: 'light' | 'dark',
  paletteId: AppPaletteId = DEFAULT_PALETTE_ID
): void {
  const color = getPaletteCanvasHex(theme, paletteId);
  eitaaSdk.setChromeColors(color, color);
}

/**
 * Subscribes to Eitaa themeChanged events and notifies caller.
 */
export function subscribeEitaaTheme(
  onColorSchemeChange: (scheme: 'light' | 'dark') => void
): () => void {
  const apply = () => {
    const scheme = applyEitaaThemeParams();
    if (scheme) {
      onColorSchemeChange(scheme);
    }
  };

  applyEitaaThemeParams();
  return eitaaSdk.onEvent('themeChanged', apply);
}

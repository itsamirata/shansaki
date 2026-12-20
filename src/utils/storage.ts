export function loadJSON<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    if (parsed === null || parsed === undefined) return fallback;
    if (typeof fallback === 'object' && !Array.isArray(fallback) && typeof parsed === 'object') {
      return { ...fallback, ...parsed };
    }
    return parsed as T;
  } catch {
    return fallback;
  }
}

export function saveJSON<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota or restricted WebView storage errors gracefully
  }
}

export const STORAGE_KEYS = {
  history: 'shanski_history_v1',
  favorites: 'shanski_favorites_v1',
  settings: 'shanski_settings_v1',
  toolState: 'shanski_tool_state_v1',
  themeManual: 'shanski_theme_manual_v1',
  eitaaWelcomeAttempted: 'shanski_eitaa_welcome_attempted_v1',
} as const;

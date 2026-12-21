import type { AppPaletteId } from '../data/palettes';

export type ToolId =
  | 'wheel'
  | 'dice'
  | 'coin'
  | 'raffle'
  | 'number'
  | 'picker'
  | 'teams'
  | 'letter'
  | 'color'
  | 'either'
  | 'shuffle'
  | 'lucky';

export type NavTab = 'home' | 'favorites' | 'history' | 'settings';

export type ToolCategory = 'primary' | 'more';

export type AppTheme = 'dark' | 'light';
export type { AppPaletteId };

export interface ToolMeta {
  id: ToolId;
  title: string;
  subtitle: string;
  category: ToolCategory;
  accent: string;
  glowColor: string;
}

export interface HistoryEntry {
  id: string;
  toolId: ToolId;
  toolTitle: string;
  summary: string;
  detail?: string;
  createdAt: number;
}

export interface AppSettings {
  soundEnabled: boolean;
  hapticEnabled: boolean;
  theme: AppTheme;
  palette: AppPaletteId;
}

export interface SavedToolState {
  wheelOptions: string[];
  wheelRemoveWinner: boolean;
  diceSides: number;
  diceCount: number;
  raffleText: string;
  raffleWinnerCount: number;
  raffleRemoveWinners: boolean;
  numberMin: number;
  numberMax: number;
  numberCount: number;
  numberUnique: boolean;
  pickerItems: string[];
  pickerRemovePicked: boolean;
  teamsText: string;
  teamsCount: number;
  letterExcludeRare: boolean;
  letterExcludedChars: string[];
  eitherFirst: string;
  eitherSecond: string;
  shuffleText: string;
  luckyName: string;
  luckyDailyMode: boolean;
}

export const DEFAULT_SETTINGS: AppSettings = {
  soundEnabled: true,
  hapticEnabled: true,
  theme: 'dark',
  palette: 'cyan',
};

export const DEFAULT_TOOL_STATE: SavedToolState = {
  wheelOptions: ['قرمه‌سبزی', 'پیتزا', 'کباب کوبیده', 'پاستا', 'سوخاری', 'سوشی'],
  wheelRemoveWinner: false,
  diceSides: 6,
  diceCount: 2,
  raffleText: 'علی\nسارا\nمحمد\nنگار\nرضا\nمریم\nامیر\nفاطمه',
  raffleWinnerCount: 2,
  raffleRemoveWinners: false,
  numberMin: 1,
  numberMax: 100,
  numberCount: 1,
  numberUnique: true,
  pickerItems: ['فیلم دیدن', 'پیاده‌روی', 'بازی جمعی', 'کتاب خواندن', 'کافه رفتن'],
  pickerRemovePicked: false,
  teamsText: 'علی\nسارا\nمحمد\nنگار\nرضا\nمریم\nامیر\nفاطمه',
  teamsCount: 2,
  letterExcludeRare: false,
  letterExcludedChars: [],
  eitherFirst: 'گزینه اول',
  eitherSecond: 'گزینه دوم',
  shuffleText: 'نفر اول\nنفر دوم\nنفر سوم\nنفر چهارم\nنفر پنجم',
  luckyName: '',
  luckyDailyMode: true,
};

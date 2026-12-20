export interface EitaaUser {
  id: number;
  is_bot?: boolean;
  first_name?: string;
  last_name?: string;
  username?: string;
  language_code?: string;
  allows_write_to_pm?: boolean;
  photo_url?: string;
}

export interface EitaaThemeParams {
  bg_color?: string;
  text_color?: string;
  hint_color?: string;
  link_color?: string;
  button_color?: string;
  button_text_color?: string;
  secondary_bg_color?: string;
  header_bg_color?: string;
  bottom_bar_bg_color?: string;
  accent_text_color?: string;
  section_bg_color?: string;
  section_header_text_color?: string;
  subtitle_text_color?: string;
  destructive_text_color?: string;
}

export interface EitaaSafeAreaInset {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

export interface EitaaBackButton {
  isVisible: boolean;
  onClick: (callback: () => void) => void;
  offClick: (callback: () => void) => void;
  show: () => void;
  hide: () => void;
}

export interface EitaaHapticFeedback {
  impactOccurred: (style: 'light' | 'medium' | 'heavy' | 'rigid' | 'soft') => void;
  notificationOccurred: (type: 'error' | 'success' | 'warning') => void;
  selectionChanged: () => void;
}

export interface EitaaPopupButton {
  id?: string;
  type?: 'default' | 'ok' | 'close' | 'cancel' | 'destructive';
  text?: string;
}

export interface EitaaPopupParams {
  title?: string;
  message: string;
  buttons?: EitaaPopupButton[];
}

export type EitaaHomeScreenStatus = 'unsupported' | 'unknown' | 'added' | 'missed';

export interface EitaaWebApp {
  initData?: string;
  initDataUnsafe?: {
    user?: EitaaUser;
    auth_date?: number | string;
    hash?: string;
    start_param?: string;
    [key: string]: unknown;
  };
  version?: string;
  platform?: string;
  colorScheme?: 'light' | 'dark';
  themeParams?: EitaaThemeParams;
  isExpanded?: boolean;
  viewportHeight?: number;
  viewportStableHeight?: number;
  headerColor?: string;
  backgroundColor?: string;
  safeAreaInset?: Partial<EitaaSafeAreaInset>;
  contentSafeAreaInset?: Partial<EitaaSafeAreaInset>;
  BackButton?: EitaaBackButton;
  HapticFeedback?: EitaaHapticFeedback;
  ready?: () => void;
  expand?: () => void;
  close?: () => void;
  enableClosingConfirmation?: () => void;
  disableClosingConfirmation?: () => void;
  setHeaderColor?: (color: string) => void;
  setBackgroundColor?: (color: string) => void;
  onEvent?: (eventType: string, eventHandler: (...args: unknown[]) => void) => void;
  offEvent?: (eventType: string, eventHandler: (...args: unknown[]) => void) => void;
  showPopup?: (params: EitaaPopupParams, callback?: (buttonId?: string) => void) => void;
  showAlert?: (message: string, callback?: () => void) => void;
  showConfirm?: (message: string, callback?: (confirmed: boolean) => void) => void;
  requestWriteAccess?: (callback?: (granted: boolean) => void) => void;
  openEitaaLink?: (url: string) => void;
  openLink?: (url: string, options?: { try_instant_view?: boolean }) => void;
  addToHomeScreen?: () => void;
  checkHomeScreenStatus?: (callback?: (status: EitaaHomeScreenStatus) => void) => void;
  isVersionAtLeast?: (version: string) => boolean;
}

export type EitaaRuntimePlatform =
  | 'android'
  | 'ios'
  | 'desktop'
  | 'web'
  | 'unknown'
  | 'browser';

export interface EitaaEnvironmentInfo {
  hasSdk: boolean;
  isEitaa: boolean;
  isInIframe: boolean;
  hasInitData: boolean;
  platform: EitaaRuntimePlatform;
  sdkVersion: string | null;
  supportsBackButton: boolean;
  supportsHaptic: boolean;
  supportsWriteAccess: boolean;
  supportsPopup: boolean;
  supportsConfirm: boolean;
  supportsAddToHomeScreen: boolean;
}

export interface EitaaVerifiedUser {
  id: number;
  firstName: string;
  allowsWriteToPm: boolean;
}

export type EitaaAuthStatus =
  | 'not-eitaa'
  | 'checking'
  | 'verified'
  | 'unconfigured'
  | 'unavailable'
  | 'invalid';

export interface EitaaAuthResponse {
  ok: boolean;
  status: Exclude<EitaaAuthStatus, 'not-eitaa' | 'checking'>;
  sessionToken?: string;
  user?: EitaaVerifiedUser;
  welcomeSent?: boolean;
  message?: string;
}

export interface EitaaWelcomeResponse {
  ok: boolean;
  alreadySent?: boolean;
  status: 'sent' | 'already-sent' | 'unconfigured' | 'unavailable' | 'forbidden' | 'failed';
  message?: string;
}

export type EitaaWriteAccessOutcome =
  | 'granted'
  | 'denied'
  | 'timeout'
  | 'error'
  | 'unsupported';

export type EitaaWelcomeFlowStatus =
  | 'idle'
  | 'requesting-permission'
  | 'sending'
  | 'sent'
  | 'already-sent'
  | 'permission-denied'
  | 'permission-retryable'
  | 'send-failed'
  | 'error';

declare global {
  interface Window {
    Eitaa?: {
      WebApp?: EitaaWebApp;
    };
  }
}

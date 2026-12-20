import { detectEitaaEnvironment } from './platform';
import type {
  EitaaHomeScreenStatus,
  EitaaPopupParams,
  EitaaSafeAreaInset,
  EitaaThemeParams,
  EitaaWebApp,
} from './types';

type EventHandler = (...args: unknown[]) => void;

const registeredEvents = new Map<string, Set<EventHandler>>();
const registeredBackHandlers = new Set<() => void>();
let readyCalled = false;
let expandCalled = false;

function getWebApp(): EitaaWebApp | null {
  if (typeof window === 'undefined') return null;
  const webApp = window.Eitaa?.WebApp;
  if (!webApp || typeof webApp !== 'object') return null;
  return webApp;
}

function getActiveWebApp(): EitaaWebApp | null {
  const env = detectEitaaEnvironment();
  if (!env.isEitaa) return null;
  return getWebApp();
}

function safeCall<T>(fn: () => T, fallback: T): T {
  try {
    return fn();
  } catch {
    return fallback;
  }
}

function normalizeInset(raw?: Partial<EitaaSafeAreaInset>): EitaaSafeAreaInset {
  const clamp = (val: unknown) => {
    const num = typeof val === 'number' && Number.isFinite(val) ? val : 0;
    return num > 0 ? num : 0;
  };
  return {
    top: clamp(raw?.top),
    bottom: clamp(raw?.bottom),
    left: clamp(raw?.left),
    right: clamp(raw?.right),
  };
}

function isAllowedExternalUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function isAllowedEitaaUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    if (parsed.protocol === 'eitaa:') return true;
    return (
      (parsed.protocol === 'https:' || parsed.protocol === 'http:') &&
      (parsed.hostname === 'eitaa.com' || parsed.hostname.endsWith('.eitaa.com'))
    );
  } catch {
    return false;
  }
}

/**
 * Independent, error-safe singleton adapter around window.Eitaa.WebApp.
 * Prevents duplicate event listeners and never throws in standard browsers.
 */
export const eitaaSdk = {
  getEnvironment: detectEitaaEnvironment,

  ready(): void {
    if (readyCalled) return;
    const webApp = getActiveWebApp();
    if (!webApp?.ready) return;
    readyCalled = true;
    safeCall(() => webApp.ready?.(), undefined);
  },

  expand(): void {
    if (expandCalled) return;
    const webApp = getActiveWebApp();
    if (!webApp?.expand) return;
    expandCalled = true;
    safeCall(() => webApp.expand?.(), undefined);
  },

  close(): void {
    const webApp = getActiveWebApp();
    if (!webApp?.close) return;
    safeCall(() => webApp.close?.(), undefined);
  },

  getInitData(): string {
    const webApp = getActiveWebApp();
    if (!webApp || typeof webApp.initData !== 'string') return '';
    return webApp.initData.trim();
  },

  getColorScheme(): 'light' | 'dark' | null {
    const webApp = getActiveWebApp();
    if (!webApp) return null;
    return webApp.colorScheme === 'light' || webApp.colorScheme === 'dark'
      ? webApp.colorScheme
      : null;
  },

  getThemeParams(): EitaaThemeParams {
    const webApp = getActiveWebApp();
    if (!webApp?.themeParams || typeof webApp.themeParams !== 'object') return {};
    return webApp.themeParams;
  },

  getViewportHeight(): number | null {
    const webApp = getActiveWebApp();
    return typeof webApp?.viewportHeight === 'number' && webApp.viewportHeight > 0
      ? webApp.viewportHeight
      : null;
  },

  getViewportStableHeight(): number | null {
    const webApp = getActiveWebApp();
    return typeof webApp?.viewportStableHeight === 'number' && webApp.viewportStableHeight > 0
      ? webApp.viewportStableHeight
      : null;
  },

  getSafeAreaInset(): EitaaSafeAreaInset {
    const webApp = getActiveWebApp();
    return normalizeInset(webApp?.safeAreaInset);
  },

  getContentSafeAreaInset(): EitaaSafeAreaInset {
    const webApp = getActiveWebApp();
    return normalizeInset(webApp?.contentSafeAreaInset);
  },

  setChromeColors(headerColor: string, backgroundColor: string): void {
    const webApp = getActiveWebApp();
    if (!webApp) return;
    if (typeof webApp.setHeaderColor === 'function') {
      safeCall(() => webApp.setHeaderColor?.(headerColor), undefined);
    }
    if (typeof webApp.setBackgroundColor === 'function') {
      safeCall(() => webApp.setBackgroundColor?.(backgroundColor), undefined);
    }
  },

  /** Registers an SDK event listener with deduplication and returns a cleanup function. */
  onEvent(eventName: string, handler: EventHandler): () => void {
    const webApp = getActiveWebApp();
    if (!webApp || typeof webApp.onEvent !== 'function') {
      return () => {};
    }

    let handlers = registeredEvents.get(eventName);
    if (!handlers) {
      handlers = new Set();
      registeredEvents.set(eventName, handlers);
    }
    if (handlers.has(handler)) {
      return () => eitaaSdk.offEvent(eventName, handler);
    }

    handlers.add(handler);
    safeCall(() => webApp.onEvent?.(eventName, handler), undefined);

    return () => eitaaSdk.offEvent(eventName, handler);
  },

  offEvent(eventName: string, handler: EventHandler): void {
    const handlers = registeredEvents.get(eventName);
    if (!handlers || !handlers.has(handler)) return;
    handlers.delete(handler);
    if (handlers.size === 0) {
      registeredEvents.delete(eventName);
    }
    const webApp = getActiveWebApp();
    if (webApp && typeof webApp.offEvent === 'function') {
      safeCall(() => webApp.offEvent?.(eventName, handler), undefined);
    }
  },

  setBackButtonVisible(visible: boolean): void {
    const webApp = getActiveWebApp();
    const bb = webApp?.BackButton;
    if (!bb) return;
    if (visible) {
      safeCall(() => bb.show?.(), undefined);
    } else {
      safeCall(() => bb.hide?.(), undefined);
    }
  },

  /** Subscribes to BackButton clicks without duplicate registration. */
  onBackButtonClick(handler: () => void): () => void {
    const webApp = getActiveWebApp();
    const bb = webApp?.BackButton;
    if (!bb || typeof bb.onClick !== 'function') {
      return () => {};
    }
    if (registeredBackHandlers.has(handler)) {
      return () => eitaaSdk.offBackButtonClick(handler);
    }
    registeredBackHandlers.add(handler);
    safeCall(() => bb.onClick(handler), undefined);
    return () => eitaaSdk.offBackButtonClick(handler);
  },

  offBackButtonClick(handler: () => void): void {
    if (!registeredBackHandlers.has(handler)) return;
    registeredBackHandlers.delete(handler);
    const webApp = getActiveWebApp();
    const bb = webApp?.BackButton;
    if (bb && typeof bb.offClick === 'function') {
      safeCall(() => bb.offClick(handler), undefined);
    }
  },

  hapticImpact(style: 'light' | 'medium' | 'heavy' | 'rigid' | 'soft' = 'light'): boolean {
    const webApp = getActiveWebApp();
    if (!webApp?.HapticFeedback?.impactOccurred) return false;
    return safeCall(() => {
      webApp.HapticFeedback?.impactOccurred(style);
      return true;
    }, false);
  },

  hapticNotification(type: 'error' | 'success' | 'warning'): boolean {
    const webApp = getActiveWebApp();
    if (!webApp?.HapticFeedback?.notificationOccurred) return false;
    return safeCall(() => {
      webApp.HapticFeedback?.notificationOccurred(type);
      return true;
    }, false);
  },

  hapticSelection(): boolean {
    const webApp = getActiveWebApp();
    if (!webApp?.HapticFeedback?.selectionChanged) return false;
    return safeCall(() => {
      webApp.HapticFeedback?.selectionChanged();
      return true;
    }, false);
  },

  /** Optional native popup wrapper; returns null when unsupported. */
  showPopup(params: EitaaPopupParams): Promise<string | null> {
    const webApp = getActiveWebApp();
    if (!webApp || typeof webApp.showPopup !== 'function') {
      return Promise.resolve(null);
    }
    return new Promise((resolve) => {
      let settled = false;
      const done = (value: string | null) => {
        if (settled) return;
        settled = true;
        resolve(value);
      };
      safeCall(
        () => webApp.showPopup?.(params, (buttonId) => done(buttonId ?? null)),
        undefined
      );
    });
  },

  /** Optional native confirm dialog wrapper; returns null when unsupported. */
  showConfirm(message: string): Promise<boolean | null> {
    const webApp = getActiveWebApp();
    if (!webApp || typeof webApp.showConfirm !== 'function') {
      return Promise.resolve(null);
    }
    return new Promise((resolve) => {
      let settled = false;
      const done = (value: boolean | null) => {
        if (settled) return;
        settled = true;
        resolve(value);
      };
      safeCall(
        () => webApp.showConfirm?.(message, (confirmed) => done(Boolean(confirmed))),
        undefined
      );
    });
  },

  /** Requests permission to send messages to the user with a detailed outcome for retry handling. */
  requestWriteAccessDetailed(timeoutMs = 15000): Promise<'granted' | 'denied' | 'timeout' | 'error' | 'unsupported'> {
    const webApp = getActiveWebApp();
    if (!webApp || typeof webApp.requestWriteAccess !== 'function') {
      return Promise.resolve('unsupported');
    }
    return new Promise((resolve) => {
      let settled = false;
      const timer = window.setTimeout(() => {
        if (!settled) {
          settled = true;
          resolve('timeout');
        }
      }, timeoutMs);

      const finish = (outcome: 'granted' | 'denied' | 'timeout' | 'error' | 'unsupported') => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        resolve(outcome);
      };

      try {
        webApp.requestWriteAccess?.((granted) => finish(granted === true ? 'granted' : 'denied'));
      } catch {
        finish('error');
      }
    });
  },

  /** Requests permission to send messages to the user via the official Eitaa SDK. */
  async requestWriteAccess(timeoutMs = 15000): Promise<boolean> {
    return (await this.requestWriteAccessDetailed(timeoutMs)) === 'granted';
  },

  /** Opens an internal Eitaa link safely without closing the mini app. */
  openEitaaLink(url: string): boolean {
    if (!isAllowedEitaaUrl(url)) return false;
    const webApp = getActiveWebApp();
    if (webApp && typeof webApp.openEitaaLink === 'function') {
      return safeCall(() => {
        webApp.openEitaaLink?.(url);
        return true;
      }, false);
    }
    return false;
  },

  /** Opens a verified http/https external link using the SDK when available. */
  openLink(url: string): boolean {
    if (!isAllowedExternalUrl(url)) return false;
    const webApp = getActiveWebApp();
    if (webApp && typeof webApp.openLink === 'function') {
      return safeCall(() => {
        webApp.openLink?.(url);
        return true;
      }, false);
    }
    return false;
  },

  /** Prompts Eitaa to add a home screen shortcut (must ONLY be invoked on user action). */
  addToHomeScreen(): boolean {
    const webApp = getActiveWebApp();
    if (!webApp || typeof webApp.addToHomeScreen !== 'function') return false;
    return safeCall(() => {
      webApp.addToHomeScreen?.();
      return true;
    }, false);
  },

  checkHomeScreenStatus(timeoutMs = 3000): Promise<EitaaHomeScreenStatus> {
    const webApp = getActiveWebApp();
    if (!webApp || typeof webApp.checkHomeScreenStatus !== 'function') {
      return Promise.resolve('unsupported');
    }
    return new Promise((resolve) => {
      let settled = false;
      const timer = window.setTimeout(() => {
        if (!settled) {
          settled = true;
          resolve('unknown');
        }
      }, timeoutMs);

      const finish = (status: EitaaHomeScreenStatus) => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        resolve(status);
      };

      try {
        webApp.checkHomeScreenStatus?.((status) => finish(status || 'unknown'));
      } catch {
        finish('unknown');
      }
    });
  },
};

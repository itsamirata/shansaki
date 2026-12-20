import type { EitaaEnvironmentInfo, EitaaRuntimePlatform, EitaaWebApp } from './types';

function readWebApp(): EitaaWebApp | null {
  if (typeof window === 'undefined') return null;
  const webApp = window.Eitaa?.WebApp;
  if (!webApp || typeof webApp !== 'object') return null;
  return webApp;
}

function detectIframe(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

function normalizePlatform(raw: string | undefined, isEitaa: boolean): EitaaRuntimePlatform {
  if (!isEitaa) return 'browser';
  const value = (raw || '').toLowerCase();
  if (value.includes('android')) return 'android';
  if (value.includes('ios') || value.includes('iphone') || value.includes('ipad')) return 'ios';
  if (
    value.includes('desktop') ||
    value.includes('tdesktop') ||
    value.includes('windows') ||
    value.includes('macos') ||
    value.includes('linux')
  ) {
    return 'desktop';
  }
  if (value.includes('web')) return 'web';
  return 'unknown';
}

/**
 * Safely detects whether Shansaki is running inside Eitaa (Android, Desktop, Web)
 * or in a standard browser without throwing when the SDK is absent.
 */
export function detectEitaaEnvironment(): EitaaEnvironmentInfo {
  const webApp = readWebApp();
  const isInIframe = detectIframe();
  const initData = typeof webApp?.initData === 'string' ? webApp.initData.trim() : '';
  const hasInitData = initData.length > 0;
  const rawPlatform = typeof webApp?.platform === 'string' ? webApp.platform.trim() : '';
  const hasKnownPlatform = rawPlatform.length > 0 && rawPlatform.toLowerCase() !== 'unknown';
  const hasUnsafeUser = Boolean(webApp?.initDataUnsafe?.user?.id);

  // Loading eitaa-web-app.js in a normal browser still defines window.Eitaa.WebApp,
  // so we require real Eitaa context signals (initData, platform, or user) to classify as Eitaa.
  const isEitaa = Boolean(webApp && (hasInitData || hasKnownPlatform || hasUnsafeUser));
  const platform = normalizePlatform(rawPlatform, isEitaa);

  return {
    hasSdk: Boolean(webApp),
    isEitaa,
    isInIframe,
    hasInitData,
    platform,
    sdkVersion: typeof webApp?.version === 'string' ? webApp.version : null,
    supportsBackButton: Boolean(
      isEitaa &&
        webApp?.BackButton &&
        typeof webApp.BackButton.show === 'function' &&
        typeof webApp.BackButton.hide === 'function'
    ),
    supportsHaptic: Boolean(
      isEitaa &&
        webApp?.HapticFeedback &&
        typeof webApp.HapticFeedback.impactOccurred === 'function'
    ),
    supportsWriteAccess: Boolean(isEitaa && typeof webApp?.requestWriteAccess === 'function'),
    supportsPopup: Boolean(isEitaa && typeof webApp?.showPopup === 'function'),
    supportsConfirm: Boolean(isEitaa && typeof webApp?.showConfirm === 'function'),
    supportsAddToHomeScreen: Boolean(isEitaa && typeof webApp?.addToHomeScreen === 'function'),
  };
}

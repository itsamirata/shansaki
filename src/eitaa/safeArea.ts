import { eitaaSdk } from './sdk';

function setPxVar(name: string, value: number): void {
  document.documentElement.style.setProperty(name, `${Math.max(0, Math.round(value))}px`);
}

/**
 * Synchronizes Eitaa viewport height, safeAreaInset, and contentSafeAreaInset
 * into CSS custom properties so Shansaki never overlaps system or Eitaa bars.
 */
export function applyEitaaSafeAreaAndViewport(): void {
  if (typeof document === 'undefined') return;
  const env = eitaaSdk.getEnvironment();
  if (!env.isEitaa) return;

  const safe = eitaaSdk.getSafeAreaInset();
  const contentSafe = eitaaSdk.getContentSafeAreaInset();

  setPxVar('--eitaa-safe-top', safe.top);
  setPxVar('--eitaa-safe-bottom', safe.bottom);
  setPxVar('--eitaa-safe-left', safe.left);
  setPxVar('--eitaa-safe-right', safe.right);

  setPxVar('--eitaa-content-safe-top', contentSafe.top);
  setPxVar('--eitaa-content-safe-bottom', contentSafe.bottom);
  setPxVar('--eitaa-content-safe-left', contentSafe.left);
  setPxVar('--eitaa-content-safe-right', contentSafe.right);

  // Also keep standard CSS variables populated if WebView didn't inject them yet
  setPxVar('--tg-safe-area-inset-top', safe.top);
  setPxVar('--tg-safe-area-inset-bottom', safe.bottom);
  setPxVar('--tg-content-safe-area-inset-top', contentSafe.top);
  setPxVar('--tg-content-safe-area-inset-bottom', contentSafe.bottom);

  const stableHeight = eitaaSdk.getViewportStableHeight();
  const currentHeight = eitaaSdk.getViewportHeight();

  if (currentHeight) {
    setPxVar('--eitaa-viewport-height', currentHeight);
  }
  if (stableHeight) {
    setPxVar('--eitaa-viewport-stable-height', stableHeight);
  }
}

export function subscribeEitaaSafeArea(): () => void {
  applyEitaaSafeAreaAndViewport();

  const offViewport = eitaaSdk.onEvent('viewportChanged', applyEitaaSafeAreaAndViewport);
  const offSafeArea = eitaaSdk.onEvent('safeAreaChanged', applyEitaaSafeAreaAndViewport);
  const offContentSafe = eitaaSdk.onEvent('contentSafeAreaChanged', applyEitaaSafeAreaAndViewport);

  return () => {
    offViewport();
    offSafeArea();
    offContentSafe();
  };
}

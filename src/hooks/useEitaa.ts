import { useCallback, useEffect, useRef, useState } from 'react';
import { requestEitaaWelcomeMessage, verifyEitaaInitData } from '../eitaa/apiClient';
import { subscribeEitaaSafeArea } from '../eitaa/safeArea';
import { eitaaSdk } from '../eitaa/sdk';
import { subscribeEitaaTheme, syncEitaaChromeTheme } from '../eitaa/theme';
import type {
  EitaaAuthStatus,
  EitaaEnvironmentInfo,
  EitaaHomeScreenStatus,
  EitaaVerifiedUser,
} from '../eitaa/types';
import { STORAGE_KEYS } from '../utils/storage';

const WELCOME_PROMPT_FLAG_PREFIX = `${STORAGE_KEYS.eitaaWelcomeAttempted}_`;

function getWelcomeAttempted(userId: number): boolean {
  try {
    return window.localStorage.getItem(`${WELCOME_PROMPT_FLAG_PREFIX}${userId}`) === '1';
  } catch {
    return false;
  }
}

function setWelcomeAttempted(userId: number): void {
  try {
    window.localStorage.setItem(`${WELCOME_PROMPT_FLAG_PREFIX}${userId}`, '1');
  } catch {
    // Ignore restricted WebView storage errors
  }
}

interface UseEitaaOptions {
  /** Whether the user is currently on an inner page (tool view or non-home tab). */
  showBackButton: boolean;
  /** Called when the Eitaa native BackButton is pressed. */
  onBack: () => void;
  /** Active Shansaki UI theme, synced to Eitaa chrome colors. */
  theme: 'light' | 'dark';
  /** Called only when Eitaa reports a colorScheme change and user has not overridden theme manually. */
  onSystemThemeChange: (scheme: 'light' | 'dark') => void;
  /** Returns true when user already selected a theme manually. */
  hasManualThemeOverride: () => boolean;
}

export interface UseEitaaResult {
  env: EitaaEnvironmentInfo;
  authStatus: EitaaAuthStatus;
  verifiedUser: EitaaVerifiedUser | null;
  homeScreenStatus: EitaaHomeScreenStatus;
  isVerifying: boolean;
  canAddToHomeScreen: boolean;
  addToHomeScreen: () => boolean;
}

export function useEitaa({
  showBackButton,
  onBack,
  theme,
  onSystemThemeChange,
  hasManualThemeOverride,
}: UseEitaaOptions): UseEitaaResult {
  const [env] = useState<EitaaEnvironmentInfo>(() => eitaaSdk.getEnvironment());
  const [authStatus, setAuthStatus] = useState<EitaaAuthStatus>(() =>
    env.isEitaa && env.hasInitData ? 'checking' : 'not-eitaa'
  );
  const [verifiedUser, setVerifiedUser] = useState<EitaaVerifiedUser | null>(null);
  const [homeScreenStatus, setHomeScreenStatus] = useState<EitaaHomeScreenStatus>('unsupported');

  // Held strictly in JS memory (never stored in localStorage or sessionStorage)
  const sessionTokenRef = useRef<string | null>(null);
  const onBackRef = useRef(onBack);
  const hasManualThemeRef = useRef(hasManualThemeOverride);
  const onThemeChangeRef = useRef(onSystemThemeChange);
  const authStartedRef = useRef(false);

  onBackRef.current = onBack;
  hasManualThemeRef.current = hasManualThemeOverride;
  onThemeChangeRef.current = onSystemThemeChange;

  // 1. Initialize SDK lifecycle, theme, safe area, viewport, and home screen status
  useEffect(() => {
    if (!env.isEitaa) return;

    eitaaSdk.ready();
    eitaaSdk.expand();

    // Mark document root so CSS can adapt smoothly without altering normal browser rendering
    document.documentElement.dataset.eitaaPlatform = env.platform;

    const cleanupSafeArea = subscribeEitaaSafeArea();
    const cleanupTheme = subscribeEitaaTheme((scheme) => {
      if (!hasManualThemeRef.current()) {
        onThemeChangeRef.current(scheme);
      }
    });

    if (env.supportsAddToHomeScreen) {
      eitaaSdk.checkHomeScreenStatus().then((status) => setHomeScreenStatus(status));
    }

    return () => {
      cleanupSafeArea();
      cleanupTheme();
      delete document.documentElement.dataset.eitaaPlatform;
    };
  }, [env.isEitaa, env.platform, env.supportsAddToHomeScreen]);

  // 2. Keep Eitaa WebView header/background colors aligned with active theme
  useEffect(() => {
    if (!env.isEitaa) return;
    syncEitaaChromeTheme(theme);
  }, [env.isEitaa, theme]);

  // 3. Manage native BackButton visibility & single deduplicated listener
  useEffect(() => {
    if (!env.supportsBackButton) return;

    const handleBackClick = () => {
      onBackRef.current();
    };

    const cleanupClick = eitaaSdk.onBackButtonClick(handleBackClick);
    eitaaSdk.setBackButtonVisible(showBackButton);

    return () => {
      cleanupClick();
      eitaaSdk.setBackButtonVisible(false);
    };
  }, [env.supportsBackButton, showBackButton]);

  // 4. Seamless server-side initData authentication & first-visit welcome message flow
  useEffect(() => {
    if (!env.isEitaa || !env.hasInitData || authStartedRef.current) return;
    authStartedRef.current = true;

    let cancelled = false;

    const runSeamlessAuthAndWelcome = async () => {
      const initData = eitaaSdk.getInitData();
      if (!initData) {
        if (!cancelled) setAuthStatus('invalid');
        return;
      }

      const authRes = await verifyEitaaInitData(initData);
      if (cancelled) return;

      if (!authRes.ok || !authRes.sessionToken || !authRes.user) {
        setAuthStatus(authRes.status);
        return;
      }

      sessionTokenRef.current = authRes.sessionToken;
      setVerifiedUser(authRes.user);
      setAuthStatus('verified');

      // First-visit welcome message: only if server confirms it has not been sent yet
      if (authRes.welcomeSent) {
        return;
      }

      let hasWritePermission = authRes.user.allowsWriteToPm;
      if (!hasWritePermission && env.supportsWriteAccess && !getWelcomeAttempted(authRes.user.id)) {
        setWelcomeAttempted(authRes.user.id);
        hasWritePermission = await eitaaSdk.requestWriteAccess();
      }

      if (!hasWritePermission || cancelled) {
        return;
      }

      const token = sessionTokenRef.current;
      if (token) {
        await requestEitaaWelcomeMessage(token);
      }
    };

    void runSeamlessAuthAndWelcome();

    return () => {
      cancelled = true;
    };
  }, [env.isEitaa, env.hasInitData, env.supportsWriteAccess]);

  const addToHomeScreen = useCallback(() => {
    if (!env.supportsAddToHomeScreen) return false;
    const ok = eitaaSdk.addToHomeScreen();
    if (ok) {
      setHomeScreenStatus('added');
    }
    return ok;
  }, [env.supportsAddToHomeScreen]);

  return {
    env,
    authStatus,
    verifiedUser,
    homeScreenStatus,
    isVerifying: authStatus === 'checking',
    canAddToHomeScreen:
      env.isEitaa && env.supportsAddToHomeScreen && homeScreenStatus !== 'added',
    addToHomeScreen,
  };
}

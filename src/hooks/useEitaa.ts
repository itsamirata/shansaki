import { useCallback, useEffect, useRef, useState } from 'react';
import type { AppPaletteId } from '../data/palettes';
import { verifyEitaaInitData } from '../eitaa/apiClient';
import { subscribeEitaaSafeArea } from '../eitaa/safeArea';
import { eitaaSdk } from '../eitaa/sdk';
import { subscribeEitaaTheme, syncEitaaChromeTheme } from '../eitaa/theme';
import type {
  EitaaAuthStatus,
  EitaaEnvironmentInfo,
  EitaaHomeScreenStatus,
  EitaaVerifiedUser,
} from '../eitaa/types';

interface UseEitaaOptions {
  /** Whether the user is currently on an inner page (tool view or non-home tab). */
  showBackButton: boolean;
  /** Called when the Eitaa native BackButton is pressed. */
  onBack: () => void;
  /** Active Shansaki UI theme, synced to Eitaa chrome colors. */
  theme: 'light' | 'dark';
  /** Active Shansaki UI color palette, synced to Eitaa chrome colors. */
  palette?: AppPaletteId;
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
  retryAuth: () => void;
}

export function useEitaa({
  showBackButton,
  onBack,
  theme,
  palette,
  onSystemThemeChange,
  hasManualThemeOverride,
}: UseEitaaOptions): UseEitaaResult {
  const [env] = useState<EitaaEnvironmentInfo>(() => eitaaSdk.getEnvironment());
  const [authStatus, setAuthStatus] = useState<EitaaAuthStatus>(() =>
    env.isEitaa ? (env.hasInitData ? 'checking' : 'invalid') : 'not-eitaa'
  );
  const [verifiedUser, setVerifiedUser] = useState<EitaaVerifiedUser | null>(null);
  const [homeScreenStatus, setHomeScreenStatus] = useState<EitaaHomeScreenStatus>('unsupported');
  const [authAttempt, setAuthAttempt] = useState(0);
  const onBackRef = useRef(onBack);
  const hasManualThemeRef = useRef(hasManualThemeOverride);
  const onThemeChangeRef = useRef(onSystemThemeChange);

  onBackRef.current = onBack;
  hasManualThemeRef.current = hasManualThemeOverride;
  onThemeChangeRef.current = onSystemThemeChange;

  useEffect(() => {
    if (!env.isEitaa) return;

    eitaaSdk.ready();
    eitaaSdk.expand();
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

  useEffect(() => {
    if (!env.isEitaa) return;
    syncEitaaChromeTheme(theme, palette);
  }, [env.isEitaa, theme, palette]);

  useEffect(() => {
    if (!env.supportsBackButton) return;

    const handleBackClick = () => onBackRef.current();
    return eitaaSdk.onBackButtonClick(handleBackClick);
  }, [env.supportsBackButton]);

  useEffect(() => {
    if (env.supportsBackButton) {
      eitaaSdk.setBackButtonVisible(showBackButton);
    }
  }, [env.supportsBackButton, showBackButton]);

  useEffect(
    () => () => {
      if (env.supportsBackButton) {
        eitaaSdk.setBackButtonVisible(false);
      }
    },
    [env.supportsBackButton]
  );

  useEffect(() => {
    if (!env.isEitaa) return;
    let cancelled = false;

    const authenticate = async () => {
      setVerifiedUser(null);
      setAuthStatus('checking');
      const initData = eitaaSdk.getInitData();
      if (!initData) {
        setAuthStatus('invalid');
        return;
      }

      const authRes = await verifyEitaaInitData(initData);
      if (cancelled) return;

      if (authRes.ok && authRes.user) {
        setVerifiedUser(authRes.user);
        setAuthStatus('verified');
      } else {
        setAuthStatus(authRes.status);
      }
    };

    void authenticate();
    return () => {
      cancelled = true;
    };
  }, [env.isEitaa, authAttempt]);

  const retryAuth = useCallback(() => {
    setAuthStatus('checking');
    setAuthAttempt((attempt) => attempt + 1);
  }, []);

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
    retryAuth,
  };
}

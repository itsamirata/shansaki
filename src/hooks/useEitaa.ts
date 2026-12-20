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
  EitaaWelcomeFlowStatus,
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
  welcomeStatus: EitaaWelcomeFlowStatus;
  welcomeError: string | null;
  canRetryWelcome: boolean;
  retryWelcomePermission: () => Promise<boolean>;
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
  const [welcomeStatus, setWelcomeStatus] = useState<EitaaWelcomeFlowStatus>('idle');
  const [welcomeError, setWelcomeError] = useState<string | null>(null);

  // Held strictly in JS memory (never stored in localStorage or sessionStorage)
  const sessionTokenRef = useRef<string | null>(null);
  const verifiedUserRef = useRef<EitaaVerifiedUser | null>(null);
  const onBackRef = useRef(onBack);
  const hasManualThemeRef = useRef(hasManualThemeOverride);
  const onThemeChangeRef = useRef(onSystemThemeChange);
  const authStartedRef = useRef(false);
  const mountedRef = useRef(true);
  const welcomeInFlightRef = useRef(false);
  const welcomeDoneRef = useRef(false);
  const writePermissionGrantedRef = useRef(false);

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

  const runWelcomeFlow = useCallback(
    async (user: EitaaVerifiedUser, token: string, isManualRetry: boolean): Promise<boolean> => {
      if (welcomeInFlightRef.current || welcomeDoneRef.current) {
        return false;
      }

      welcomeInFlightRef.current = true;
      try {
        if (!writePermissionGrantedRef.current) {
          if (!env.supportsWriteAccess) {
            if (mountedRef.current) {
              setWelcomeStatus('permission-retryable');
              setWelcomeError('امکان درخواست مجوز ارسال پیام در این نسخه در دسترس نیست.');
            }
            return false;
          }

          if (!isManualRetry && getWelcomeAttempted(user.id)) {
            if (mountedRef.current) {
              setWelcomeStatus('permission-denied');
              setWelcomeError(null);
            }
            return false;
          }

          if (mountedRef.current) {
            setWelcomeStatus('requesting-permission');
            setWelcomeError(null);
          }

          const outcome = await eitaaSdk.requestWriteAccessDetailed();

          // Do not persist the prompt flag if the mini app was closed/unmounted mid-prompt
          if (!mountedRef.current) {
            return false;
          }

          if (outcome === 'timeout') {
            setWelcomeStatus('permission-retryable');
            setWelcomeError('پاسخ درخواست مجوز ارسال پیام دریافت نشد. می‌توانید دوباره تلاش کنید.');
            return false;
          }

          if (outcome === 'error') {
            setWelcomeStatus('permission-retryable');
            setWelcomeError('درخواست مجوز ارسال پیام با خطا مواجه شد. می‌توانید دوباره تلاش کنید.');
            return false;
          }

          if (outcome === 'unsupported') {
            setWelcomeStatus('permission-retryable');
            setWelcomeError('امکان درخواست مجوز ارسال پیام در این نسخه در دسترس نیست.');
            return false;
          }

          if (outcome === 'denied') {
            // Avoid nagging automatically on every open; manual retry remains available
            setWelcomeAttempted(user.id);
            setWelcomeStatus('permission-denied');
            setWelcomeError(null);
            return false;
          }

          writePermissionGrantedRef.current = true;
        }

        if (!mountedRef.current) {
          return false;
        }

        setWelcomeStatus('sending');
        setWelcomeError(null);

        const welcomeRes = await requestEitaaWelcomeMessage(token);

        if (
          welcomeRes.ok &&
          (welcomeRes.status === 'sent' || welcomeRes.status === 'already-sent')
        ) {
          welcomeDoneRef.current = true;
          setWelcomeAttempted(user.id);
          if (mountedRef.current) {
            setWelcomeStatus(welcomeRes.status);
            setWelcomeError(null);
          }
          return true;
        }

        if (!mountedRef.current) {
          return false;
        }

        if (welcomeRes.status === 'forbidden') {
          setWelcomeStatus('error');
          setWelcomeError(welcomeRes.message || 'نشست معتبر نیست یا منقضی شده است.');
          return false;
        }

        if (welcomeRes.status === 'unconfigured') {
          setWelcomeStatus('error');
          setWelcomeError(
            welcomeRes.message || 'سرویس ارسال پیام خوش‌آمدگویی هنوز پیکربندی نشده است.'
          );
          return false;
        }

        setWelcomeStatus('send-failed');
        setWelcomeError(
          welcomeRes.message || 'ارسال پیام خوش‌آمدگویی انجام نشد. می‌توانید دوباره تلاش کنید.'
        );
        return false;
      } finally {
        welcomeInFlightRef.current = false;
      }
    },
    [env.supportsWriteAccess]
  );

  // 4. Seamless server-side initData authentication & first-visit welcome message flow
  useEffect(() => {
    mountedRef.current = true;

    if (env.isEitaa && env.hasInitData && !authStartedRef.current) {
      authStartedRef.current = true;

      const runSeamlessAuthAndWelcome = async () => {
        const initData = eitaaSdk.getInitData();
        if (!initData) {
          if (mountedRef.current) setAuthStatus('invalid');
          return;
        }

        const authRes = await verifyEitaaInitData(initData);
        if (!mountedRef.current) return;

        if (!authRes.ok || !authRes.sessionToken || !authRes.user) {
          setAuthStatus(authRes.status);
          return;
        }

        sessionTokenRef.current = authRes.sessionToken;
        verifiedUserRef.current = authRes.user;
        writePermissionGrantedRef.current = authRes.user.allowsWriteToPm;
        setVerifiedUser(authRes.user);
        setAuthStatus('verified');

        // First-visit welcome message: only if server confirms it has not been sent yet
        if (authRes.welcomeSent) {
          welcomeDoneRef.current = true;
          setWelcomeAttempted(authRes.user.id);
          setWelcomeStatus('already-sent');
          setWelcomeError(null);
          return;
        }

        await runWelcomeFlow(authRes.user, authRes.sessionToken, false);
      };

      void runSeamlessAuthAndWelcome();
    }

    return () => {
      mountedRef.current = false;
    };
  }, [env.isEitaa, env.hasInitData, runWelcomeFlow]);

  const retryWelcomePermission = useCallback(async (): Promise<boolean> => {
    const user = verifiedUserRef.current;
    const token = sessionTokenRef.current;
    if (!user || !token || welcomeDoneRef.current) {
      return false;
    }
    return runWelcomeFlow(user, token, true);
  }, [runWelcomeFlow]);

  const canRetryWelcome =
    authStatus === 'verified' &&
    welcomeStatus !== 'sent' &&
    welcomeStatus !== 'already-sent' &&
    (welcomeStatus === 'send-failed' ||
      ((welcomeStatus === 'permission-denied' || welcomeStatus === 'permission-retryable') &&
        env.supportsWriteAccess));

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
    welcomeStatus,
    welcomeError,
    canRetryWelcome,
    retryWelcomePermission,
    isVerifying: authStatus === 'checking',
    canAddToHomeScreen:
      env.isEitaa && env.supportsAddToHomeScreen && homeScreenStatus !== 'added',
    addToHomeScreen,
  };
}

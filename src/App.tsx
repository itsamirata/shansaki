import { ArrowRight, Clock, Grid2x2, Heart, Moon, Settings, Sun } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { OfflineIndicator } from './components/OfflineIndicator';
import { FavoriteButton, PWAInstallButton } from './components/PWAInstallButton';
import { CoinTool } from './components/tools/CoinTool';
import { ColorTool } from './components/tools/ColorTool';
import { DiceTool } from './components/tools/DiceTool';
import { EitherTool } from './components/tools/EitherTool';
import { LetterTool } from './components/tools/LetterTool';
import { LuckyTool } from './components/tools/LuckyTool';
import { NumberTool } from './components/tools/NumberTool';
import { PickerTool } from './components/tools/PickerTool';
import { RaffleTool } from './components/tools/RaffleTool';
import { ShuffleTool } from './components/tools/ShuffleTool';
import { TeamsTool } from './components/tools/TeamsTool';
import { WheelTool, type ToolProps } from './components/tools/WheelTool';
import { ConfettiBurst } from './components/ui/ConfettiBurst';
import { ResultPopup, type FloatingResultData } from './components/ui/ResultPopup';
import { FavoritesView } from './components/views/FavoritesView';
import { HistoryView } from './components/views/HistoryView';
import { HomeView } from './components/views/HomeView';
import { SettingsView } from './components/views/SettingsView';
import { AdlyPlacement } from './components/AdlyPlacement';
import { getPaletteCanvasHex, resolvePaletteId } from './data/palettes';
import { TOOL_MAP } from './data/tools';
import {
  DEFAULT_SETTINGS,
  DEFAULT_TOOL_STATE,
  type AppSettings,
  type HistoryEntry,
  type NavTab,
  type SavedToolState,
  type ToolId,
} from './types/app';
import { useEitaa } from './hooks/useEitaa';
import { vibrateLight } from './utils/feedback';
import { loadJSON, saveJSON, STORAGE_KEYS } from './utils/storage';

const NAV_ITEMS: Array<{ id: NavTab; label: string; icon: typeof Grid2x2 }> = [
  { id: 'home', label: 'ابزارها', icon: Grid2x2 },
  { id: 'favorites', label: 'علاقه‌مندی', icon: Heart },
  { id: 'history', label: 'تاریخچه', icon: Clock },
  { id: 'settings', label: 'تنظیمات', icon: Settings },
];

const TAB_IDS = new Set<NavTab>(['home', 'favorites', 'history', 'settings']);

function parseRouteFromHash(): { tab: NavTab; tool: ToolId | null } {
  if (typeof window === 'undefined') return { tab: 'home', tool: null };
  const raw = window.location.hash.replace(/^#\/?/, '').trim();
  if (!raw) return { tab: 'home', tool: null };
  if (TOOL_MAP.has(raw)) {
    return { tab: 'home', tool: raw as ToolId };
  }
  if (TAB_IDS.has(raw as NavTab)) {
    return { tab: raw as NavTab, tool: null };
  }
  return { tab: 'home', tool: null };
}

export default function App() {
  const initialRoute = parseRouteFromHash();
  const [activeTab, setActiveTab] = useState<NavTab>(initialRoute.tab);
  const [activeTool, setActiveTool] = useState<ToolId | null>(initialRoute.tool);

  const [history, setHistory] = useState<HistoryEntry[]>(() =>
    loadJSON<HistoryEntry[]>(STORAGE_KEYS.history, [])
  );
  const [favorites, setFavorites] = useState<ToolId[]>(() =>
    loadJSON<ToolId[]>(STORAGE_KEYS.favorites, ['wheel', 'dice', 'raffle'])
  );
  const [settings, setSettings] = useState<AppSettings>(() => {
    const loaded = loadJSON<AppSettings>(STORAGE_KEYS.settings, DEFAULT_SETTINGS);
    return {
      ...DEFAULT_SETTINGS,
      ...loaded,
      palette: resolvePaletteId(loaded?.palette),
    };
  });
  const [toolState, setToolState] = useState<SavedToolState>(() =>
    loadJSON<SavedToolState>(STORAGE_KEYS.toolState, DEFAULT_TOOL_STATE)
  );

  const [toast, setToast] = useState<string | null>(null);
  const [floatingResult, setFloatingResult] = useState<FloatingResultData | null>(null);
  const [confettiKey, setConfettiKey] = useState(0);
  const toastTimerRef = useRef<number | null>(null);
  const lastRouteHashRef = useRef(typeof window === 'undefined' ? '' : window.location.hash);

  // Sync localStorage
  useEffect(() => saveJSON(STORAGE_KEYS.history, history), [history]);
  useEffect(() => saveJSON(STORAGE_KEYS.favorites, favorites), [favorites]);
  useEffect(() => saveJSON(STORAGE_KEYS.settings, settings), [settings]);
  useEffect(() => saveJSON(STORAGE_KEYS.toolState, toolState), [toolState]);

  // Apply theme class, active palette attribute, & browser theme-color globally
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const paletteId = resolvePaletteId(settings.palette);
    root.setAttribute('data-palette', paletteId);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', getPaletteCanvasHex(settings.theme, paletteId));
    }
  }, [settings.theme, settings.palette]);

  // Keep a home entry behind a deep-linked inner route so Back never leaves the mini app.
  useEffect(() => {
    const initialHash = window.location.hash;
    const route = parseRouteFromHash();
    const state = window.history.state;
    const hasAppHistoryState =
      typeof state === 'object' && state !== null && state.shanskiInternal === true;
    const baseUrl = `${window.location.pathname}${window.location.search}`;

    if (!hasAppHistoryState && (route.tool || route.tab !== 'home')) {
      window.history.replaceState({ shanskiInternal: true }, '', baseUrl);
      window.history.pushState({ shanskiInternal: true }, '', `${baseUrl}${initialHash}`);
    } else if (!hasAppHistoryState) {
      window.history.replaceState({ shanskiInternal: true }, '', window.location.href);
    }

    lastRouteHashRef.current = window.location.hash;
    const syncRouteFromLocation = () => {
      const currentHash = window.location.hash;
      if (currentHash === lastRouteHashRef.current) return;
      lastRouteHashRef.current = currentHash;
      const next = parseRouteFromHash();
      setActiveTab(next.tab);
      setActiveTool(next.tool);
      setFloatingResult(null);
      window.scrollTo({ top: 0, behavior: 'auto' });
    };
    window.addEventListener('hashchange', syncRouteFromLocation);
    window.addEventListener('popstate', syncRouteFromLocation);
    return () => {
      window.removeEventListener('hashchange', syncRouteFromLocation);
      window.removeEventListener('popstate', syncRouteFromLocation);
    };
  }, []);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2100);
  }, []);

  const pushAppRoute = useCallback((hash: string) => {
    const url = `${window.location.pathname}${window.location.search}${hash}`;
    window.history.pushState({ shanskiInternal: true }, '', url);
    lastRouteHashRef.current = window.location.hash;
  }, []);

  const navigateToTab = useCallback((tab: NavTab) => {
    const currentRoute = parseRouteFromHash();
    if (currentRoute.tool || currentRoute.tab !== tab) {
      pushAppRoute(tab === 'home' ? '' : `#${tab}`);
    }
    setActiveTool(null);
    setActiveTab(tab);
    setFloatingResult(null);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pushAppRoute]);

  const openTool = useCallback(
    (id: ToolId) => {
      vibrateLight(settings, 10);
      if (parseRouteFromHash().tool !== id) {
        pushAppRoute(`#${id}`);
      }
      setActiveTool(id);
      setActiveTab('home');
      setFloatingResult(null);
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [pushAppRoute, settings]
  );

  const handleBack = useCallback(() => {
    window.history.back();
  }, []);

  const handleToggleFavorite = useCallback(
    (id: ToolId) => {
      vibrateLight(settings, 12);
      setFavorites((prev) => {
        const exists = prev.includes(id);
        showToast(exists ? 'از علاقه‌مندی‌ها حذف شد' : 'به علاقه‌مندی‌ها اضافه شد');
        return exists ? prev.filter((item) => item !== id) : [...prev, id];
      });
    },
    [settings, showToast]
  );

  const handleAddHistory = useCallback((toolId: ToolId, summary: string, detail?: string) => {
    const meta = TOOL_MAP.get(toolId);
    const entry: HistoryEntry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      toolId,
      toolTitle: meta?.title ?? 'شانسکی',
      summary,
      detail,
      createdAt: Date.now(),
    };
    setHistory((prev) => [entry, ...prev].slice(0, 100));
  }, []);

  const handleUpdateToolState = useCallback(
    <K extends keyof SavedToolState>(key: K, value: SavedToolState[K]) => {
      setToolState((prev) => ({ ...prev, [key]: value }));
    },
    []
  );

  const handleToggleTheme = useCallback(() => {
    vibrateLight(settings, 8);
    try {
      window.localStorage.setItem(STORAGE_KEYS.themeManual, '1');
    } catch {
      // ignore
    }
    setSettings((prev) => ({ ...prev, theme: prev.theme === 'dark' ? 'light' : 'dark' }));
  }, [settings]);

  const handleUpdateSettings = useCallback(
    (next: AppSettings) => {
      if (next.theme !== settings.theme) {
        try {
          window.localStorage.setItem(STORAGE_KEYS.themeManual, '1');
        } catch {
          // ignore
        }
      }
      setSettings(next);
    },
    [settings.theme]
  );

  const handleSystemThemeChange = useCallback((scheme: 'light' | 'dark') => {
    setSettings((prev) => (prev.theme === scheme ? prev : { ...prev, theme: scheme }));
  }, []);

  const hasManualThemeOverride = useCallback(() => {
    try {
      return window.localStorage.getItem(STORAGE_KEYS.themeManual) === '1';
    } catch {
      return false;
    }
  }, []);

  const handleEitaaBack = useCallback(() => {
    window.history.back();
  }, []);

  const eitaa = useEitaa({
    showBackButton: Boolean(activeTool || activeTab !== 'home'),
    onBack: handleEitaaBack,
    theme: settings.theme,
    palette: settings.palette,
    onSystemThemeChange: handleSystemThemeChange,
    hasManualThemeOverride,
  });

  const handleAddToHomeScreen = useCallback(() => {
    const ok = eitaa.addToHomeScreen();
    if (ok) {
      showToast('درخواست افزودن به صفحه اصلی ارسال شد');
    }
  }, [eitaa, showToast]);

  const handleDeleteHistory = useCallback((id: string) => {
    setHistory((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const handleClearHistory = useCallback(() => {
    setHistory([]);
  }, []);

  const handleResetAll = useCallback(() => {
    setHistory([]);
    setFavorites(['wheel', 'dice', 'raffle']);
    setSettings(DEFAULT_SETTINGS);
    setToolState(DEFAULT_TOOL_STATE);
    setFloatingResult(null);
  }, []);

  const activeToolMeta = activeTool ? TOOL_MAP.get(activeTool) : undefined;

  const toolProps: ToolProps = {
    state: toolState,
    updateState: handleUpdateToolState,
    settings,
    onAddHistory: handleAddHistory,
    onNotify: showToast,
    onCelebrate: () => setConfettiKey((k) => k + 1),
    onShowResult: setFloatingResult,
  };

  const renderActiveTool = () => {
    switch (activeTool) {
      case 'wheel':
        return <WheelTool {...toolProps} />;
      case 'dice':
        return <DiceTool {...toolProps} />;
      case 'coin':
        return <CoinTool {...toolProps} />;
      case 'raffle':
        return <RaffleTool {...toolProps} />;
      case 'number':
        return <NumberTool {...toolProps} />;
      case 'picker':
        return <PickerTool {...toolProps} />;
      case 'teams':
        return <TeamsTool {...toolProps} />;
      case 'letter':
        return <LetterTool {...toolProps} />;
      case 'color':
        return <ColorTool {...toolProps} />;
      case 'either':
        return <EitherTool {...toolProps} />;
      case 'shuffle':
        return <ShuffleTool {...toolProps} />;
      case 'lucky':
        return <LuckyTool {...toolProps} />;
      default:
        return null;
    }
  };

  return (
    <div className="shanski-bg app-viewport-min-h flex flex-col text-theme-primary">
      <ConfettiBurst triggerKey={confettiKey} palette={settings.palette} />

      {/* Seamless Eitaa initData check gate — shown briefly ONLY inside Eitaa with initData */}
      {eitaa.isVerifying && (
        <div
          role="status"
          aria-live="polite"
          className="fixed inset-0 z-[120] overlay-backdrop flex items-center justify-center p-6"
        >
          <div className="liquid-modal w-full max-w-xs p-6 flex flex-col items-center text-center gap-3">
            <img
              src="./icon.svg"
              alt=""
              aria-hidden="true"
              className="relative z-10 w-12 h-12 rounded-2xl shadow-md"
            />
            <div className="relative z-10 text-base font-extrabold text-theme-primary">
              شانسکی
            </div>
            <div className="relative z-10 text-xs text-theme-secondary">
              در حال آماده‌سازی در ایتا...
            </div>
          </div>
        </div>
      )}

      {eitaa.env.isEitaa &&
        !eitaa.isVerifying &&
        eitaa.authStatus !== 'verified' && (
          <div
            role="alert"
            aria-live="assertive"
            className="fixed inset-0 z-[120] overlay-backdrop flex items-center justify-center p-6"
          >
            <div className="liquid-modal w-full max-w-sm p-6 flex flex-col items-center text-center gap-4">
              <div className="relative z-10 text-base font-extrabold text-theme-primary">
                ورود با ایتا انجام نشد
              </div>
              <p className="relative z-10 text-sm leading-6 text-theme-secondary">
                {eitaa.authStatus === 'unconfigured'
                  ? 'سرویس احراز هویت هنوز پیکربندی نشده است.'
                  : eitaa.authStatus === 'unavailable'
                    ? 'ارتباط با سرویس احراز هویت برقرار نشد. اتصال را بررسی و دوباره تلاش کنید.'
                    : 'اطلاعات ورود ایتا نامعتبر یا منقضی است. برنامک را دوباره از داخل ایتا باز کنید.'}
              </p>
              <button
                type="button"
                onClick={eitaa.retryAuth}
                className="relative z-10 btn-primary min-h-[44px] rounded-2xl px-5 text-sm font-bold"
              >
                تلاش دوباره
              </button>
            </div>
          </div>
        )}

      {/* Top Floating Liquid Glass Header Island — Fixed so it never moves on scroll */}
      <div className="fixed inset-x-0 top-0 z-40 safe-top-offset px-3 sm:px-6 pointer-events-none">
        <div className="max-w-6xl mx-auto flex items-center gap-2 pointer-events-none">
          <header className="liquid-island pointer-events-auto flex-1 h-[60px] px-3.5 sm:px-5 flex items-center justify-between gap-3">
            {/* Brand / Back */}
            <div className="relative z-10 flex items-center gap-2.5 min-w-0">
              {activeToolMeta ? (
                <>
                  <button
                    type="button"
                    onClick={handleBack}
                    aria-label="بازگشت"
                    className="press-subtle min-w-[40px] min-h-[40px] -mr-1 rounded-full inline-flex items-center justify-center text-theme-primary hover:bg-black/5 dark:hover:bg-white/10 shrink-0"
                  >
                    <ArrowRight className="w-5 h-5" />
                  </button>
                  <span className="text-base sm:text-lg font-extrabold text-theme-primary truncate">
                    {activeToolMeta.title}
                  </span>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => navigateToTab('home')}
                  className="press-subtle flex items-center gap-2.5 whitespace-nowrap shrink-0 rounded-full pr-0.5 pl-2 py-1"
                >
                  <img
                    src="./icon.svg"
                    alt=""
                    aria-hidden="true"
                    className="w-8 h-8 rounded-xl shrink-0 shadow-sm"
                  />
                  <span className="text-lg font-black tracking-tight text-theme-primary">
                    شانسکی
                  </span>
                </button>
              )}
              {/* Compact offline chip right beside header title */}
              <OfflineIndicator />
            </div>

            {/* Right-end (RTL left) contextual controls */}
            <div className="relative z-10 flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={handleToggleTheme}
                aria-label={settings.theme === 'dark' ? 'تغییر به تم روشن' : 'تغییر به تم تاریک'}
                className="press-subtle min-w-[40px] min-h-[40px] rounded-full inline-flex items-center justify-center text-theme-secondary hover:text-theme-primary hover:bg-black/5 dark:hover:bg-white/10"
              >
                {settings.theme === 'dark' ? (
                  <Sun className="w-[18px] h-[18px]" />
                ) : (
                  <Moon className="w-[18px] h-[18px]" />
                )}
              </button>
              {activeToolMeta ? (
                <FavoriteButton
                  active={favorites.includes(activeToolMeta.id)}
                  label={activeToolMeta.title}
                  onToggle={() => handleToggleFavorite(activeToolMeta.id)}
                />
              ) : (
                <PWAInstallButton
                  variant="compact"
                  isEitaa={eitaa.env.isEitaa}
                  onNotify={showToast}
                />
              )}
            </div>
          </header>
        </div>
      </div>

      {/* Main Content Workspace — generous padding so nothing ever hides under fixed islands */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 main-top-clearance main-bottom-clearance">
        {activeTool ? (
          <AdlyPlacement key="tool" placement="tool">
            <div key={activeTool} className="animate-view-enter">
              {renderActiveTool()}
            </div>
          </AdlyPlacement>
        ) : activeTab === 'home' ? (
          <AdlyPlacement key="home" placement="home">
            <HomeView
              favorites={favorites}
              onOpenTool={openTool}
              onToggleFavorite={handleToggleFavorite}
            />
          </AdlyPlacement>
        ) : activeTab === 'favorites' ? (
          <FavoritesView
            key="favorites"
            favorites={favorites}
            onOpenTool={openTool}
            onToggleFavorite={handleToggleFavorite}
            onGoHome={() => navigateToTab('home')}
          />
        ) : activeTab === 'history' ? (
          <HistoryView
            key="history"
            history={history}
            onDeleteEntry={handleDeleteHistory}
            onClearHistory={handleClearHistory}
            onNotify={showToast}
          />
        ) : (
          <SettingsView
            key="settings"
            settings={settings}
            historyCount={history.length}
            favoritesCount={favorites.length}
            canAddToHomeScreen={eitaa.canAddToHomeScreen}
            onAddToHomeScreen={handleAddToHomeScreen}
            onUpdateSettings={handleUpdateSettings}
            onClearHistory={handleClearHistory}
            onResetAll={handleResetAll}
            onNotify={showToast}
          />
        )}
      </main>

      {/* Bottom Floating Liquid Glass Tab Navigation Island — Unified on Mobile & Desktop */}
      <div className="fixed inset-x-0 safe-bottom-offset z-40 px-3 sm:px-6 pointer-events-none flex justify-center">
        <nav
          aria-label="ناوبری تب‌ها"
          className="liquid-island pointer-events-auto w-full max-w-lg h-[66px] p-1.5 grid grid-cols-4 items-center gap-1"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = !activeTool && activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateToTab(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative z-10 h-full rounded-[20px] flex flex-col items-center justify-center gap-1 transition-all duration-200 ${
                  isActive
                    ? 'island-tab-active'
                    : 'text-theme-secondary hover:text-theme-primary hover:bg-black/[0.04] dark:hover:bg-white/[0.06] border border-transparent'
                }`}
              >
                <Icon
                  className={`w-[19px] h-[19px] transition-transform duration-200 ${
                    isActive ? 'scale-105' : ''
                  } ${isActive && item.id === 'favorites' ? 'fill-current' : ''}`}
                />
                <span className="text-[11px] font-bold leading-none whitespace-nowrap">
                  {item.label}
                </span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Unified Floating Result Popup (Wheel, Raffle, Picker, Teams, Shuffle) */}
      <ResultPopup
        result={floatingResult}
        onClose={() => setFloatingResult(null)}
        onNotify={showToast}
      />

      {/* Lightweight Toast Notification positioned directly below Top Header Island */}
      {toast && (
        <div
          key={toast}
          role="status"
          aria-live="polite"
          className="fixed top-[80px] left-1/2 z-[110] liquid-modal px-4 py-2 text-xs font-bold text-theme-primary animate-toast-in whitespace-nowrap pointer-events-none"
        >
          <span className="relative z-10">{toast}</span>
        </div>
      )}
    </div>
  );
}

import { Moon, RotateCcw, Smartphone, Sun, Trash2 } from 'lucide-react';
import { useState } from 'react';
import type { AppSettings, AppTheme } from '../../types/app';
import { toPersianDigits } from '../../utils/random';
import { ConfirmSheet } from '../ui/ConfirmSheet';
import { ToggleSwitch } from '../ui/ToggleSwitch';

interface SettingsViewProps {
  settings: AppSettings;
  historyCount: number;
  favoritesCount: number;
  canAddToHomeScreen?: boolean;
  onAddToHomeScreen?: () => void;
  onUpdateSettings: (next: AppSettings) => void;
  onClearHistory: () => void;
  onResetAll: () => void;
  onNotify: (message: string) => void;
}

export function SettingsView({
  settings,
  historyCount,
  favoritesCount,
  canAddToHomeScreen = false,
  onAddToHomeScreen,
  onUpdateSettings,
  onClearHistory,
  onResetAll,
  onNotify,
}: SettingsViewProps) {
  const [confirmMode, setConfirmMode] = useState<'history' | 'reset' | null>(null);

  const setTheme = (theme: AppTheme) => {
    onUpdateSettings({ ...settings, theme });
  };

  return (
    <div className="max-w-xl mx-auto space-y-5 animate-result-pop">
      <div>
        <h1 className="text-xl sm:text-2xl font-black text-theme-primary">تنظیمات</h1>
        <p className="text-xs text-theme-secondary mt-1">
          تمام اطلاعات فقط روی همین دستگاه ذخیره می‌شوند.
        </p>
      </div>

      {/* Appearance / Theme Switch */}
      <div className="glass-panel rounded-3xl p-5">
        <div className="text-sm font-bold text-theme-primary mb-3">تم ظاهری</div>
        <div className="glass-subtle grid grid-cols-2 gap-1.5 p-1 rounded-2xl">
          <button
            type="button"
            onClick={() => setTheme('dark')}
            className={`min-h-[46px] rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all ${
              settings.theme === 'dark'
                ? 'island-tab-active'
                : 'text-theme-secondary hover:text-theme-primary'
            }`}
          >
            <Moon className="w-4 h-4" />
            <span>تاریک</span>
          </button>
          <button
            type="button"
            onClick={() => setTheme('light')}
            className={`min-h-[46px] rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all ${
              settings.theme === 'light'
                ? 'island-tab-active'
                : 'text-theme-secondary hover:text-theme-primary'
            }`}
          >
            <Sun className="w-4 h-4" />
            <span>روشن</span>
          </button>
        </div>
      </div>

      {/* Sound & Haptic */}
      <div className="glass-panel rounded-3xl p-5 space-y-1">
        <ToggleSwitch
          label="افکت صوتی"
          description="پخش صدای کوتاه هنگام چرخش و اعلام نتیجه"
          checked={settings.soundEnabled}
          onChange={(val) => onUpdateSettings({ ...settings, soundEnabled: val })}
        />
        <div className="border-t glass-divider" />
        <ToggleSwitch
          label="لرزش لمسی"
          description="ویبره ظریف روی گوشی هنگام انتخاب نتیجه"
          checked={settings.hapticEnabled}
          onChange={(val) => onUpdateSettings({ ...settings, hapticEnabled: val })}
        />
      </div>

      {/* Data Management */}
      <div className="glass-panel rounded-3xl p-5 space-y-3">
        <div className="flex items-center justify-between text-xs text-theme-secondary pb-1">
          <span>حافظه دستگاه</span>
          <span className="tabular-nums">
            {toPersianDigits(historyCount)} نتیجه · {toPersianDigits(favoritesCount)} علاقه‌مندی
          </span>
        </div>

        <button
          type="button"
          onClick={() => setConfirmMode('history')}
          disabled={historyCount === 0}
          className="btn-ghost w-full min-h-[48px] rounded-2xl px-4 text-sm font-medium text-rose-600 dark:text-rose-300 inline-flex items-center justify-between disabled:opacity-40"
        >
          <span>پاک‌کردن تاریخچه نتایج</span>
          <Trash2 className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() => setConfirmMode('reset')}
          className="btn-ghost w-full min-h-[48px] rounded-2xl px-4 text-sm font-medium inline-flex items-center justify-between"
        >
          <span>بازنشانی کامل تنظیمات و فهرست‌ها</span>
          <RotateCcw className="w-4 h-4" />
        </button>

        {canAddToHomeScreen && onAddToHomeScreen && (
          <button
            type="button"
            onClick={onAddToHomeScreen}
            className="btn-ghost w-full min-h-[48px] rounded-2xl px-4 text-sm font-medium text-theme-accent inline-flex items-center justify-between"
          >
            <span>افزودن میانبر به صفحه اصلی</span>
            <Smartphone className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* About Developer — Unither Studio */}
      <section className="glass-panel rounded-3xl p-5 space-y-2.5 text-right">
        <div className="text-xs font-semibold text-theme-accent">درباره سازنده</div>
        <h2 className="text-sm sm:text-base font-extrabold text-theme-primary">
          توسعه‌دهنده: استودیو یونیتر (Unither Studio)
        </h2>
        <p className="text-xs sm:text-sm text-theme-secondary leading-7">
          شانسکی توسط استودیو یونیتر طراحی و توسعه داده شده است.
        </p>
        <p className="text-xs text-theme-secondary leading-6">
          تمام حقوق این اثر، شامل طراحی، هویت بصری، کدها و محتوای اختصاصی برنامه متعلق به استودیو یونیتر است.
        </p>
        <div className="pt-2.5 border-t glass-divider text-[11px] font-medium text-theme-muted" dir="ltr">
          © 2026 Unither Studio. All Rights Reserved.
        </div>
      </section>

      <ConfirmSheet
        open={confirmMode === 'history'}
        title="پاک‌کردن تاریخچه؟"
        description="تمام نتایج ذخیره‌شده در تاریخچه حذف خواهند شد."
        confirmLabel="پاک‌کردن"
        destructive
        onConfirm={() => {
          onClearHistory();
          setConfirmMode(null);
          onNotify('تاریخچه پاک شد');
        }}
        onCancel={() => setConfirmMode(null)}
      />

      <ConfirmSheet
        open={confirmMode === 'reset'}
        title="بازنشانی کامل؟"
        description="همه گزینه‌ها، علاقه‌مندی‌ها، تاریخچه و تنظیمات به حالت اولیه برمی‌گردند."
        confirmLabel="بازنشانی"
        destructive
        onConfirm={() => {
          onResetAll();
          setConfirmMode(null);
          onNotify('همه داده‌ها بازنشانی شدند');
        }}
        onCancel={() => setConfirmMode(null)}
      />
    </div>
  );
}

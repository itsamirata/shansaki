import { Download, Heart, Share, X } from 'lucide-react';
import { useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { Modal } from './ui/Modal';

interface PWAInstallButtonProps {
  variant?: 'card' | 'compact';
  isEitaa?: boolean;
  onNotify?: (msg: string) => void;
}

export function PWAInstallButton({
  variant = 'compact',
  isEitaa = false,
  onNotify,
}: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  // Browser PWA install UI is disabled inside Eitaa Mini App
  if (isEitaa || isInstalled) return null;

  const handleInstallClick = async () => {
    const ok = await install();
    if (ok) {
      onNotify?.('شانسکی با موفقیت نصب شد');
    }
  };

  if (!isInstallable && !isIOS) return null;

  return (
    <>
      {variant === 'card' ? (
        <button
          type="button"
          onClick={isInstallable ? handleInstallClick : () => setShowIOSGuide(true)}
          className="btn-primary w-full min-h-[50px] rounded-2xl text-sm font-bold inline-flex items-center justify-center gap-2"
        >
          <Download className="w-4 h-4" />
          <span>{isIOS ? 'راهنمای نصب روی آیفون' : 'نصب شانسکی روی گوشی'}</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={isInstallable ? handleInstallClick : () => setShowIOSGuide(true)}
          className="btn-ghost min-h-[38px] px-3 rounded-full inline-flex items-center gap-1.5 text-xs font-semibold text-theme-accent whitespace-nowrap shrink-0"
        >
          <Download className="w-3.5 h-3.5" />
          <span>نصب</span>
        </button>
      )}

      <Modal
        open={showIOSGuide}
        onClose={() => setShowIOSGuide(false)}
        closeOnEscape
        ariaLabelledBy="ios-install-title"
        size="sm"
      >
        <div className="relative z-10 p-6">
          <div className="flex items-center justify-between mb-3">
            <h3 id="ios-install-title" className="text-base font-bold text-theme-primary">
              نصب روی آیفون و آیپد
            </h3>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              aria-label="بستن"
              className="min-w-[36px] min-h-[36px] rounded-full inline-flex items-center justify-center text-theme-secondary hover:text-theme-primary hover:bg-black/5 dark:hover:bg-white/10"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <ol className="text-sm text-theme-secondary leading-8 space-y-2 list-decimal list-inside">
            <li>
              در مرورگر سافاری روی دکمه اشتراک‌گذاری{' '}
              <Share className="inline w-4 h-4 text-theme-accent mx-0.5" /> بزنید.
            </li>
            <li>گزینه «افزودن به صفحه اصلی» را انتخاب کنید.</li>
            <li>روی «افزودن» بزنید تا آیکون شانسکی اضافه شود.</li>
          </ol>
          <button
            type="button"
            onClick={() => setShowIOSGuide(false)}
            className="btn-primary w-full min-h-[48px] rounded-2xl text-sm font-bold mt-5"
          >
            متوجه شدم
          </button>
        </div>
      </Modal>
    </>
  );
}

export function FavoriteButton({
  active,
  label,
  onToggle,
}: {
  active: boolean;
  label: string;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onToggle();
      }}
      aria-label={active ? `حذف ${label} از علاقه‌مندی‌ها` : `افزودن ${label} به علاقه‌مندی‌ها`}
      className={`min-w-[40px] min-h-[40px] rounded-full inline-flex items-center justify-center transition-colors ${
        active
          ? 'text-violet-600 dark:text-violet-300 bg-violet-500/15'
          : 'text-theme-secondary hover:text-theme-primary hover:bg-black/5 dark:hover:bg-white/10'
      }`}
    >
      <Heart className={`w-4 h-4 ${active ? 'fill-current' : ''}`} />
    </button>
  );
}

import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/usePWAInstall';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      title="حالت آفلاین فعال است"
      className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap shrink-0 bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>آفلاین</span>
    </div>
  );
}

import { Trash2, X } from 'lucide-react';
import type { ReactNode } from 'react';
import { Modal } from './Modal';
import { ResultActions } from './ResultActions';

export interface FloatingResultData {
  id: string;
  title: string;
  subtitle?: string;
  headline?: string;
  shareText: string;
  body?: ReactNode;
  extraAction?: {
    label: string;
    onClick: () => void;
    destructive?: boolean;
  };
}

interface ResultPopupProps {
  result: FloatingResultData | null;
  onClose: () => void;
  onNotify: (message: string) => void;
}

/**
 * Centered Liquid Glass Result Modal shared across:
 * Wheel, Raffle, Picker, Teams, and Shuffle tools.
 */
export function ResultPopup({ result, onClose, onNotify }: ResultPopupProps) {
  return (
    <Modal
      open={Boolean(result)}
      onClose={onClose}
      closeOnEscape
      role="dialog"
      ariaLabelledBy="result-modal-title"
      size="md"
    >
      {result && (
        <div key={result.id} className="flex flex-col max-h-[82dvh] min-h-0">
          {/* Header: Title & Explicit Close Button */}
          <div className="relative z-10 flex items-center justify-between gap-3 px-5 pt-4 pb-3 border-b glass-divider shrink-0">
            <div className="min-w-0">
              <h3
                id="result-modal-title"
                className="text-base font-extrabold text-theme-primary truncate"
              >
                {result.title}
              </h3>
              {result.subtitle && (
                <p className="text-xs text-theme-secondary mt-0.5 truncate">
                  {result.subtitle}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="بستن نتیجه"
              className="min-w-[38px] min-h-[38px] -ml-1 rounded-full inline-flex items-center justify-center text-theme-secondary hover:text-theme-primary hover:bg-black/5 dark:hover:bg-white/10 transition-colors shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Scrollable Content (safely handles long lists/groups) */}
          <div className="relative z-10 flex-1 overflow-y-auto px-5 py-5">
            {result.headline && (
              <div className="text-center text-2xl sm:text-3xl font-black text-theme-primary break-words leading-snug">
                {result.headline}
              </div>
            )}
            {result.body && <div className={result.headline ? 'mt-4' : ''}>{result.body}</div>}
          </div>

          {/* Footer Actions: Prominent pistachio "فهمیدم" button paired with smaller "کپی" button */}
          <div className="relative z-10 px-5 pt-3 pb-4 border-t glass-divider shrink-0 space-y-2.5">
            {result.extraAction && (
              <button
                type="button"
                onClick={result.extraAction.onClick}
                className={`w-full min-h-[44px] px-4 rounded-2xl text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 ${
                  result.extraAction.destructive
                    ? 'btn-soft-danger'
                    : 'btn-ghost text-theme-accent'
                }`}
              >
                {result.extraAction.destructive && (
                  <Trash2 className="w-4 h-4 shrink-0" />
                )}
                <span>{result.extraAction.label}</span>
              </button>
            )}
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="btn-pistachio flex-1 min-w-0 min-h-[50px] px-5 rounded-2xl text-sm sm:text-base font-extrabold"
              >
                فهمیدم
              </button>
              <ResultActions
                text={result.shareText}
                onNotify={onNotify}
                compact
              />
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}

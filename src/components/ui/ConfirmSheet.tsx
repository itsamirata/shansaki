import { Modal } from './Modal';

interface ConfirmSheetProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * Unified centered confirmation / warning Modal built on shared Modal.tsx.
 */
export function ConfirmSheet({
  open,
  title,
  description,
  confirmLabel = 'تأیید',
  cancelLabel = 'انصراف',
  destructive = false,
  onConfirm,
  onCancel,
}: ConfirmSheetProps) {
  return (
    <Modal
      open={open}
      onClose={onCancel}
      closeOnEscape
      role="alertdialog"
      ariaLabelledBy="confirm-modal-title"
      size="sm"
    >
      <div className="relative z-10 p-5 sm:p-6">
        <h3
          id="confirm-modal-title"
          className="text-base sm:text-lg font-extrabold text-theme-primary"
        >
          {title}
        </h3>
        <p className="text-sm text-theme-secondary leading-7 mt-2">{description}</p>
        <div className="grid grid-cols-2 gap-3 mt-6">
          <button
            type="button"
            onClick={onCancel}
            className="btn-ghost min-h-[48px] rounded-2xl text-sm font-semibold"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`min-h-[48px] rounded-2xl text-sm font-semibold transition-transform active:scale-[0.97] ${
              destructive
                ? 'bg-rose-500 hover:bg-rose-600 text-white shadow-lg shadow-rose-500/25'
                : 'btn-primary'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </Modal>
  );
}

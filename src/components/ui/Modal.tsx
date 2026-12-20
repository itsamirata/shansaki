import { useEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

let activeModalCount = 0;
let savedScrollY = 0;
let savedBodyStyles: {
  overflow: string;
  position: string;
  top: string;
  left: string;
  right: string;
  width: string;
} | null = null;

function lockBackgroundScroll() {
  if (activeModalCount === 0) {
    savedScrollY = window.scrollY;
    const { style } = document.body;
    savedBodyStyles = {
      overflow: style.overflow,
      position: style.position,
      top: style.top,
      left: style.left,
      right: style.right,
      width: style.width,
    };
    style.overflow = 'hidden';
    style.position = 'fixed';
    style.top = `-${savedScrollY}px`;
    style.left = '0';
    style.right = '0';
    style.width = '100%';
  }
  activeModalCount += 1;
}

function unlockBackgroundScroll() {
  activeModalCount = Math.max(0, activeModalCount - 1);
  if (activeModalCount === 0 && savedBodyStyles) {
    const { style } = document.body;
    style.overflow = savedBodyStyles.overflow;
    style.position = savedBodyStyles.position;
    style.top = savedBodyStyles.top;
    style.left = savedBodyStyles.left;
    style.right = savedBodyStyles.right;
    style.width = savedBodyStyles.width;
    savedBodyStyles = null;
    window.scrollTo({ top: savedScrollY, behavior: 'auto' });
  }
}

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

interface ModalProps {
  open: boolean;
  onClose?: () => void;
  closeOnEscape?: boolean;
  role?: 'dialog' | 'alertdialog';
  ariaLabel?: string;
  ariaLabelledBy?: string;
  size?: 'sm' | 'md';
  children: ReactNode;
}

/**
 * Unified centered Liquid Glass Modal used for all results, confirmations, and warnings.
 * - Mounted via portal at z-[100] (strictly above fixed header & footer).
 * - Full-screen dimmed + blurred backdrop blocks background interaction.
 * - Does NOT close on backdrop click; only explicit UI controls close it.
 * - Locks & restores background scroll position cleanly.
 * - Traps keyboard focus inside the dialog and restores focus on close.
 */
export function Modal({
  open,
  onClose,
  closeOnEscape = false,
  role = 'dialog',
  ariaLabel,
  ariaLabelledBy,
  size = 'sm',
  children,
}: ModalProps) {
  const panelRef = useRef<HTMLDivElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;

    previousFocusRef.current = document.activeElement as HTMLElement | null;
    lockBackgroundScroll();

    const raf = window.requestAnimationFrame(() => {
      const panel = panelRef.current;
      if (!panel) return;
      const focusables = panel.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR);
      if (focusables.length > 0) {
        focusables[0].focus({ preventScroll: true });
      } else {
        panel.focus({ preventScroll: true });
      }
    });

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && closeOnEscape && onClose) {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === 'Tab' && panelRef.current) {
        const focusables = Array.from(
          panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
        );
        if (focusables.length === 0) {
          e.preventDefault();
          return;
        }
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey) {
          if (document.activeElement === first || !panelRef.current.contains(document.activeElement)) {
            e.preventDefault();
            last.focus();
          }
        } else if (document.activeElement === last || !panelRef.current.contains(document.activeElement)) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      window.cancelAnimationFrame(raf);
      document.removeEventListener('keydown', handleKeyDown);
      unlockBackgroundScroll();
      if (previousFocusRef.current && typeof previousFocusRef.current.focus === 'function') {
        previousFocusRef.current.focus({ preventScroll: true });
      }
    };
  }, [open, closeOnEscape, onClose]);

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 overlay-backdrop animate-backdrop-in"
      onClick={(e) => {
        // Deliberately block clicks from reaching background and do NOT dismiss on backdrop click
        e.stopPropagation();
      }}
      onTouchMove={(e) => {
        // Prevent accidental background touch scroll outside modal panel
        if (e.target === e.currentTarget) {
          e.preventDefault();
        }
      }}
    >
      <div
        ref={panelRef}
        role={role}
        aria-modal="true"
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className={`liquid-modal w-full ${
          size === 'md' ? 'max-w-lg' : 'max-w-sm'
        } max-h-[82dvh] flex flex-col animate-modal-in focus:outline-none`}
      >
        {children}
      </div>
    </div>,
    document.body
  );
}

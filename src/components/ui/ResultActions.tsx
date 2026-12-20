import { Check, Copy } from 'lucide-react';
import { useState } from 'react';
import { copyText } from '../../utils/feedback';

interface ResultActionsProps {
  title?: string;
  text: string;
  onNotify: (message: string) => void;
  className?: string;
  compact?: boolean;
}

export function ResultActions({
  text,
  onNotify,
  className = '',
  compact = false,
}: ResultActionsProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const ok = await copyText(text);
    if (ok) {
      setCopied(true);
      onNotify('نتیجه کپی شد');
      window.setTimeout(() => setCopied(false), 1800);
    } else {
      onNotify('امکان کپی در این مرورگر نبود');
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      className={`btn-ghost rounded-2xl inline-flex items-center justify-center gap-1.5 font-semibold whitespace-nowrap shrink-0 ${
        compact
          ? 'min-h-[46px] px-4 text-xs sm:text-sm'
          : 'min-h-[42px] px-4 text-xs sm:text-sm'
      } ${className}`}
    >
      {copied ? (
        <>
          <Check className="w-4 h-4 text-cyan-600 dark:text-cyan-300 shrink-0" />
          <span>کپی شد</span>
        </>
      ) : (
        <>
          <Copy className="w-4 h-4 text-cyan-600 dark:text-cyan-300 shrink-0" />
          <span>کپی</span>
        </>
      )}
    </button>
  );
}

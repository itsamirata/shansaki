import { ChevronDown } from 'lucide-react';
import { useState, type ReactNode } from 'react';

interface CollapsibleOptionsProps {
  title?: string;
  defaultOpen?: boolean;
  children: ReactNode;
}

export function CollapsibleOptions({
  title = 'تنظیمات بیشتر',
  defaultOpen = false,
  children,
}: CollapsibleOptionsProps) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="border-t glass-divider pt-3 mt-3">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="w-full min-h-[44px] flex items-center justify-between text-sm font-medium text-theme-secondary hover:text-theme-primary transition-colors px-1 rounded-xl"
      >
        <span>{title}</span>
        <ChevronDown
          className={`w-4 h-4 text-theme-muted transition-transform duration-200 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>
      <div
        className="collapsible-grid"
        data-open={open}
        aria-hidden={!open}
      >
        <div className="collapsible-inner">
          <div className="pt-2 space-y-2">{children}</div>
        </div>
      </div>
    </div>
  );
}

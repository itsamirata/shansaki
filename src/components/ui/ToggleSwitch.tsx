interface ToggleSwitchProps {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

export function ToggleSwitch({ label, description, checked, onChange }: ToggleSwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="w-full min-h-[48px] flex items-center justify-between gap-4 py-2 text-right rounded-xl transition-colors hover:bg-black/[0.03] dark:hover:bg-white/[0.04] px-1"
    >
      <div className="min-w-0">
        <div className="text-sm font-semibold text-theme-primary">{label}</div>
        {description && <div className="text-xs text-theme-secondary mt-0.5 leading-5">{description}</div>}
      </div>
      <span
        aria-hidden="true"
        className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors duration-200 ${
          checked
            ? 'bg-gradient-to-l from-cyan-400 to-blue-500 border-cyan-300/60'
            : 'bg-slate-300/80 dark:bg-slate-800/80 border-slate-400/30 dark:border-white/15'
        }`}
      >
        <span
          className={`inline-block h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-200 ${
            checked ? '-translate-x-6' : '-translate-x-1'
          }`}
        />
      </span>
    </button>
  );
}

import { RotateCcw, RotateCw } from 'lucide-react';
import { useMemo, useState } from 'react';
import { PERSIAN_ALPHABET, RARE_PERSIAN_LETTERS } from '../../data/tools';
import { playTick, playWin } from '../../utils/feedback';
import { pickRandom, toPersianDigits } from '../../utils/random';
import { CollapsibleOptions } from '../ui/CollapsibleOptions';
import { ResultActions } from '../ui/ResultActions';
import { ToggleSwitch } from '../ui/ToggleSwitch';
import type { ToolProps } from './WheelTool';

const ALL_LETTERS = PERSIAN_ALPHABET.filter((ch) => ch !== 'آ');

export function LetterTool({
  state,
  updateState,
  settings,
  onAddHistory,
  onNotify,
}: ToolProps) {
  const excludedSet = useMemo(() => {
    const s = new Set(state.letterExcludedChars ?? []);
    if (state.letterExcludeRare) {
      RARE_PERSIAN_LETTERS.forEach((ch) => s.add(ch));
    }
    return s;
  }, [state.letterExcludedChars, state.letterExcludeRare]);

  const pool = useMemo(
    () => ALL_LETTERS.filter((ch) => !excludedSet.has(ch)),
    [excludedSet]
  );

  const [letter, setLetter] = useState<string>('ش');
  const [rolling, setRolling] = useState(false);
  const [hasPicked, setHasPicked] = useState(false);
  const [used, setUsed] = useState<string[]>([]);

  const handleToggleLetter = (ch: string) => {
    const currentCustom = new Set(state.letterExcludedChars ?? []);
    const isCurrentlyExcluded = excludedSet.has(ch);

    if (isCurrentlyExcluded) {
      // Restore letter: remove from custom excluded set; if it was only excluded by rare toggle, note it cleanly
      currentCustom.delete(ch);
      if (state.letterExcludeRare && RARE_PERSIAN_LETTERS.has(ch)) {
        // Turn off the bulk rare filter while preserving the other rare letters as custom excluded
        RARE_PERSIAN_LETTERS.forEach((rare) => {
          if (rare !== ch) currentCustom.add(rare);
        });
        updateState('letterExcludeRare', false);
      }
      updateState('letterExcludedChars', Array.from(currentCustom));
    } else {
      currentCustom.add(ch);
      updateState('letterExcludedChars', Array.from(currentCustom));
      setUsed((prev) => prev.filter((item) => item !== ch));
    }
  };

  const handleRestoreAll = () => {
    updateState('letterExcludedChars', []);
    updateState('letterExcludeRare', false);
    setUsed([]);
    onNotify('تمام حروف فارسی بازگردانده شدند');
  };

  const handlePick = () => {
    if (rolling) return;
    if (pool.length === 0) {
      onNotify('تمام حروف حذف شده‌اند! حداقل یک حرف را فعال کنید.');
      return;
    }

    setRolling(true);
    setHasPicked(true);

    const available = pool.filter((ch) => !used.includes(ch));
    const source = available.length > 0 ? available : pool;
    const chosen = pickRandom(source);

    let step = 0;
    const maxSteps = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 2 : 10;

    const cycle = () => {
      step += 1;
      if (step < maxSteps) {
        setLetter(pickRandom(pool));
        playTick(settings, 520 + step * 28);
        window.setTimeout(cycle, 55 + step * 10);
      } else {
        setLetter(chosen);
        setRolling(false);
        setUsed((prev) => (available.length > 0 ? [...prev, chosen] : [chosen]));
        playWin(settings);
        onAddHistory(
          'letter',
          chosen,
          excludedSet.size > 0
            ? `از بین ${toPersianDigits(pool.length)} حرف فعال`
            : 'تمام حروف فارسی'
        );
      }
    };

    cycle();
  };

  const excludedCount = ALL_LETTERS.length - pool.length;

  return (
    <div className="max-w-lg mx-auto glass-panel rounded-3xl p-6 sm:p-8 flex flex-col items-center">
      <div className="relative w-44 h-44 sm:w-52 sm:h-52 rounded-[2rem] bg-gradient-to-br from-teal-400/20 via-cyan-500/20 to-blue-600/25 border border-cyan-500/30 dark:border-white/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_20px_50px_-14px_rgba(34,211,238,0.38)] flex items-center justify-center my-3">
        {pool.length === 0 ? (
          <span className="text-sm font-bold text-rose-600 dark:text-rose-300 px-4 text-center leading-6">
            حرف فعالی وجود ندارد
          </span>
        ) : (
          <span
            className={`text-8xl font-black text-theme-primary select-none ${
              rolling ? 'scale-95 opacity-80' : 'animate-result-pop'
            }`}
          >
            {letter}
          </span>
        )}
      </div>

      <div className="text-xs text-theme-secondary mt-2 tabular-nums">
        {toPersianDigits(pool.length)} حرف فعال
        {excludedCount > 0 && (
          <>
            <span aria-hidden="true" className="mx-1.5">·</span>
            <span className="text-rose-600 dark:text-rose-300">
              {toPersianDigits(excludedCount)} حذف‌شده
            </span>
          </>
        )}
      </div>

      {pool.length === 0 && (
        <div
          role="alert"
          className="w-full mt-4 rounded-2xl bg-rose-500/12 border border-rose-500/30 px-4 py-3 text-xs text-rose-700 dark:text-rose-200 text-center leading-6"
        >
          همه حروف حذف شده‌اند. برای انتخاب تصادفی حداقل یک حرف را دوباره فعال کنید.
          <button
            type="button"
            onClick={handleRestoreAll}
            className="block mx-auto mt-2 font-bold underline underline-offset-4 hover:opacity-80"
          >
            بازگرداندن همه حروف
          </button>
        </div>
      )}

      <button
        type="button"
        onClick={handlePick}
        disabled={rolling || pool.length === 0}
        className="btn-primary w-full max-w-xs min-h-[54px] rounded-2xl text-base font-bold mt-5 inline-flex items-center justify-center gap-2"
      >
        <RotateCw className={`w-5 h-5 ${rolling ? 'animate-spin' : ''}`} />
        <span>{rolling ? 'در حال انتخاب...' : 'حرف بعدی'}</span>
      </button>

      {hasPicked && !rolling && pool.length > 0 && (
        <ResultActions
          title="حرف تصادفی فارسی"
          text={`حرف انتخاب‌شده: ${letter}`}
          onNotify={onNotify}
          className="mt-4"
        />
      )}

      {used.length > 0 && (
        <div className="w-full mt-5 pt-4 border-t glass-divider">
          <div className="flex items-center justify-between text-xs text-theme-secondary mb-2">
            <span>حروف انتخاب‌شده در این دور</span>
            <button
              type="button"
              onClick={() => setUsed([])}
              className="text-theme-accent hover:opacity-80 min-h-[32px] font-semibold"
            >
              شروع دور جدید
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {used.map((ch) => (
              <span
                key={ch}
                className="w-9 h-9 rounded-xl glass-subtle text-theme-primary font-bold text-sm inline-flex items-center justify-center"
              >
                {ch}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Interactive Letter Inclusion/Exclusion Manager */}
      <div className="w-full">
        <CollapsibleOptions title={`مدیریت و حذف حروف${excludedCount > 0 ? ` (${toPersianDigits(excludedCount)} حذف‌شده)` : ''}`} defaultOpen={excludedCount > 0}>
          <div className="flex items-center justify-between text-xs text-theme-secondary mb-2 px-1">
            <span>برای حذف یا بازگردانی روی هر حرف بزنید</span>
            {excludedCount > 0 && (
              <button
                type="button"
                onClick={handleRestoreAll}
                className="inline-flex items-center gap-1 text-theme-accent font-semibold min-h-[32px]"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>بازگرداندن همه</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-6 sm:grid-cols-8 gap-1.5">
            {ALL_LETTERS.map((ch) => {
              const isExcluded = excludedSet.has(ch);
              return (
                <button
                  key={ch}
                  type="button"
                  onClick={() => handleToggleLetter(ch)}
                  aria-pressed={!isExcluded}
                  aria-label={isExcluded ? `بازگرداندن حرف ${ch}` : `حذف حرف ${ch}`}
                  className={`min-h-[42px] rounded-xl text-base font-bold transition-all border ${
                    isExcluded
                      ? 'bg-rose-500/12 border-rose-500/30 text-rose-500 dark:text-rose-300 line-through opacity-75 hover:opacity-100'
                      : 'glass-subtle text-theme-primary hover:border-cyan-400/50'
                  }`}
                >
                  {ch}
                </button>
              );
            })}
          </div>

          <div className="pt-2">
            <ToggleSwitch
              label="حذف سریع حروف دشوار"
              description="ث، ذ، ژ، ص، ض، ط، ظ، غ (مناسب اسم فامیل)"
              checked={state.letterExcludeRare}
              onChange={(val) => {
                updateState('letterExcludeRare', val);
                if (val) {
                  setUsed((prev) => prev.filter((item) => !RARE_PERSIAN_LETTERS.has(item)));
                }
              }}
            />
          </div>
        </CollapsibleOptions>
      </div>
    </div>
  );
}

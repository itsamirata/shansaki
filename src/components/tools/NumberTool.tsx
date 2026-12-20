import { Hash, Minus, Plus } from 'lucide-react';
import { useState } from 'react';
import { playTick, playWin } from '../../utils/feedback';
import { randomInt, shuffleArray, toEnglishDigits, toPersianDigits } from '../../utils/random';
import { CollapsibleOptions } from '../ui/CollapsibleOptions';
import { ResultActions } from '../ui/ResultActions';
import { ToggleSwitch } from '../ui/ToggleSwitch';
import type { ToolProps } from './WheelTool';

export function NumberTool({
  state,
  updateState,
  settings,
  onAddHistory,
  onNotify,
}: ToolProps) {
  const [minText, setMinText] = useState(String(state.numberMin));
  const [maxText, setMaxText] = useState(String(state.numberMax));
  const [results, setResults] = useState<number[]>([]);
  const [rolling, setRolling] = useState(false);

  const parseNum = (val: string, fallback: number): number => {
    const cleaned = toEnglishDigits(val).replace(/[^\d-]/g, '');
    const parsed = Number.parseInt(cleaned, 10);
    return Number.isFinite(parsed) ? parsed : fallback;
  };

  const handleGenerate = () => {
    if (rolling) return;
    const rawMin = parseNum(minText, 1);
    const rawMax = parseNum(maxText, 100);
    const lo = Math.min(rawMin, rawMax);
    const hi = Math.max(rawMin, rawMax);
    const rangeSize = hi - lo + 1;

    updateState('numberMin', lo);
    updateState('numberMax', hi);
    setMinText(String(lo));
    setMaxText(String(hi));

    if (state.numberUnique && state.numberCount > rangeSize) {
      onNotify(`در این بازه حداکثر ${toPersianDigits(rangeSize)} عدد یکتا وجود دارد`);
      return;
    }

    const computeFinal = (): number[] => {
      if (!state.numberUnique) {
        return Array.from({ length: state.numberCount }, () => randomInt(lo, hi));
      }
      if (rangeSize <= 2000) {
        const arr = Array.from({ length: rangeSize }, (_, idx) => lo + idx);
        return shuffleArray(arr).slice(0, state.numberCount);
      }
      const picked = new Set<number>();
      while (picked.size < state.numberCount) {
        picked.add(randomInt(lo, hi));
      }
      return Array.from(picked);
    };

    const finalNumbers = computeFinal();
    setRolling(true);

    let step = 0;
    const maxSteps = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 2 : 9;

    const tick = () => {
      step += 1;
      if (step < maxSteps) {
        setResults(Array.from({ length: state.numberCount }, () => randomInt(lo, hi)));
        playTick(settings, 480 + step * 35);
        window.setTimeout(tick, 50 + step * 10);
      } else {
        setResults(finalNumbers);
        setRolling(false);
        playWin(settings);
        const listText = finalNumbers.map(toPersianDigits).join('، ');
        onAddHistory(
          'number',
          finalNumbers.length === 1 ? toPersianDigits(finalNumbers[0]) : listText,
          `بازه ${toPersianDigits(lo)} تا ${toPersianDigits(hi)}`
        );
      }
    };

    tick();
  };

  const shareText =
    results.length === 1
      ? `عدد تصادفی: ${toPersianDigits(results[0])}`
      : `اعداد تصادفی: ${results.map(toPersianDigits).join('، ')}`;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-7 items-start">
      <div className="lg:col-span-7 glass-panel rounded-3xl p-6 sm:p-8 flex flex-col items-center justify-center min-h-[270px]">
        {results.length === 0 ? (
          <div className="text-center text-theme-secondary py-8">
            <Hash className="w-10 h-10 mx-auto mb-3 text-theme-muted" />
            <p className="text-sm">بازه را مشخص کنید و دکمه تولید عدد را بزنید</p>
          </div>
        ) : results.length === 1 ? (
          <div className="text-center py-4 animate-result-pop">
            <div className="text-xs text-theme-accent font-medium mb-2">عدد انتخاب‌شده</div>
            <div className="text-6xl sm:text-7xl font-black text-theme-primary tabular-nums tracking-tight">
              {toPersianDigits(results[0])}
            </div>
          </div>
        ) : (
          <div className="w-full py-2 animate-result-pop">
            <div className="text-xs text-theme-accent font-medium text-center mb-4">
              {toPersianDigits(results.length)} عدد تصادفی
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3">
              {results.map((num, idx) => (
                <div
                  key={`${idx}-${rolling ? 'r' : num}`}
                  className="min-w-[68px] px-4 py-3 rounded-2xl bg-gradient-to-br from-cyan-500/18 via-blue-500/15 to-violet-500/18 border border-cyan-500/25 text-2xl font-extrabold text-theme-primary text-center tabular-nums"
                >
                  {toPersianDigits(num)}
                </div>
              ))}
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={handleGenerate}
          disabled={rolling}
          className="btn-primary w-full max-w-xs min-h-[54px] rounded-2xl text-base font-bold mt-6 inline-flex items-center justify-center gap-2"
        >
          <Hash className="w-5 h-5" />
          <span>{rolling ? 'در حال انتخاب...' : 'تولید عدد تصادفی'}</span>
        </button>

        {results.length > 0 && !rolling && (
          <ResultActions
            title="نتیجه عدد تصادفی"
            text={shareText}
            onNotify={onNotify}
            className="mt-4"
          />
        )}
      </div>

      <div className="lg:col-span-5 glass-panel rounded-3xl p-5 space-y-5">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="num-min" className="block text-xs font-medium text-theme-secondary mb-2">
              از عدد
            </label>
            <input
              id="num-min"
              type="text"
              inputMode="numeric"
              value={minText}
              onChange={(e) => setMinText(e.target.value)}
              dir="ltr"
              className="glass-input w-full min-h-[50px] rounded-2xl px-4 text-center text-lg font-bold tabular-nums"
            />
          </div>
          <div>
            <label htmlFor="num-max" className="block text-xs font-medium text-theme-secondary mb-2">
              تا عدد
            </label>
            <input
              id="num-max"
              type="text"
              inputMode="numeric"
              value={maxText}
              onChange={(e) => setMaxText(e.target.value)}
              dir="ltr"
              className="glass-input w-full min-h-[50px] rounded-2xl px-4 text-center text-lg font-bold tabular-nums"
            />
          </div>
        </div>

        <div className="flex items-center justify-between gap-3">
          <span className="text-sm font-medium text-theme-primary">تعداد خروجی</span>
          <div className="glass-subtle flex items-center gap-2 rounded-2xl p-1.5">
            <button
              type="button"
              onClick={() => updateState('numberCount', Math.max(1, state.numberCount - 1))}
              disabled={state.numberCount <= 1}
              aria-label="کاهش تعداد خروجی"
              className="btn-ghost min-h-[42px] min-w-[42px] rounded-xl inline-flex items-center justify-center"
            >
              <Minus className="w-4 h-4" />
            </button>
            <span className="min-w-[36px] text-center text-lg font-bold text-theme-primary tabular-nums">
              {toPersianDigits(state.numberCount)}
            </span>
            <button
              type="button"
              onClick={() => updateState('numberCount', Math.min(20, state.numberCount + 1))}
              disabled={state.numberCount >= 20}
              aria-label="افزایش تعداد خروجی"
              className="btn-ghost min-h-[42px] min-w-[42px] rounded-xl inline-flex items-center justify-center"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>

        <CollapsibleOptions>
          <ToggleSwitch
            label="حذف اعداد تکراری"
            description="هر عدد فقط یک بار در نتیجه ظاهر می‌شود"
            checked={state.numberUnique}
            onChange={(val) => updateState('numberUnique', val)}
          />
        </CollapsibleOptions>
      </div>
    </div>
  );
}

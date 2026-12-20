import { Dices, Minus, Plus } from 'lucide-react';
import { useState } from 'react';
import { DICE_SIDES_OPTIONS } from '../../data/tools';
import { playTick, playWin } from '../../utils/feedback';
import { randomInt, toPersianDigits } from '../../utils/random';
import { ResultActions } from '../ui/ResultActions';
import type { ToolProps } from './WheelTool';

const PIP_POSITIONS: Record<number, Array<[number, number]>> = {
  1: [[50, 50]],
  2: [
    [28, 28],
    [72, 72],
  ],
  3: [
    [28, 28],
    [50, 50],
    [72, 72],
  ],
  4: [
    [28, 28],
    [72, 28],
    [28, 72],
    [72, 72],
  ],
  5: [
    [28, 28],
    [72, 28],
    [50, 50],
    [28, 72],
    [72, 72],
  ],
  6: [
    [28, 25],
    [72, 25],
    [28, 50],
    [72, 50],
    [28, 75],
    [72, 75],
  ],
};

function DieFace({ value, sides, rolling }: { value: number; sides: number; rolling: boolean }) {
  if (sides === 6 && PIP_POSITIONS[value]) {
    return (
      <div
        className={`relative w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-gradient-to-br from-cyan-400/25 via-blue-500/20 to-violet-500/25 border border-cyan-500/35 dark:border-white/25 shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_12px_28px_-10px_rgba(34,211,238,0.35)] flex items-center justify-center ${
          rolling ? 'animate-dice-tumble' : 'animate-result-pop'
        }`}
      >
        <svg viewBox="0 0 100 100" className="w-full h-full">
          {PIP_POSITIONS[value].map(([cx, cy], idx) => (
            <circle key={idx} cx={cx} cy={cy} r="9" className="fill-slate-900 dark:fill-slate-50" />
          ))}
        </svg>
      </div>
    );
  }

  return (
    <div
      className={`relative w-20 h-20 sm:w-24 sm:h-24 flex items-center justify-center ${
        rolling ? 'animate-dice-tumble' : 'animate-result-pop'
      }`}
    >
      <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-[0_10px_20px_rgba(59,130,246,0.3)]">
        <defs>
          <linearGradient id={`poly-${sides}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="rgba(34,211,238,0.38)" />
            <stop offset="50%" stopColor="rgba(59,130,246,0.38)" />
            <stop offset="100%" stopColor="rgba(139,92,246,0.48)" />
          </linearGradient>
        </defs>
        {sides === 4 ? (
          <polygon
            points="50,8 92,86 8,86"
            fill={`url(#poly-${sides})`}
            stroke="rgba(148,163,184,0.65)"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
        ) : sides === 8 ? (
          <polygon
            points="50,6 92,50 50,94 8,50"
            fill={`url(#poly-${sides})`}
            stroke="rgba(148,163,184,0.65)"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
        ) : (
          <polygon
            points="50,6 88,28 88,72 50,94 12,72 12,28"
            fill={`url(#poly-${sides})`}
            stroke="rgba(148,163,184,0.65)"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
        )}
      </svg>
      <span
        className={`absolute font-extrabold text-2xl sm:text-3xl text-theme-primary tabular-nums ${
          sides === 4 ? 'mt-5' : ''
        }`}
      >
        {toPersianDigits(value)}
      </span>
    </div>
  );
}

export function DiceTool({
  state,
  updateState,
  settings,
  onAddHistory,
  onNotify,
}: ToolProps) {
  const { diceSides: sides, diceCount: count } = state;
  const [values, setValues] = useState<number[]>(() =>
    Array.from({ length: count }, () => Math.min(6, sides))
  );
  const [rolling, setRolling] = useState(false);
  const [hasRolled, setHasRolled] = useState(false);

  const visibleValues =
    values.length === count ? values : Array.from({ length: count }, (_, i) => values[i] ?? 1);
  const total = visibleValues.reduce((sum, v) => sum + v, 0);

  const handleRoll = () => {
    if (rolling) return;
    setRolling(true);
    setHasRolled(true);

    let step = 0;
    const maxSteps = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 2 : 9;

    const tick = () => {
      step += 1;
      const rolled = Array.from({ length: count }, () => randomInt(1, sides));
      setValues(rolled);
      if (step < maxSteps) {
        playTick(settings, 440 + step * 35);
        window.setTimeout(tick, 55 + step * 12);
      } else {
        setRolling(false);
        const sum = rolled.reduce((a, b) => a + b, 0);
        playWin(settings);
        const listStr = rolled.map(toPersianDigits).join('، ');
        onAddHistory(
          'dice',
          `مجموع: ${toPersianDigits(sum)}`,
          `${toPersianDigits(count)} تاس ${toPersianDigits(sides)} وجهی (${listStr})`
        );
      }
    };

    tick();
  };

  const setCount = (next: number) => {
    const clamped = Math.max(1, Math.min(8, next));
    updateState('diceCount', clamped);
    setValues((prev) => {
      const copy = prev.slice(0, clamped);
      while (copy.length < clamped) copy.push(randomInt(1, sides));
      return copy;
    });
  };

  const setSides = (nextSides: number) => {
    updateState('diceSides', nextSides);
    setValues(Array.from({ length: count }, () => randomInt(1, nextSides)));
  };

  const shareText =
    count === 1
      ? `نتیجه تاس ${toPersianDigits(sides)} وجهی: ${toPersianDigits(visibleValues[0])}`
      : `نتیجه ${toPersianDigits(count)} تاس ${toPersianDigits(sides)} وجهی:\n${visibleValues
          .map(toPersianDigits)
          .join(' + ')} = ${toPersianDigits(total)}`;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-7 items-start">
      <div className="lg:col-span-7 glass-panel rounded-3xl p-6 sm:p-8 flex flex-col items-center">
        <div className="min-h-[180px] w-full flex flex-wrap items-center justify-center gap-4 sm:gap-5 py-4">
          {visibleValues.map((v, i) => (
            <DieFace key={`${i}-${rolling ? 'r' : v}`} value={v} sides={sides} rolling={rolling} />
          ))}
        </div>

        <div className="w-full max-w-xs border-t glass-divider pt-4 mt-2 flex items-center justify-between text-sm">
          <span className="text-theme-secondary">مجموع نتایج</span>
          <span className="text-3xl font-extrabold text-theme-accent tabular-nums">
            {toPersianDigits(total)}
          </span>
        </div>

        <button
          type="button"
          onClick={handleRoll}
          disabled={rolling}
          className="btn-primary w-full max-w-xs min-h-[54px] rounded-2xl text-base font-bold mt-5 inline-flex items-center justify-center gap-2.5"
        >
          <Dices className="w-5 h-5" />
          <span>{rolling ? 'در حال پرتاب...' : 'پرتاب تاس'}</span>
        </button>

        {hasRolled && !rolling && (
          <ResultActions title="نتیجه تاس" text={shareText} onNotify={onNotify} className="mt-4" />
        )}
      </div>

      <div className="lg:col-span-5 glass-panel rounded-3xl p-5 space-y-6">
        <div>
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-bold text-theme-primary">تعداد تاس</span>
            <span className="text-xs text-theme-secondary tabular-nums">حداکثر ۸ عدد</span>
          </div>
          <div className="glass-subtle flex items-center justify-between rounded-2xl p-2">
            <button
              type="button"
              onClick={() => setCount(count - 1)}
              disabled={count <= 1}
              aria-label="کاهش تعداد تاس"
              className="btn-ghost min-h-[46px] min-w-[46px] rounded-xl inline-flex items-center justify-center"
            >
              <Minus className="w-5 h-5" />
            </button>
            <span className="text-2xl font-extrabold text-theme-primary tabular-nums">
              {toPersianDigits(count)}
            </span>
            <button
              type="button"
              onClick={() => setCount(count + 1)}
              disabled={count >= 8}
              aria-label="افزایش تعداد تاس"
              className="btn-ghost min-h-[46px] min-w-[46px] rounded-xl inline-flex items-center justify-center"
            >
              <Plus className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div>
          <div className="text-sm font-bold text-theme-primary mb-3">نوع تاس (تعداد وجه)</div>
          <div className="grid grid-cols-3 gap-2.5">
            {DICE_SIDES_OPTIONS.map((opt) => {
              const active = sides === opt;
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setSides(opt)}
                  className={`min-h-[48px] rounded-2xl text-sm font-bold tabular-nums transition-all ${
                    active ? 'btn-primary' : 'btn-ghost'
                  }`}
                >
                  {toPersianDigits(opt)} وجهی
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

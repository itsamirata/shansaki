import { RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { playTick, playWin } from '../../utils/feedback';
import { randomInt, toPersianDigits } from '../../utils/random';
import { ResultActions } from '../ui/ResultActions';
import type { ToolProps } from './WheelTool';

type CoinSide = 'شیر' | 'خط';

export function CoinTool({ settings, onAddHistory, onNotify }: ToolProps) {
  const [rotationY, setRotationY] = useState(0);
  const [flipping, setFlipping] = useState(false);
  const [result, setResult] = useState<CoinSide | null>(null);
  const [counts, setCounts] = useState({ shir: 0, khat: 0 });

  const handleFlip = () => {
    if (flipping) return;
    setFlipping(true);

    const outcome: CoinSide = randomInt(0, 1) === 0 ? 'شیر' : 'خط';
    const targetMod = outcome === 'شیر' ? 0 : 180;
    const baseTurns = 1800;
    const currentMod = ((rotationY % 360) + 360) % 360;
    const diff = ((targetMod - currentMod) + 360) % 360;
    const nextAngle = rotationY + baseTurns + diff;

    playTick(settings, 760);
    setRotationY(nextAngle);

    const delay = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 160 : 1180;
    window.setTimeout(() => {
      setFlipping(false);
      setResult(outcome);
      setCounts((prev) => ({
        shir: prev.shir + (outcome === 'شیر' ? 1 : 0),
        khat: prev.khat + (outcome === 'خط' ? 1 : 0),
      }));
      playWin(settings);
      onAddHistory('coin', outcome);
    }, delay);
  };

  return (
    <div className="max-w-xl mx-auto glass-panel rounded-3xl p-6 sm:p-9 flex flex-col items-center">
      <div className="coin-scene py-6">
        <button
          type="button"
          onClick={handleFlip}
          disabled={flipping}
          aria-label="پرتاب سکه"
          className="coin-body relative w-48 h-48 sm:w-56 sm:h-56 rounded-full cursor-pointer touch-manipulation"
          style={{ transform: `rotateY(${rotationY}deg)` }}
        >
          <div className="coin-face absolute inset-0 rounded-full bg-gradient-to-br from-cyan-400 via-blue-500 to-indigo-600 p-2 shadow-[0_20px_50px_-12px_rgba(34,211,238,0.5)]">
            <div className="w-full h-full rounded-full border-2 border-white/45 bg-gradient-to-b from-white/20 to-transparent flex flex-col items-center justify-center">
              <span className="text-5xl sm:text-6xl font-black text-white drop-shadow-md">
                شیر
              </span>
              <span className="text-xs text-cyan-50/90 mt-1.5 font-medium">روی سکه</span>
            </div>
          </div>

          <div className="coin-face coin-face-back absolute inset-0 rounded-full bg-gradient-to-br from-violet-400 via-purple-500 to-indigo-700 p-2 shadow-[0_20px_50px_-12px_rgba(139,92,246,0.5)]">
            <div className="w-full h-full rounded-full border-2 border-white/45 bg-gradient-to-b from-white/20 to-transparent flex flex-col items-center justify-center">
              <span className="text-5xl sm:text-6xl font-black text-white drop-shadow-md">
                خط
              </span>
              <span className="text-xs text-violet-50/90 mt-1.5 font-medium">پشت سکه</span>
            </div>
          </div>
        </button>
      </div>

      <div className="min-h-[44px] flex items-center justify-center mt-2">
        {flipping ? (
          <span className="text-sm text-theme-secondary">در حال پرتاب سکه...</span>
        ) : result ? (
          <span className="text-2xl font-extrabold text-theme-primary animate-result-pop">
            نتیجه: {result}
          </span>
        ) : (
          <span className="text-sm text-theme-secondary">روی سکه یا دکمه پایین بزنید</span>
        )}
      </div>

      <button
        type="button"
        onClick={handleFlip}
        disabled={flipping}
        className="btn-primary w-full max-w-xs min-h-[54px] rounded-2xl text-base font-bold mt-5"
      >
        {flipping ? 'صبر کنید...' : 'پرتاب سکه'}
      </button>

      {result && !flipping && (
        <ResultActions
          title="نتیجه شیر یا خط"
          text={`نتیجه: ${result}`}
          onNotify={onNotify}
          className="mt-4"
        />
      )}

      {(counts.shir > 0 || counts.khat > 0) && (
        <div className="w-full max-w-xs border-t glass-divider mt-6 pt-4 flex items-center justify-between text-xs text-theme-secondary">
          <div className="flex items-center gap-2 tabular-nums">
            <span>شیر: {toPersianDigits(counts.shir)}</span>
            <span aria-hidden="true">·</span>
            <span>خط: {toPersianDigits(counts.khat)}</span>
          </div>
          <button
            type="button"
            onClick={() => setCounts({ shir: 0, khat: 0 })}
            className="inline-flex items-center gap-1 hover:text-theme-primary transition-colors min-h-[32px]"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>صفر</span>
          </button>
        </div>
      )}
    </div>
  );
}

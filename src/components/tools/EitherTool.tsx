import { Scale } from 'lucide-react';
import { useState } from 'react';
import { playTick, playWin } from '../../utils/feedback';
import { randomInt } from '../../utils/random';
import { ResultActions } from '../ui/ResultActions';
import type { ToolProps } from './WheelTool';

export function EitherTool({
  state,
  updateState,
  settings,
  onAddHistory,
  onNotify,
  onCelebrate,
}: ToolProps) {
  const [deciding, setDeciding] = useState(false);
  const [highlight, setHighlight] = useState<0 | 1 | null>(null);
  const [winner, setWinner] = useState<0 | 1 | null>(null);

  const first = state.eitherFirst.trim() || 'گزینه اول';
  const second = state.eitherSecond.trim() || 'گزینه دوم';

  const handleDecide = () => {
    if (deciding) return;
    setDeciding(true);
    setWinner(null);

    const chosen: 0 | 1 = randomInt(0, 1) === 0 ? 0 : 1;
    let step = 0;
    const maxSteps = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 3 : 11;

    const ping = () => {
      step += 1;
      if (step < maxSteps) {
        setHighlight((prev) => (prev === 0 ? 1 : 0));
        playTick(settings, step % 2 === 0 ? 520 : 660);
        window.setTimeout(ping, 75 + step * 16);
      } else {
        setHighlight(chosen);
        setWinner(chosen);
        setDeciding(false);
        playWin(settings);
        onCelebrate();
        const pickedLabel = chosen === 0 ? first : second;
        onAddHistory('either', pickedLabel, `بین «${first}» و «${second}»`);
      }
    };

    ping();
  };

  const winnerText = winner === 0 ? first : winner === 1 ? second : '';

  return (
    <div className="max-w-xl mx-auto glass-panel rounded-3xl p-5 sm:p-7 space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div
          className={`rounded-2xl p-4 border transition-all duration-150 ${
            highlight === 0
              ? 'bg-gradient-to-br from-cyan-500/20 to-blue-500/15 border-cyan-500/60 shadow-[0_0_26px_-6px_rgba(34,211,238,0.45)]'
              : 'glass-subtle'
          }`}
        >
          <label htmlFor="either-1" className="block text-xs text-theme-secondary mb-2">
            گزینه اول
          </label>
          <input
            id="either-1"
            type="text"
            value={state.eitherFirst}
            onChange={(e) => {
              updateState('eitherFirst', e.target.value);
              setWinner(null);
            }}
            maxLength={40}
            className="glass-input w-full min-h-[48px] rounded-xl px-3.5 text-base font-bold text-center"
          />
          {winner === 0 && (
            <div className="text-center text-xs font-bold text-theme-accent mt-2.5 animate-result-pop">
              این انتخاب شد!
            </div>
          )}
        </div>

        <div
          className={`rounded-2xl p-4 border transition-all duration-150 ${
            highlight === 1
              ? 'bg-gradient-to-br from-violet-500/20 to-purple-500/15 border-violet-500/60 shadow-[0_0_26px_-6px_rgba(139,92,246,0.45)]'
              : 'glass-subtle'
          }`}
        >
          <label htmlFor="either-2" className="block text-xs text-theme-secondary mb-2">
            گزینه دوم
          </label>
          <input
            id="either-2"
            type="text"
            value={state.eitherSecond}
            onChange={(e) => {
              updateState('eitherSecond', e.target.value);
              setWinner(null);
            }}
            maxLength={40}
            className="glass-input w-full min-h-[48px] rounded-xl px-3.5 text-base font-bold text-center"
          />
          {winner === 1 && (
            <div className="text-center text-xs font-bold text-violet-600 dark:text-violet-300 mt-2.5 animate-result-pop">
              این انتخاب شد!
            </div>
          )}
        </div>
      </div>

      <button
        type="button"
        onClick={handleDecide}
        disabled={deciding}
        className="btn-primary w-full min-h-[54px] rounded-2xl text-base font-bold inline-flex items-center justify-center gap-2"
      >
        <Scale className="w-5 h-5" />
        <span>{deciding ? 'در حال تصمیم‌گیری...' : 'انتخاب کن!'}</span>
      </button>

      {winner !== null && !deciding && (
        <div className="glass-subtle rounded-2xl p-4 text-center animate-result-pop">
          <div className="text-xs text-theme-secondary">نتیجه نهایی</div>
          <div className="text-2xl font-black text-theme-primary mt-1">{winnerText}</div>
          <ResultActions
            title="انتخاب بین دو گزینه"
            text={`بین «${first}» و «${second}»\nانتخاب: ${winnerText}`}
            onNotify={onNotify}
            className="mt-4"
          />
        </div>
      )}
    </div>
  );
}

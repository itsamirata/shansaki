import { Sparkles } from 'lucide-react';
import { useState } from 'react';
import { LUCKY_COLORS, LUCKY_MESSAGES } from '../../data/tools';
import { playWin } from '../../utils/feedback';
import { hashString, randomInt, toPersianDigits } from '../../utils/random';
import { CollapsibleOptions } from '../ui/CollapsibleOptions';
import { ResultActions } from '../ui/ResultActions';
import { ToggleSwitch } from '../ui/ToggleSwitch';
import type { ToolProps } from './WheelTool';

interface LuckyResult {
  number: number;
  color: { name: string; hex: string };
  message: string;
}

export function LuckyTool({
  state,
  updateState,
  settings,
  onAddHistory,
  onNotify,
}: ToolProps) {
  const [result, setResult] = useState<LuckyResult | null>(null);

  const handleGenerate = () => {
    let num: number;
    let colorIdx: number;
    let msgIdx: number;

    if (state.luckyDailyMode) {
      const today = new Date().toISOString().slice(0, 10);
      const seed = `${today}:${state.luckyName.trim() || 'shanski'}`;
      const h = hashString(seed);
      num = (h % 99) + 1;
      colorIdx = (h >>> 3) % LUCKY_COLORS.length;
      msgIdx = (h >>> 5) % LUCKY_MESSAGES.length;
    } else {
      num = randomInt(1, 99);
      colorIdx = randomInt(0, LUCKY_COLORS.length - 1);
      msgIdx = randomInt(0, LUCKY_MESSAGES.length - 1);
    }

    const next: LuckyResult = {
      number: num,
      color: LUCKY_COLORS[colorIdx],
      message: LUCKY_MESSAGES[msgIdx],
    };

    setResult(next);
    playWin(settings);
    onAddHistory(
      'lucky',
      `عدد شانس: ${toPersianDigits(num)}`,
      `رنگ: ${next.color.name}`
    );
  };

  const shareText = result
    ? `عدد شانس من: ${toPersianDigits(result.number)}\nرنگ شانس: ${result.color.name}\n${result.message}`
    : '';

  return (
    <div className="max-w-lg mx-auto glass-panel rounded-3xl p-6 sm:p-8 flex flex-col items-center text-center">
      {result ? (
        <div className="w-full animate-result-pop py-2">
          <div
            className="w-40 h-40 sm:w-44 sm:h-44 mx-auto rounded-full flex flex-col items-center justify-center border border-white/30 shadow-xl"
            style={{
              background:
                settings.theme === 'dark'
                  ? `radial-gradient(circle at 30% 25%, ${result.color.hex}66, rgba(15,23,42,0.88))`
                  : `radial-gradient(circle at 30% 25%, ${result.color.hex}55, rgba(255,255,255,0.92))`,
            }}
          >
            <span className="text-xs text-theme-secondary font-medium">عدد شانس</span>
            <span className="text-6xl font-black text-theme-primary tabular-nums mt-0.5">
              {toPersianDigits(result.number)}
            </span>
          </div>

          <div className="mt-5 flex items-center justify-center gap-2 text-sm text-theme-primary">
            <span
              aria-hidden="true"
              className="w-3.5 h-3.5 rounded-full border border-black/15 dark:border-white/30"
              style={{ backgroundColor: result.color.hex }}
            />
            <span>رنگ شانس: {result.color.name}</span>
          </div>

          <p className="text-sm text-theme-secondary leading-7 mt-3 max-w-sm mx-auto">
            {result.message}
          </p>

          <ResultActions
            title="عدد شانس"
            text={shareText}
            onNotify={onNotify}
            className="mt-5"
          />
        </div>
      ) : (
        <div className="py-8 text-theme-secondary">
          <div className="w-24 h-24 rounded-full bg-gradient-to-br from-violet-500/20 to-cyan-500/20 border border-cyan-500/25 flex items-center justify-center mx-auto mb-4">
            <Sparkles className="w-10 h-10 text-theme-accent" />
          </div>
          <p className="text-sm leading-7 max-w-xs mx-auto">
            ببین عدد و رنگ شانس امروزت چیه!
          </p>
        </div>
      )}

      <div className="w-full mt-4">
        <input
          type="text"
          value={state.luckyName}
          onChange={(e) => updateState('luckyName', e.target.value)}
          placeholder="نام شما (اختیاری)"
          maxLength={32}
          className="glass-input w-full min-h-[48px] rounded-2xl px-4 text-sm text-center mb-3"
        />
        <button
          type="button"
          onClick={handleGenerate}
          className="btn-primary w-full min-h-[54px] rounded-2xl text-base font-bold inline-flex items-center justify-center gap-2"
        >
          <Sparkles className="w-5 h-5" />
          <span>{result ? 'مشاهده دوباره' : 'دریافت عدد شانس'}</span>
        </button>

        <CollapsibleOptions>
          <ToggleSwitch
            label="حالت ثابت روزانه"
            description="عدد شانس در طول امروز ثابت می‌ماند"
            checked={state.luckyDailyMode}
            onChange={(val) => updateState('luckyDailyMode', val)}
          />
        </CollapsibleOptions>
      </div>
    </div>
  );
}

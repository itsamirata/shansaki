import { Shuffle } from 'lucide-react';
import { useMemo } from 'react';
import { playWin } from '../../utils/feedback';
import { parseListInput, shuffleArray, toPersianDigits } from '../../utils/random';
import type { ToolProps } from './WheelTool';

export function ShuffleTool({
  state,
  updateState,
  settings,
  onAddHistory,
  onNotify,
  onShowResult,
}: ToolProps) {
  const list = useMemo(() => parseListInput(state.shuffleText), [state.shuffleText]);

  const handleShuffle = () => {
    if (list.length < 2) {
      onNotify('حداقل دو مورد وارد کنید');
      return;
    }
    const result = shuffleArray(list);
    playWin(settings);
    onAddHistory(
      'shuffle',
      `ترتیب ${toPersianDigits(result.length)} نفر`,
      result.slice(0, 4).join(' ← ') + (result.length > 4 ? ' ...' : '')
    );

    const shareText = result
      .map((item, i) => `${toPersianDigits(i + 1)}. ${item}`)
      .join('\n');

    onShowResult({
      id: `shuffle-${Date.now()}`,
      title: 'ترتیب تصادفی افراد',
      subtitle: `${toPersianDigits(result.length)} مورد مرتب شد`,
      shareText,
      body: (
        <div className="space-y-2">
          {result.map((item, idx) => (
            <div
              key={`${item}-${idx}`}
              className="glass-subtle flex items-center gap-3 rounded-2xl px-4 py-2.5 min-h-[44px]"
            >
              <span className="w-7 h-7 rounded-lg bg-gradient-to-br from-cyan-500/25 to-violet-500/25 text-theme-accent text-xs font-bold inline-flex items-center justify-center shrink-0 tabular-nums">
                {toPersianDigits(idx + 1)}
              </span>
              <span className="text-sm font-semibold text-theme-primary truncate">
                {item}
              </span>
            </div>
          ))}
        </div>
      ),
    });
  };

  return (
    <div className="max-w-xl mx-auto glass-panel rounded-3xl p-5 sm:p-6">
      <div className="flex items-center justify-between mb-2.5">
        <label htmlFor="shuffle-input" className="text-sm font-bold text-theme-primary">
          فهرست افراد یا موارد
        </label>
        <span className="text-xs text-theme-secondary tabular-nums">
          {toPersianDigits(list.length)} مورد
        </span>
      </div>
      <textarea
        id="shuffle-input"
        value={state.shuffleText}
        onChange={(e) => updateState('shuffleText', e.target.value)}
        rows={8}
        placeholder="هر اسم را در یک خط وارد کنید..."
        className="glass-input w-full rounded-2xl p-4 text-sm leading-7 resize-none"
      />

      <button
        type="button"
        onClick={handleShuffle}
        disabled={list.length < 2}
        className="btn-primary w-full min-h-[54px] rounded-2xl text-base font-bold mt-5 inline-flex items-center justify-center gap-2"
      >
        <Shuffle className="w-5 h-5" />
        <span>مرتب‌سازی تصادفی</span>
      </button>
    </div>
  );
}

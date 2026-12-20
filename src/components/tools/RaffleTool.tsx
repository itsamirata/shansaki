import { Minus, Plus, Ticket } from 'lucide-react';
import { useMemo, useState } from 'react';
import { playTick, playWin } from '../../utils/feedback';
import { parseListInput, shuffleArray, toPersianDigits } from '../../utils/random';
import { CollapsibleOptions } from '../ui/CollapsibleOptions';
import { ToggleSwitch } from '../ui/ToggleSwitch';
import type { ToolProps } from './WheelTool';

const ORDINALS = [
  'اول',
  'دوم',
  'سوم',
  'چهارم',
  'پنجم',
  'ششم',
  'هفتم',
  'هشتم',
  'نهم',
  'دهم',
];

export function RaffleTool({
  state,
  updateState,
  settings,
  onAddHistory,
  onNotify,
  onCelebrate,
  onShowResult,
}: ToolProps) {
  const [drawing, setDrawing] = useState(false);
  const [previewName, setPreviewName] = useState<string | null>(null);

  const entries = useMemo(() => parseListInput(state.raffleText), [state.raffleText]);
  const uniqueEntries = useMemo(() => Array.from(new Set(entries)), [entries]);
  const winnerCount = Math.max(
    1,
    Math.min(state.raffleWinnerCount, Math.max(1, uniqueEntries.length))
  );

  const handleDraw = () => {
    if (drawing) return;
    if (uniqueEntries.length === 0) {
      onNotify('فهرست اسامی خالی است');
      return;
    }

    onShowResult(null);
    setDrawing(true);

    const pool = uniqueEntries;
    const picked = shuffleArray(pool).slice(0, winnerCount);

    let step = 0;
    const maxSteps = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 2 : 12;

    const cycle = () => {
      step += 1;
      setPreviewName(pool[Math.floor(Math.random() * pool.length)]);
      if (step < maxSteps) {
        playTick(settings, 500 + step * 30);
        window.setTimeout(cycle, 65 + step * 10);
      } else {
        setPreviewName(null);
        setDrawing(false);
        playWin(settings);
        onCelebrate();

        const summary =
          picked.length === 1
            ? picked[0]
            : `${picked[0]} و ${toPersianDigits(picked.length - 1)} نفر دیگر`;
        const detail = picked
          .map((name, i) => `برنده ${ORDINALS[i] ?? toPersianDigits(i + 1)}: ${name}`)
          .join(' · ');
        onAddHistory('raffle', summary, detail);

        if (state.raffleRemoveWinners) {
          const pickedSet = new Set(picked);
          const remaining = entries.filter((item) => !pickedSet.has(item));
          updateState('raffleText', remaining.join('\n'));
        }

        const shareText = picked
          .map((name, i) => `${toPersianDigits(i + 1)}. ${name}`)
          .join('\n');

        onShowResult({
          id: `raffle-${Date.now()}`,
          title: picked.length === 1 ? 'برنده قرعه‌کشی' : 'برندگان قرعه‌کشی',
          subtitle: 'بدون تکرار انتخاب شدند',
          headline: picked.length === 1 ? picked[0] : undefined,
          shareText,
          body:
            picked.length > 1 ? (
              <div className="space-y-2">
                {picked.map((name, idx) => (
                  <div
                    key={`${name}-${idx}`}
                    className="glass-subtle flex items-center justify-between gap-3 rounded-2xl px-4 py-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-cyan-500/20 to-violet-500/20 text-theme-accent font-bold text-sm inline-flex items-center justify-center shrink-0 tabular-nums">
                        {toPersianDigits(idx + 1)}
                      </span>
                      <span className="text-sm sm:text-base font-bold text-theme-primary truncate">
                        {name}
                      </span>
                    </div>
                    <span className="text-xs text-theme-secondary shrink-0">
                      نفر {ORDINALS[idx] ?? toPersianDigits(idx + 1)}
                    </span>
                  </div>
                ))}
              </div>
            ) : undefined,
        });
      }
    };

    cycle();
  };

  return (
    <div className="max-w-xl mx-auto glass-panel rounded-3xl p-5 sm:p-6">
      <div className="flex items-center justify-between mb-2.5">
        <label htmlFor="raffle-names" className="text-sm font-bold text-theme-primary">
          فهرست اسامی
        </label>
        <span className="text-xs text-theme-secondary tabular-nums">
          {toPersianDigits(uniqueEntries.length)} نام یکتا
        </span>
      </div>
      <textarea
        id="raffle-names"
        value={state.raffleText}
        onChange={(e) => updateState('raffleText', e.target.value)}
        rows={8}
        placeholder="هر اسم را در یک خط یا با ویرگول جدا کنید..."
        className="glass-input w-full rounded-2xl p-4 text-sm leading-7 resize-none"
      />

      <div className="mt-4 flex items-center justify-between gap-3">
        <span className="text-sm font-medium text-theme-primary">تعداد برنده</span>
        <div className="glass-subtle flex items-center gap-2 rounded-2xl p-1.5">
          <button
            type="button"
            onClick={() => updateState('raffleWinnerCount', Math.max(1, winnerCount - 1))}
            disabled={winnerCount <= 1}
            aria-label="کاهش تعداد برنده"
            className="btn-ghost min-h-[42px] min-w-[42px] rounded-xl inline-flex items-center justify-center"
          >
            <Minus className="w-4 h-4" />
          </button>
          <span className="min-w-[36px] text-center text-lg font-bold text-theme-primary tabular-nums">
            {toPersianDigits(winnerCount)}
          </span>
          <button
            type="button"
            onClick={() =>
              updateState(
                'raffleWinnerCount',
                Math.min(Math.max(1, uniqueEntries.length), winnerCount + 1)
              )
            }
            disabled={winnerCount >= uniqueEntries.length}
            aria-label="افزایش تعداد برنده"
            className="btn-ghost min-h-[42px] min-w-[42px] rounded-xl inline-flex items-center justify-center"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
      </div>

      {drawing && previewName && (
        <div className="mt-5 rounded-2xl glass-subtle p-4 text-center">
          <div className="text-xs text-theme-accent mb-1">در حال انتخاب...</div>
          <div className="text-2xl font-black text-theme-primary truncate">{previewName}</div>
        </div>
      )}

      <button
        type="button"
        onClick={handleDraw}
        disabled={drawing || uniqueEntries.length === 0}
        className="btn-primary w-full min-h-[54px] rounded-2xl text-base font-bold mt-5 inline-flex items-center justify-center gap-2.5"
      >
        <Ticket className="w-5 h-5" />
        <span>{drawing ? 'در حال قرعه‌کشی...' : 'شروع قرعه‌کشی'}</span>
      </button>

      <CollapsibleOptions>
        <ToggleSwitch
          label="حذف برنده‌ها از فهرست"
          description="بعد از اعلام نتیجه، برنده‌ها برای قرعه‌کشی بعدی کنار گذاشته می‌شوند"
          checked={state.raffleRemoveWinners}
          onChange={(v) => updateState('raffleRemoveWinners', v)}
        />
      </CollapsibleOptions>
    </div>
  );
}

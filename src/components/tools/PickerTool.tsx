import { ListChecks, Plus, X } from 'lucide-react';
import { useState } from 'react';
import { playTick, playWin } from '../../utils/feedback';
import { randomInt, toPersianDigits } from '../../utils/random';
import { CollapsibleOptions } from '../ui/CollapsibleOptions';
import { ToggleSwitch } from '../ui/ToggleSwitch';
import type { ToolProps } from './WheelTool';

export function PickerTool({
  state,
  updateState,
  settings,
  onAddHistory,
  onNotify,
  onCelebrate,
  onShowResult,
}: ToolProps) {
  const items = state.pickerItems;
  const [input, setInput] = useState('');
  const [picking, setPicking] = useState(false);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const handleAdd = () => {
    const trimmed = input.trim();
    if (!trimmed) return;
    if (items.length >= 40) {
      onNotify('حداکثر ۴۰ گزینه می‌توانید اضافه کنید');
      return;
    }
    updateState('pickerItems', [...items, trimmed]);
    setInput('');
    onShowResult(null);
  };

  const handleRemove = (index: number) => {
    updateState(
      'pickerItems',
      items.filter((_, idx) => idx !== index)
    );
    setActiveIndex(null);
    onShowResult(null);
  };

  const handlePick = () => {
    if (picking) return;
    if (items.length < 2) {
      onNotify('حداقل دو گزینه برای انتخاب لازم است');
      return;
    }

    onShowResult(null);
    setPicking(true);

    const targetIndex = randomInt(0, items.length - 1);
    const totalSteps = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 3 : 14;
    let step = 0;

    const run = () => {
      step += 1;
      if (step < totalSteps) {
        const idx =
          step === 1
            ? randomInt(0, items.length - 1)
            : ((activeIndex ?? 0) + 1 + randomInt(0, 1)) % items.length;
        setActiveIndex(idx);
        playTick(settings, 480 + step * 25);
        window.setTimeout(run, 55 + step * 14);
      } else {
        setActiveIndex(targetIndex);
        const picked = items[targetIndex];
        const totalBefore = items.length;
        setPicking(false);
        playWin(settings);
        onCelebrate();
        onAddHistory('picker', picked, `از بین ${toPersianDigits(totalBefore)} گزینه`);

        if (state.pickerRemovePicked && totalBefore > 1) {
          updateState(
            'pickerItems',
            items.filter((_, i) => i !== targetIndex)
          );
          setActiveIndex(null);
        }

        onShowResult({
          id: `picker-${Date.now()}`,
          title: 'انتخاب تصادفی',
          subtitle: `از بین ${toPersianDigits(totalBefore)} گزینه`,
          headline: picked,
          shareText: `انتخاب: ${picked}`,
        });
      }
    };

    run();
  };

  return (
    <div className="max-w-2xl mx-auto glass-panel rounded-3xl p-5 sm:p-6">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-sm font-bold text-theme-primary">گزینه‌های شما</h2>
        <span className="text-xs text-theme-secondary tabular-nums">
          {toPersianDigits(items.length)} گزینه
        </span>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleAdd();
        }}
        className="flex gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="یه گزینه بنویسید..."
          maxLength={50}
          className="glass-input flex-1 min-h-[48px] rounded-2xl px-4 text-sm"
        />
        <button
          type="submit"
          aria-label="افزودن گزینه"
          className="btn-primary min-h-[48px] min-w-[48px] rounded-2xl inline-flex items-center justify-center shrink-0"
        >
          <Plus className="w-5 h-5" />
        </button>
      </form>

      <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {items.map((item, idx) => {
          const isActive = activeIndex === idx;
          return (
            <div
              key={`${item}-${idx}`}
              className={`flex items-center justify-between gap-2 rounded-2xl px-4 min-h-[50px] border transition-all duration-150 ${
                isActive
                  ? 'bg-gradient-to-l from-cyan-500/25 via-blue-500/20 to-violet-500/25 border-cyan-400/70 shadow-[0_0_24px_-6px_rgba(34,211,238,0.45)] scale-[1.02]'
                  : 'glass-subtle'
              }`}
            >
              <span className="text-sm font-medium text-theme-primary truncate">{item}</span>
              <button
                type="button"
                onClick={() => handleRemove(idx)}
                aria-label={`حذف ${item}`}
                className="min-w-[34px] min-h-[34px] rounded-lg inline-flex items-center justify-center text-theme-secondary hover:text-rose-500 hover:bg-rose-500/10 shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          );
        })}
      </div>

      <button
        type="button"
        onClick={handlePick}
        disabled={picking || items.length < 2}
        className="btn-primary w-full min-h-[54px] rounded-2xl text-base font-bold mt-5 inline-flex items-center justify-center gap-2"
      >
        <ListChecks className="w-5 h-5" />
        <span>{picking ? 'در حال انتخاب...' : 'یکی را انتخاب کن!'}</span>
      </button>

      <CollapsibleOptions>
        <ToggleSwitch
          label="حذف گزینه انتخاب‌شده"
          description="بعد از انتخاب، این مورد از فهرست خارج می‌شود"
          checked={state.pickerRemovePicked}
          onChange={(val) => updateState('pickerRemovePicked', val)}
        />
      </CollapsibleOptions>
    </div>
  );
}

import { Copy, Palette } from 'lucide-react';
import { useState } from 'react';
import { copyText, playWin } from '../../utils/feedback';
import { generateRandomColor } from '../../utils/random';
import { ResultActions } from '../ui/ResultActions';
import type { ToolProps } from './WheelTool';

type ColorItem = ReturnType<typeof generateRandomColor>;

export function ColorTool({ settings, onAddHistory, onNotify }: ToolProps) {
  const [mode, setMode] = useState<'single' | 'palette'>('single');
  const [colors, setColors] = useState<ColorItem[]>(() => [
    { hex: '#22D3EE', rgb: '34, 211, 238', name: 'فیروزه‌ای', isLight: true },
  ]);

  const handleGenerate = (targetMode = mode) => {
    const count = targetMode === 'palette' ? 4 : 1;
    const next = Array.from({ length: count }, () => generateRandomColor());
    setColors(next);
    playWin(settings);
    if (count === 1) {
      onAddHistory('color', next[0].name, next[0].hex);
    } else {
      onAddHistory('color', 'پالت ۴ رنگ', next.map((c) => c.hex).join(' · '));
    }
  };

  const handleCopyHex = async (hex: string) => {
    const ok = await copyText(hex);
    onNotify(ok ? `کد ${hex} کپی شد` : 'امکان کپی نبود');
  };

  const shareText = colors.map((c) => `${c.name} — ${c.hex}`).join('\n');

  return (
    <div className="max-w-xl mx-auto glass-panel rounded-3xl p-5 sm:p-7 space-y-5">
      <div className="glass-subtle grid grid-cols-2 gap-1.5 p-1 rounded-2xl">
        <button
          type="button"
          onClick={() => {
            setMode('single');
            handleGenerate('single');
          }}
          className={`min-h-[44px] rounded-xl text-sm font-semibold transition-all ${
            mode === 'single'
              ? 'island-tab-active'
              : 'text-theme-secondary hover:text-theme-primary'
          }`}
        >
          تک‌رنگ
        </button>
        <button
          type="button"
          onClick={() => {
            setMode('palette');
            handleGenerate('palette');
          }}
          className={`min-h-[44px] rounded-xl text-sm font-semibold transition-all ${
            mode === 'palette'
              ? 'island-tab-active'
              : 'text-theme-secondary hover:text-theme-primary'
          }`}
        >
          پالت ۴ رنگ
        </button>
      </div>

      {mode === 'single' && colors[0] ? (
        <div className="animate-result-pop">
          <button
            type="button"
            onClick={() => handleCopyHex(colors[0].hex)}
            className="w-full h-56 sm:h-64 rounded-3xl border border-black/10 dark:border-white/15 shadow-lg transition-transform active:scale-[0.98] flex flex-col items-center justify-center p-4"
            style={{ backgroundColor: colors[0].hex }}
          >
            <span
              className={`text-2xl font-black ${
                colors[0].isLight ? 'text-slate-950' : 'text-white'
              }`}
            >
              {colors[0].name}
            </span>
            <span
              dir="ltr"
              className={`mt-2 text-lg font-bold tracking-wider inline-flex items-center gap-2 ${
                colors[0].isLight ? 'text-slate-900/80' : 'text-white/90'
              }`}
            >
              <Copy className="w-4 h-4" />
              {colors[0].hex}
            </span>
          </button>

          <div className="flex items-center justify-center gap-3 text-xs text-theme-secondary mt-3" dir="ltr">
            <span>RGB: {colors[0].rgb}</span>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 animate-result-pop">
          {colors.map((c, idx) => (
            <button
              key={`${c.hex}-${idx}`}
              type="button"
              onClick={() => handleCopyHex(c.hex)}
              className="h-32 sm:h-36 rounded-2xl border border-black/10 dark:border-white/15 flex flex-col items-center justify-center p-3 transition-transform active:scale-[0.97]"
              style={{ backgroundColor: c.hex }}
            >
              <span
                className={`text-sm font-bold ${
                  c.isLight ? 'text-slate-950' : 'text-white'
                }`}
              >
                {c.name}
              </span>
              <span
                dir="ltr"
                className={`text-xs font-semibold mt-1 tracking-wide ${
                  c.isLight ? 'text-slate-900/80' : 'text-white/85'
                }`}
              >
                {c.hex}
              </span>
            </button>
          ))}
        </div>
      )}

      <button
        type="button"
        onClick={() => handleGenerate(mode)}
        className="btn-primary w-full min-h-[54px] rounded-2xl text-base font-bold inline-flex items-center justify-center gap-2"
      >
        <Palette className="w-5 h-5" />
        <span>{mode === 'single' ? 'رنگ جدید' : 'پالت جدید'}</span>
      </button>

      <div className="flex justify-center">
        <ResultActions
          title={mode === 'single' ? 'رنگ تصادفی' : 'پالت رنگ تصادفی'}
          text={shareText}
          onNotify={onNotify}
        />
      </div>
    </div>
  );
}

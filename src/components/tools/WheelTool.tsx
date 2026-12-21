import { Plus, RotateCw, Trash2, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { getPalette } from '../../data/palettes';
import { WHEEL_PRESETS } from '../../data/tools';
import type { AppSettings, SavedToolState, ToolId } from '../../types/app';
import { playTick, playWin } from '../../utils/feedback';
import { randomInt, toPersianDigits } from '../../utils/random';
import { CollapsibleOptions } from '../ui/CollapsibleOptions';
import type { FloatingResultData } from '../ui/ResultPopup';
import { ToggleSwitch } from '../ui/ToggleSwitch';

export interface ToolProps {
  state: SavedToolState;
  updateState: <K extends keyof SavedToolState>(key: K, value: SavedToolState[K]) => void;
  settings: AppSettings;
  onAddHistory: (toolId: ToolId, summary: string, detail?: string) => void;
  onNotify: (message: string) => void;
  onCelebrate: () => void;
  onShowResult: (result: FloatingResultData | null) => void;
}

export function WheelTool({
  state,
  updateState,
  settings,
  onAddHistory,
  onNotify,
  onCelebrate,
  onShowResult,
}: ToolProps) {
  const options = state.wheelOptions;
  const [newOption, setNewOption] = useState('');
  const [spinning, setSpinning] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rotationRef = useRef(0);
  const rafRef = useRef<number | null>(null);
  const lastSliceRef = useRef(-1);

  const isDark = settings.theme === 'dark';
  const activePalette = getPalette(settings.palette);
  const modePalette = isDark ? activePalette.dark : activePalette.light;
  const wheelColors = activePalette.wheelColors;

  const drawWheel = useCallback(
    (angleRad: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const size = 340;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== size * dpr) {
        canvas.width = size * dpr;
        canvas.height = size * dpr;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, size, size);

      const cx = size / 2;
      const cy = size / 2;
      const radius = size / 2 - 12;

      const ringGrad = ctx.createLinearGradient(0, 0, size, size);
      ringGrad.addColorStop(0, modePalette.wheelRing[0]);
      ringGrad.addColorStop(0.5, modePalette.wheelRing[1]);
      ringGrad.addColorStop(1, modePalette.wheelRing[2]);
      ctx.beginPath();
      ctx.arc(cx, cy, radius + 6, 0, Math.PI * 2);
      ctx.fillStyle = isDark ? 'rgba(15, 23, 42, 0.85)' : 'rgba(255, 255, 255, 0.9)';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = ringGrad;
      ctx.stroke();

      if (options.length === 0) {
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.fillStyle = isDark ? 'rgba(30, 41, 59, 0.8)' : 'rgba(226, 232, 240, 0.85)';
        ctx.fill();
        ctx.fillStyle = isDark ? '#94a3b8' : '#475569';
        ctx.font = '600 16px Vazirmatn, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('حداقل دو گزینه اضافه کنید', cx, cy);
        return;
      }

      const slice = (Math.PI * 2) / options.length;

      options.forEach((label, i) => {
        const start = angleRad + i * slice;
        const end = start + slice;

        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, radius, start, end);
        ctx.closePath();
        ctx.fillStyle = wheelColors[i % wheelColors.length];
        ctx.fill();

        ctx.lineWidth = 2;
        ctx.strokeStyle = isDark ? 'rgba(7, 11, 20, 0.55)' : 'rgba(255, 255, 255, 0.65)';
        ctx.stroke();

        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(start + slice / 2);
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#ffffff';
        const fontSize = options.length > 10 ? 12 : options.length > 6 ? 14 : 16;
        ctx.font = `700 ${fontSize}px Vazirmatn, sans-serif`;
        ctx.shadowColor = 'rgba(0,0,0,0.42)';
        ctx.shadowBlur = 4;
        const trimmed = label.length > 15 ? `${label.slice(0, 14)}…` : label;
        ctx.fillText(trimmed, radius - 18, 0);
        ctx.restore();
      });

      const sheen = ctx.createRadialGradient(cx, cy - radius * 0.25, 10, cx, cy, radius);
      sheen.addColorStop(0, 'rgba(255,255,255,0.18)');
      sheen.addColorStop(0.6, 'rgba(255,255,255,0)');
      sheen.addColorStop(1, isDark ? 'rgba(7,11,20,0.28)' : 'rgba(15,23,42,0.14)');
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fillStyle = sheen;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(cx, cy, 28, 0, Math.PI * 2);
      ctx.fillStyle = isDark ? modePalette.canvas : '#ffffff';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = ringGrad;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(cx, cy, 10, 0, Math.PI * 2);
      ctx.fillStyle = modePalette.wheelCenterDot;
      ctx.fill();
    },
    [options, isDark, modePalette, wheelColors]
  );

  useEffect(() => {
    drawWheel(rotationRef.current);
  }, [drawWheel]);

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const getIndexAtPointer = (angleRad: number, count: number): number => {
    const slice = (Math.PI * 2) / count;
    const normalized = ((-Math.PI / 2 - angleRad) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
    return Math.floor(normalized / slice) % count;
  };

  const handleSpin = () => {
    if (spinning || options.length < 2) {
      if (options.length < 2) onNotify('حداقل دو گزینه برای چرخاندن لازم است');
      return;
    }

    onShowResult(null);
    setSpinning(true);

    const startAngle = rotationRef.current;
    const chosenIndex = randomInt(0, options.length - 1);
    const slice = (Math.PI * 2) / options.length;

    const jitter = (Math.random() - 0.5) * slice * 0.65;
    const targetMod = (-Math.PI / 2 - (chosenIndex + 0.5) * slice + jitter) % (Math.PI * 2);
    const currentMod = startAngle % (Math.PI * 2);
    const deltaMod = ((targetMod - currentMod) + Math.PI * 2) % (Math.PI * 2);
    const extraTurns = (5 + randomInt(0, 2)) * Math.PI * 2;
    const targetAngle = startAngle + extraTurns + deltaMod;

    const duration = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 400 : 3800;
    const startTime = performance.now();
    lastSliceRef.current = getIndexAtPointer(startAngle, options.length);

    const animate = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - t, 4.2);
      const currentAngle = startAngle + (targetAngle - startAngle) * eased;
      rotationRef.current = currentAngle;
      drawWheel(currentAngle);

      const currentSlice = getIndexAtPointer(currentAngle, options.length);
      if (currentSlice !== lastSliceRef.current) {
        lastSliceRef.current = currentSlice;
        playTick(settings, 520 + (1 - t) * 260);
      }

      if (t < 1) {
        rafRef.current = requestAnimationFrame(animate);
      } else {
        setSpinning(false);
        const picked = options[chosenIndex];
        const totalBefore = options.length;
        playWin(settings);
        onCelebrate();
        onAddHistory('wheel', picked, `از بین ${toPersianDigits(totalBefore)} گزینه`);

        const shouldAutoRemove = state.wheelRemoveWinner && totalBefore > 1;
        if (shouldAutoRemove) {
          const next = options.filter((_, idx) => idx !== chosenIndex);
          updateState('wheelOptions', next);
        }

        onShowResult({
          id: `wheel-${Date.now()}`,
          title: 'انتخاب گردونه شانس',
          subtitle: `از بین ${toPersianDigits(totalBefore)} گزینه`,
          headline: picked,
          shareText: `برنده گردونه شانس: ${picked}`,
          extraAction:
            !shouldAutoRemove && totalBefore > 2
              ? {
                  label: 'حذف این گزینه از گردونه',
                  destructive: true,
                  onClick: () => {
                    updateState(
                      'wheelOptions',
                      options.filter((_, idx) => idx !== chosenIndex)
                    );
                    onShowResult(null);
                    onNotify('برنده از گردونه حذف شد');
                  },
                }
              : undefined,
        });
      }
    };

    rafRef.current = requestAnimationFrame(animate);
  };

  const handleAddOption = () => {
    const trimmed = newOption.trim();
    if (!trimmed) return;
    if (options.length >= 20) {
      onNotify('حداکثر ۲۰ گزینه می‌توانید وارد کنید');
      return;
    }
    updateState('wheelOptions', [...options, trimmed]);
    setNewOption('');
    onShowResult(null);
  };

  const handleRemoveOption = (index: number) => {
    updateState(
      'wheelOptions',
      options.filter((_, idx) => idx !== index)
    );
    onShowResult(null);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-7 items-start">
      {/* Wheel Visual Stage */}
      <div className="lg:col-span-7 glass-panel rounded-3xl p-5 sm:p-7 flex flex-col items-center">
        <div className="relative w-full max-w-[330px] sm:max-w-[350px] aspect-square flex items-center justify-center">
          <div
            aria-hidden="true"
            className="wheel-pointer absolute -top-1 left-1/2 -translate-x-1/2 z-10 w-0 h-0 border-l-[13px] border-l-transparent border-r-[13px] border-r-transparent border-t-[24px] border-t-slate-900 dark:border-t-white"
          />
          <canvas
            ref={canvasRef}
            onClick={handleSpin}
            aria-label="گردونه شانس"
            className={`w-full h-full cursor-pointer touch-manipulation ${
              spinning ? '' : 'hover:scale-[1.01] transition-transform'
            }`}
          />
        </div>

        <button
          type="button"
          onClick={handleSpin}
          disabled={spinning || options.length < 2}
          className="btn-primary w-full max-w-xs min-h-[54px] rounded-2xl text-base font-bold mt-5 inline-flex items-center justify-center gap-2.5"
        >
          <RotateCw className={`w-5 h-5 ${spinning ? 'animate-spin' : ''}`} />
          <span>{spinning ? 'در حال چرخش...' : 'بچرخان!'}</span>
        </button>
      </div>

      {/* Options Manager */}
      <div className="lg:col-span-5 glass-panel rounded-3xl p-5">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-bold text-theme-primary">گزینه‌ها</h2>
          <span className="text-xs text-theme-secondary tabular-nums">
            {toPersianDigits(options.length)} مورد
          </span>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleAddOption();
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={newOption}
            onChange={(e) => setNewOption(e.target.value)}
            placeholder="گزینه جدید..."
            maxLength={36}
            className="glass-input flex-1 min-h-[46px] rounded-2xl px-4 text-sm"
          />
          <button
            type="submit"
            aria-label="افزودن گزینه"
            className="btn-primary min-h-[46px] min-w-[46px] rounded-2xl inline-flex items-center justify-center shrink-0"
          >
            <Plus className="w-5 h-5" />
          </button>
        </form>

        <div className="mt-4 max-h-64 overflow-y-auto space-y-1.5 pl-1">
          {options.map((opt, idx) => (
            <div
              key={`${opt}-${idx}`}
              className="glass-subtle flex items-center justify-between gap-3 rounded-xl px-3.5 py-2 min-h-[44px]"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  aria-hidden="true"
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: wheelColors[idx % wheelColors.length] }}
                />
                <span className="text-sm text-theme-primary truncate">{opt}</span>
              </div>
              <button
                type="button"
                onClick={() => handleRemoveOption(idx)}
                aria-label={`حذف ${opt}`}
                className="min-w-[36px] min-h-[36px] rounded-lg inline-flex items-center justify-center text-theme-secondary hover:text-rose-500 hover:bg-rose-500/10 transition-colors shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>

        <CollapsibleOptions title="نمونه‌های آماده و تنظیمات">
          <div className="grid grid-cols-2 gap-2 pb-2">
            {WHEEL_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => {
                  updateState('wheelOptions', [...preset.items]);
                  onShowResult(null);
                  onNotify(`فهرست «${preset.label}» بارگذاری شد`);
                }}
                className="btn-ghost min-h-[42px] px-3 rounded-xl text-xs font-medium truncate"
              >
                {preset.label}
              </button>
            ))}
          </div>
          <ToggleSwitch
            label="حذف خودکار برنده"
            description="بعد از هر چرخش، برنده از گردونه خارج می‌شود"
            checked={state.wheelRemoveWinner}
            onChange={(val) => updateState('wheelRemoveWinner', val)}
          />
          {options.length > 0 && (
            <button
              type="button"
              onClick={() => {
                updateState('wheelOptions', []);
                onShowResult(null);
              }}
              className="w-full min-h-[42px] rounded-xl text-xs text-rose-600 dark:text-rose-300 hover:bg-rose-500/10 inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>پاک‌کردن همه گزینه‌ها</span>
            </button>
          )}
        </CollapsibleOptions>
      </div>
    </div>
  );
}

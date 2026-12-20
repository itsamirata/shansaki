import { Clock, Copy, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { TOOL_MAP } from '../../data/tools';
import type { HistoryEntry, ToolId } from '../../types/app';
import { copyText } from '../../utils/feedback';
import { formatPersianTime, toPersianDigits } from '../../utils/random';
import { ConfirmSheet } from '../ui/ConfirmSheet';
import { ToolIcon } from '../ui/ToolIcon';

interface HistoryViewProps {
  history: HistoryEntry[];
  onDeleteEntry: (id: string) => void;
  onClearHistory: () => void;
  onNotify: (message: string) => void;
}

export function HistoryView({
  history,
  onDeleteEntry,
  onClearHistory,
  onNotify,
}: HistoryViewProps) {
  const [filterTool, setFilterTool] = useState<'all' | ToolId>('all');
  const [confirmAllOpen, setConfirmAllOpen] = useState(false);
  const [pendingDeleteEntry, setPendingDeleteEntry] = useState<HistoryEntry | null>(null);

  const presentToolIds = useMemo(() => {
    const ids = new Set<ToolId>();
    history.forEach((h) => ids.add(h.toolId));
    return Array.from(ids);
  }, [history]);

  const filtered = useMemo(() => {
    if (filterTool === 'all') return history;
    return history.filter((item) => item.toolId === filterTool);
  }, [history, filterTool]);

  if (history.length === 0) {
    return (
      <div className="max-w-md mx-auto glass-panel rounded-3xl p-8 text-center animate-result-pop mt-4">
        <div className="w-16 h-16 rounded-2xl bg-cyan-500/15 text-theme-accent inline-flex items-center justify-center mb-4">
          <Clock className="w-8 h-8" />
        </div>
        <h2 className="text-lg font-bold text-theme-primary">تاریخچه خالی است</h2>
        <p className="text-sm text-theme-secondary leading-7 mt-2">
          نتیجه تمام چرخش‌ها، پرتاب‌ها و قرعه‌کشی‌های شما به‌صورت خودکار اینجا روی دستگاهتان ذخیره می‌شود.
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-4 animate-result-pop">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-theme-primary">تاریخچه نتایج</h1>
          <p className="text-xs text-theme-secondary mt-1 tabular-nums">
            {toPersianDigits(history.length)} نتیجه ذخیره‌شده
          </p>
        </div>
        <button
          type="button"
          onClick={() => setConfirmAllOpen(true)}
          className="btn-ghost min-h-[42px] px-3.5 rounded-xl text-xs font-semibold text-rose-600 dark:text-rose-300 inline-flex items-center gap-1.5 whitespace-nowrap"
        >
          <Trash2 className="w-4 h-4" />
          <span>پاک‌کردن همه</span>
        </button>
      </div>

      {presentToolIds.length > 1 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setFilterTool('all')}
            className={`min-h-[40px] px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-all ${
              filterTool === 'all' ? 'btn-primary' : 'btn-ghost'
            }`}
          >
            همه
          </button>
          {presentToolIds.map((id) => {
            const meta = TOOL_MAP.get(id);
            if (!meta) return null;
            const active = filterTool === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setFilterTool(id)}
                className={`min-h-[40px] px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-all ${
                  active ? 'btn-primary' : 'btn-ghost'
                }`}
              >
                {meta.title}
              </button>
            );
          })}
        </div>
      )}

      <div className="space-y-2.5">
        {filtered.map((entry) => {
          const meta = TOOL_MAP.get(entry.toolId);
          return (
            <div
              key={entry.id}
              className="glass-panel rounded-2xl p-4 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`w-11 h-11 rounded-2xl bg-gradient-to-br ${
                    meta?.accent ?? 'from-cyan-500 to-blue-600'
                  } inline-flex items-center justify-center text-white shrink-0`}
                >
                  <ToolIcon id={entry.toolId} className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm sm:text-base font-bold text-theme-primary truncate">
                    {entry.summary}
                  </div>
                  <div className="text-xs text-theme-secondary mt-0.5 truncate">
                    <span>{entry.toolTitle}</span>
                    <span aria-hidden="true" className="mx-1.5">·</span>
                    <span>{formatPersianTime(entry.createdAt)}</span>
                  </div>
                  {entry.detail && (
                    <div className="text-xs text-theme-muted mt-1 line-clamp-2">
                      {entry.detail}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={async () => {
                    const text = entry.detail
                      ? `${entry.toolTitle}: ${entry.summary}\n${entry.detail}`
                      : `${entry.toolTitle}: ${entry.summary}`;
                    const ok = await copyText(text);
                    onNotify(ok ? 'کپی شد' : 'امکان کپی نبود');
                  }}
                  aria-label="کپی نتیجه"
                  className="min-w-[40px] min-h-[40px] rounded-xl inline-flex items-center justify-center text-theme-secondary hover:text-theme-accent hover:bg-black/5 dark:hover:bg-white/[0.06]"
                >
                  <Copy className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setPendingDeleteEntry(entry)}
                  aria-label="حذف از تاریخچه"
                  className="min-w-[40px] min-h-[40px] rounded-xl inline-flex items-center justify-center text-theme-secondary hover:text-rose-500 hover:bg-rose-500/10"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <ConfirmSheet
        open={confirmAllOpen}
        title="پاک‌کردن کل تاریخچه؟"
        description="تمام نتایج ذخیره‌شده روی این دستگاه حذف می‌شوند و قابل بازیابی نیستند."
        confirmLabel="پاک‌کردن"
        destructive
        onConfirm={() => {
          onClearHistory();
          setConfirmAllOpen(false);
          setFilterTool('all');
          onNotify('تاریخچه پاک شد');
        }}
        onCancel={() => setConfirmAllOpen(false)}
      />

      <ConfirmSheet
        open={Boolean(pendingDeleteEntry)}
        title="حذف این نتیجه؟"
        description={
          pendingDeleteEntry
            ? `نتیجه «${pendingDeleteEntry.summary}» از تاریخچه حذف شود؟`
            : 'این مورد از تاریخچه حذف شود؟'
        }
        confirmLabel="حذف"
        destructive
        onConfirm={() => {
          if (pendingDeleteEntry) {
            onDeleteEntry(pendingDeleteEntry.id);
            onNotify('مورد از تاریخچه حذف شد');
          }
          setPendingDeleteEntry(null);
        }}
        onCancel={() => setPendingDeleteEntry(null)}
      />
    </div>
  );
}

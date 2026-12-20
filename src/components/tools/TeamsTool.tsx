import { Minus, Plus, Users } from 'lucide-react';
import { useMemo } from 'react';
import { playWin } from '../../utils/feedback';
import { parseListInput, shuffleArray, toPersianDigits } from '../../utils/random';
import type { ToolProps } from './WheelTool';

const TEAM_COLORS = [
  'from-cyan-500/15 to-blue-500/10 border-cyan-500/30',
  'from-violet-500/15 to-purple-500/10 border-violet-500/30',
  'from-blue-500/15 to-indigo-500/10 border-blue-500/30',
  'from-teal-500/15 to-cyan-500/10 border-teal-500/30',
];

export function TeamsTool({
  state,
  updateState,
  settings,
  onAddHistory,
  onNotify,
  onShowResult,
}: ToolProps) {
  const people = useMemo(() => parseListInput(state.teamsText), [state.teamsText]);
  const maxGroups = Math.max(2, Math.min(12, people.length || 2));
  const groupCount = Math.max(2, Math.min(state.teamsCount, maxGroups));

  const handleSplit = () => {
    if (people.length < 2) {
      onNotify('حداقل دو نفر وارد کنید');
      return;
    }
    const shuffled = shuffleArray(people);
    const buckets: string[][] = Array.from({ length: groupCount }, () => []);
    shuffled.forEach((person, idx) => {
      buckets[idx % groupCount].push(person);
    });

    playWin(settings);
    onAddHistory(
      'teams',
      `${toPersianDigits(people.length)} نفر در ${toPersianDigits(groupCount)} گروه`,
      buckets.map((g, i) => `گروه ${toPersianDigits(i + 1)}: ${g.join('، ')}`).join(' · ')
    );

    const shareText = buckets
      .map(
        (members, i) =>
          `گروه ${toPersianDigits(i + 1)}:\n${members.map((m) => `• ${m}`).join('\n')}`
      )
      .join('\n\n');

    onShowResult({
      id: `teams-${Date.now()}`,
      title: 'نتیجه گروه‌بندی',
      subtitle: `${toPersianDigits(people.length)} نفر در ${toPersianDigits(groupCount)} گروه`,
      shareText,
      body: (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {buckets.map((members, idx) => (
            <div
              key={idx}
              className={`rounded-2xl bg-gradient-to-br border p-3.5 ${
                TEAM_COLORS[idx % TEAM_COLORS.length]
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-sm font-bold text-theme-primary">
                  گروه {toPersianDigits(idx + 1)}
                </h4>
                <span className="text-xs text-theme-secondary tabular-nums">
                  {toPersianDigits(members.length)} نفر
                </span>
              </div>
              <ul className="space-y-1 text-sm text-theme-primary">
                {members.map((member, mIdx) => (
                  <li key={`${member}-${mIdx}`} className="truncate">
                    {member}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      ),
    });
  };

  return (
    <div className="max-w-xl mx-auto glass-panel rounded-3xl p-5 sm:p-6">
      <div className="flex items-center justify-between mb-2.5">
        <label htmlFor="teams-input" className="text-sm font-bold text-theme-primary">
          اسامی افراد
        </label>
        <span className="text-xs text-theme-secondary tabular-nums">
          {toPersianDigits(people.length)} نفر
        </span>
      </div>
      <textarea
        id="teams-input"
        value={state.teamsText}
        onChange={(e) => updateState('teamsText', e.target.value)}
        rows={8}
        placeholder="هر نام را در یک خط یا با ویرگول بنویسید..."
        className="glass-input w-full rounded-2xl p-4 text-sm leading-7 resize-none"
      />

      <div className="mt-4 flex items-center justify-between gap-3">
        <span className="text-sm font-medium text-theme-primary">تعداد گروه‌ها</span>
        <div className="glass-subtle flex items-center gap-2 rounded-2xl p-1.5">
          <button
            type="button"
            onClick={() => updateState('teamsCount', Math.max(2, groupCount - 1))}
            disabled={groupCount <= 2}
            aria-label="کاهش تعداد گروه"
            className="btn-ghost min-h-[42px] min-w-[42px] rounded-xl inline-flex items-center justify-center"
          >
            <Minus className="w-4 h-4" />
          </button>
          <span className="min-w-[36px] text-center text-lg font-bold text-theme-primary tabular-nums">
            {toPersianDigits(groupCount)}
          </span>
          <button
            type="button"
            onClick={() => updateState('teamsCount', Math.min(maxGroups, groupCount + 1))}
            disabled={groupCount >= maxGroups}
            aria-label="افزایش تعداد گروه"
            className="btn-ghost min-h-[42px] min-w-[42px] rounded-xl inline-flex items-center justify-center"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
      </div>

      <button
        type="button"
        onClick={handleSplit}
        disabled={people.length < 2}
        className="btn-primary w-full min-h-[54px] rounded-2xl text-base font-bold mt-5 inline-flex items-center justify-center gap-2"
      >
        <Users className="w-5 h-5" />
        <span>تقسیم در گروه‌ها</span>
      </button>
    </div>
  );
}

import { TOOLS } from '../../data/tools';
import type { ToolId, ToolMeta } from '../../types/app';
import { FavoriteButton } from '../PWAInstallButton';
import { ToolIcon } from '../ui/ToolIcon';

interface HomeViewProps {
  favorites: ToolId[];
  onOpenTool: (id: ToolId) => void;
  onToggleFavorite: (id: ToolId) => void;
}

function ToolCard({
  tool,
  isFav,
  compact = false,
  onOpen,
  onToggleFavorite,
}: {
  tool: ToolMeta;
  isFav: boolean;
  compact?: boolean;
  onOpen: () => void;
  onToggleFavorite: () => void;
}) {
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onOpen();
        }
      }}
      className={`glass-panel glass-panel-interactive group relative rounded-3xl text-right cursor-pointer transition-all duration-150 hover:-translate-y-0.5 active:scale-[0.98] focus-visible:outline-cyan-400 ${
        compact ? 'p-4' : 'p-4 sm:p-5'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div
          className={`rounded-2xl bg-gradient-to-br ${tool.accent} inline-flex items-center justify-center text-white shadow-lg shrink-0 ${
            compact ? 'w-11 h-11' : 'w-12 h-12 sm:w-13 sm:h-13'
          }`}
        >
          <ToolIcon id={tool.id} className={compact ? 'w-5 h-5' : 'w-6 h-6'} />
        </div>
        <FavoriteButton active={isFav} label={tool.title} onToggle={onToggleFavorite} />
      </div>

      <div className={compact ? 'mt-3.5' : 'mt-4'}>
        <h3
          className={`font-bold text-theme-primary leading-snug ${
            compact ? 'text-sm sm:text-base' : 'text-base sm:text-lg'
          }`}
        >
          {tool.title}
        </h3>
        <p className="text-xs text-theme-secondary mt-1 leading-relaxed line-clamp-2">
          {tool.subtitle}
        </p>
      </div>
    </div>
  );
}

export function HomeView({ favorites, onOpenTool, onToggleFavorite }: HomeViewProps) {
  const primaryTools = TOOLS.filter((t) => t.category === 'primary');
  const moreTools = TOOLS.filter((t) => t.category === 'more');

  return (
    <div className="space-y-7 animate-result-pop">
      {/* Primary Tools Grid — starts cleanly at the top with no intro hero */}
      <section aria-label="ابزارهای اصلی">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-bold text-theme-secondary">ابزارهای پرکاربرد</h2>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
          {primaryTools.map((tool) => (
            <ToolCard
              key={tool.id}
              tool={tool}
              isFav={favorites.includes(tool.id)}
              onOpen={() => onOpenTool(tool.id)}
              onToggleFavorite={() => onToggleFavorite(tool.id)}
            />
          ))}
        </div>
      </section>

      {/* More Tools Grid */}
      <section aria-label="ابزارهای بیشتر">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-bold text-theme-secondary">ابزارهای بیشتر</h2>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-3.5">
          {moreTools.map((tool) => (
            <ToolCard
              key={tool.id}
              tool={tool}
              compact
              isFav={favorites.includes(tool.id)}
              onOpen={() => onOpenTool(tool.id)}
              onToggleFavorite={() => onToggleFavorite(tool.id)}
            />
          ))}
        </div>
      </section>
    </div>
  );
}

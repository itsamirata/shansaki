import { getToolIconVariant, TOOLS } from '../../data/tools';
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
  index,
  isFav,
  compact = false,
  onOpen,
  onToggleFavorite,
}: {
  tool: ToolMeta;
  index: number;
  isFav: boolean;
  compact?: boolean;
  onOpen: () => void;
  onToggleFavorite: () => void;
}) {
  const variant = getToolIconVariant(tool.id);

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
      style={{ animationDelay: `${Math.min(index * 28, 220)}ms` }}
      className={`glass-panel glass-panel-interactive animate-card-enter group relative rounded-3xl text-right cursor-pointer hover:-translate-y-0.5 ${
        compact ? 'p-4' : 'p-4 sm:p-5'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div
          data-variant={variant}
          className={`tool-icon-badge rounded-2xl inline-flex items-center justify-center text-white shrink-0 ${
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
    <div className="space-y-7 animate-view-enter">
      {/* Primary Tools Grid */}
      <section aria-label="ابزارهای اصلی">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-bold text-theme-secondary">ابزارهای پرکاربرد</h2>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
          {primaryTools.map((tool, index) => (
            <ToolCard
              key={tool.id}
              tool={tool}
              index={index}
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
          {moreTools.map((tool, index) => (
            <ToolCard
              key={tool.id}
              tool={tool}
              index={primaryTools.length + index}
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

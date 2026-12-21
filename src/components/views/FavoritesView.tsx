import { Heart } from 'lucide-react';
import { getToolIconVariant, TOOLS } from '../../data/tools';
import type { ToolId } from '../../types/app';
import { FavoriteButton } from '../PWAInstallButton';
import { ToolIcon } from '../ui/ToolIcon';

interface FavoritesViewProps {
  favorites: ToolId[];
  onOpenTool: (id: ToolId) => void;
  onToggleFavorite: (id: ToolId) => void;
  onGoHome: () => void;
}

export function FavoritesView({
  favorites,
  onOpenTool,
  onToggleFavorite,
  onGoHome,
}: FavoritesViewProps) {
  const favTools = TOOLS.filter((t) => favorites.includes(t.id));

  if (favTools.length === 0) {
    return (
      <div className="max-w-md mx-auto glass-panel rounded-3xl p-8 text-center animate-view-enter mt-4">
        <div className="accent-soft-badge w-16 h-16 rounded-2xl inline-flex items-center justify-center mb-4">
          <Heart className="w-8 h-8" />
        </div>
        <h2 className="text-lg font-bold text-theme-primary">هنوز ابزاری نشان نشده</h2>
        <p className="text-sm text-theme-secondary leading-7 mt-2">
          روی آیکون قلب هر ابزار بزنید تا همیشه سریع به آن دسترسی داشته باشید.
        </p>
        <button
          type="button"
          onClick={onGoHome}
          className="btn-primary min-h-[48px] px-6 rounded-2xl text-sm font-bold mt-6"
        >
          مشاهده همه ابزارها
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4 animate-view-enter">
      <div>
        <h1 className="text-xl sm:text-2xl font-black text-theme-primary">علاقه‌مندی‌ها</h1>
        <p className="text-xs text-theme-secondary mt-1">
          ابزارهایی که برای دسترسی سریع انتخاب کرده‌اید
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
        {favTools.map((tool, index) => (
          <div
            key={tool.id}
            role="button"
            tabIndex={0}
            onClick={() => onOpenTool(tool.id)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onOpenTool(tool.id);
              }
            }}
            style={{ animationDelay: `${Math.min(index * 28, 200)}ms` }}
            className="glass-panel glass-panel-interactive animate-card-enter group rounded-3xl p-4 sm:p-5 text-right cursor-pointer hover:-translate-y-0.5"
          >
            <div className="flex items-start justify-between gap-2">
              <div
                data-variant={getToolIconVariant(tool.id)}
                className="tool-icon-badge w-12 h-12 rounded-2xl inline-flex items-center justify-center text-white"
              >
                <ToolIcon id={tool.id} className="w-6 h-6" />
              </div>
              <FavoriteButton
                active
                label={tool.title}
                onToggle={() => onToggleFavorite(tool.id)}
              />
            </div>
            <h3 className="text-base font-bold text-theme-primary mt-4">{tool.title}</h3>
            <p className="text-xs text-theme-secondary mt-1 line-clamp-2">{tool.subtitle}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

import { Pause, Play, Upload } from 'lucide-react';
import type { MainView } from '../types/studio';

interface StudioHeaderProps {
  activeView: MainView;
  onSelectView: (view: MainView) => void;
  savedCount: number;
  hasActiveTrack: boolean;
  isPlaying: boolean;
  onTogglePrimaryAction: () => void;
}

const NAV_ITEMS: Array<{ id: MainView; label: string }> = [
  { id: 'listen', label: 'Listen' },
  { id: 'cards', label: 'Cards' },
  { id: 'strokes', label: 'Strokes' },
  { id: 'test', label: 'Test' },
  { id: 'saved', label: 'Saved' },
];

export function StudioHeader({
  activeView,
  onSelectView,
  savedCount,
  hasActiveTrack,
  isPlaying,
  onTogglePrimaryAction,
}: StudioHeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-[#e2dfd7] bg-[#f6f5f0]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-4 py-3 sm:gap-8 sm:px-6">
        {/* Zone 1: Putonghua brand wordmark */}
        <button
          type="button"
          onClick={() => onSelectView('listen')}
          className="flex cursor-pointer items-baseline gap-1.5 text-left text-base font-bold tracking-tight text-[#142028] whitespace-nowrap shrink-0 sm:text-lg"
        >
          <span>Putonghua</span>
          <span className="font-zh text-sm font-medium text-[#52606a] sm:text-base">普通话</span>
        </button>

        {/* Zone 2: Clean single-line text navigation (desktop center) */}
        <nav aria-label="Primary" className="hidden items-center gap-6 md:flex">
          {NAV_ITEMS.map((item) => {
            const active = activeView === item.id;
            const text = item.id === 'saved' ? `Saved (${savedCount})` : item.label;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectView(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`relative cursor-pointer py-1.5 text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                  active ? 'text-[#0f5c5c]' : 'text-[#52606a] hover:text-[#142028]'
                }`}
              >
                {text}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute right-0 bottom-0 left-0 h-0.5 bg-[#0f5c5c]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onTogglePrimaryAction}
            className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg bg-[#0f5c5c] px-3.5 py-2 text-xs font-semibold text-white whitespace-nowrap shrink-0 transition-colors hover:bg-[#0b4747] sm:px-4 sm:text-sm"
          >
            {!hasActiveTrack ? (
              <>
                <Upload className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Upload Audio</span>
              </>
            ) : isPlaying ? (
              <>
                <Pause className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5 shrink-0 fill-current" aria-hidden="true" />
                <span>Play Track</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Compact single-line mobile tab row inside header */}
      <nav
        aria-label="Primary mobile"
        className="flex items-center justify-between gap-1 overflow-x-auto border-t border-[#e2dfd7]/70 px-3 md:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const active = activeView === item.id;
          const text = item.id === 'saved' ? `Saved (${savedCount})` : item.label;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectView(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`relative min-h-[40px] cursor-pointer px-2 py-2 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                active ? 'text-[#0f5c5c]' : 'text-[#52606a]'
              }`}
            >
              {text}
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute right-1 bottom-0 left-1 h-0.5 bg-[#0f5c5c]"
                />
              )}
            </button>
          );
        })}
      </nav>
    </header>
  );
}

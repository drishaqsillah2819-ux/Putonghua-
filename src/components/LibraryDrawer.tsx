import { useState } from 'react';
import {
  BookOpen,
  ChevronDown,
  ChevronRight,
  Download,
  FileAudio,
  FolderOpen,
  PanelTopClose,
  PanelTopOpen,
  Upload,
} from 'lucide-react';
import type { BookShelf, Lesson, ShelfId, Track, Unit } from '../types/studio';
import { formatTimestamp } from '../utils/studioMath';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface LibraryDrawerProps {
  isOpen: boolean;
  onToggleOpen: () => void;
  shelves: BookShelf[];
  units: Unit[];
  lessons: Lesson[];
  tracks: Track[];
  activeBookId: ShelfId;
  activeLessonId: string;
  activeTrackId: string;
  onSelectTrack: (bookId: ShelfId, lessonId: string, trackId: string) => void;
  onOpenUpload: () => void;
}

export function LibraryDrawer({
  isOpen,
  onToggleOpen,
  shelves,
  units,
  lessons,
  tracks,
  activeBookId,
  activeLessonId,
  activeTrackId,
  onSelectTrack,
  onOpenUpload,
}: LibraryDrawerProps) {
  const [selectedShelfId, setSelectedShelfId] = useState<ShelfId>(activeBookId);
  const [expandedUnitIds, setExpandedUnitIds] = useState<Record<string, boolean>>({});
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  const activeShelf = shelves.find((s) => s.id === activeBookId);
  const activeLesson = lessons.find((l) => l.id === activeLessonId);
  const activeTrack = tracks.find((t) => t.id === activeTrackId);

  const displayShelfId = shelves.some((s) => s.id === selectedShelfId) ? selectedShelfId : activeBookId;
  const shelfUnits = units.filter((u) => u.bookId === displayShelfId);

  const toggleUnit = (unitId: string) => {
    setExpandedUnitIds((prev) => ({ ...prev, [unitId]: prev[unitId] === false }));
  };

  return (
    <section aria-label="Library Navigator" className="border-b border-[#e2dfd7] bg-white">
      {/* Compact active switcher bar */}
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2 px-4 py-2.5 sm:gap-4 sm:px-6">
        <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={onToggleOpen}
            aria-expanded={isOpen}
            aria-controls="studio-library-panel"
            className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-md border border-[#e2dfd7] bg-[#f6f5f0] px-2.5 py-1.5 text-xs font-semibold text-[#142028] whitespace-nowrap shrink-0 transition-colors hover:border-[#0f5c5c]/40 hover:text-[#0f5c5c]"
          >
            {isOpen ? (
              <PanelTopClose className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <PanelTopOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            )}
            <span>Library</span>
          </button>

          <div className="hidden min-w-0 items-center gap-1.5 truncate text-xs text-[#52606a] sm:flex sm:text-sm">
            <span className="truncate font-medium text-[#142028]">{activeShelf?.name}</span>
            {activeLesson && (
              <>
                <span aria-hidden="true" className="hidden text-[#9aa5ac] md:inline">·</span>
                <span className="hidden truncate md:inline">{activeLesson.title}</span>
              </>
            )}
            <span aria-hidden="true" className="text-[#9aa5ac]">·</span>
            <span className="truncate">{activeTrack ? activeTrack.title : 'No track loaded yet'}</span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {!isInstalled && isInstallable && (
            <button
              type="button"
              onClick={() => install()}
              className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-md border border-[#e2dfd7] px-2.5 py-1.5 text-xs font-medium text-[#142028] whitespace-nowrap shrink-0 transition-colors hover:bg-[#f6f5f0]"
            >
              <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">Install App</span>
            </button>
          )}
          {!isInstalled && !isInstallable && isIOS && (
            <button
              type="button"
              onClick={() => setShowIOSGuide(true)}
              className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-md border border-[#e2dfd7] px-2.5 py-1.5 text-xs font-medium text-[#142028] whitespace-nowrap shrink-0 transition-colors hover:bg-[#f6f5f0]"
            >
              <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Install</span>
            </button>
          )}
          <button
            type="button"
            onClick={onOpenUpload}
            className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-md border border-[#0f5c5c]/30 bg-[#e6f1f1] px-2.5 py-1.5 text-xs font-semibold text-[#0f5c5c] whitespace-nowrap shrink-0 transition-colors hover:bg-[#d7e8e8]"
          >
            <Upload className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="sm:hidden">Upload</span>
            <span className="hidden sm:inline">Upload Audio</span>
          </button>
        </div>
      </div>

      {/* Collapsible Hierarchical Library Drawer */}
      {isOpen && (
        <div
          id="studio-library-panel"
          className="border-t border-[#e2dfd7] bg-[#fbfaf7]"
        >
          <div className="mx-auto grid max-w-[1440px] gap-6 px-4 py-5 sm:px-6 lg:grid-cols-[280px_1fr]">
            {/* Left column: 6 pre-wired Book / Series shelves */}
            <div className="min-w-0">
              <p className="mb-2 text-xs font-semibold text-[#52606a]">Book &amp; Series Shelves</p>
              <ul className="space-y-1">
                {shelves.map((shelf) => {
                  const isSelected = shelf.id === displayShelfId;
                  const shelfTrackCount = tracks.filter((t) => t.bookId === shelf.id).length;
                  return (
                    <li key={shelf.id}>
                      <button
                        type="button"
                        onClick={() => setSelectedShelfId(shelf.id)}
                        className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2 text-left transition-colors ${
                          isSelected
                            ? 'bg-[#e6f1f1] text-[#0f5c5c]'
                            : 'text-[#142028] hover:bg-[#efece5]'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="truncate text-sm font-semibold">{shelf.name}</div>
                          <div className="font-zh truncate text-xs text-[#52606a]">
                            {shelf.nameZh} · {shelfTrackCount} {shelfTrackCount === 1 ? 'track' : 'tracks'}
                          </div>
                        </div>
                        <ChevronRight className="h-4 w-4 shrink-0 opacity-60" aria-hidden="true" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Right column: Section/Unit -> Lesson -> Track tree */}
            <div className="min-w-0">
              {(() => {
                const currentShelf = shelves.find((s) => s.id === displayShelfId);
                return (
                  <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2 border-b border-[#e2dfd7] pb-3">
                    <div>
                      <h2 className="text-base font-semibold text-[#142028]">
                        {currentShelf?.name}{' '}
                        <span className="font-zh ml-1 text-sm font-normal text-[#52606a]">
                          {currentShelf?.nameZh}
                        </span>
                      </h2>
                      <p className="mt-0.5 text-xs text-[#52606a]">{currentShelf?.description}</p>
                    </div>
                  </div>
                );
              })()}

              {shelfUnits.length === 0 ? (
                <div className="rounded-lg border border-[#e2dfd7] bg-white p-6 text-center text-sm text-[#52606a]">
                  No units yet in this shelf. Upload an audio track to begin.
                </div>
              ) : (
                <div className="space-y-4">
                  {shelfUnits.map((unit) => {
                    const isExpanded = expandedUnitIds[unit.id] !== false;
                    const unitLessons = lessons.filter((l) => l.unitId === unit.id);
                    return (
                      <div key={unit.id} className="space-y-2">
                        <button
                          type="button"
                          onClick={() => toggleUnit(unit.id)}
                          aria-expanded={isExpanded}
                          className="flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-[#142028] hover:text-[#0f5c5c]"
                        >
                          {isExpanded ? (
                            <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : (
                            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                          <FolderOpen className="h-3.5 w-3.5 text-[#52606a]" aria-hidden="true" />
                          <span>{unit.title}</span>
                          <span className="font-normal text-[#52606a]">
                            · {unitLessons.length} {unitLessons.length === 1 ? 'lesson' : 'lessons'}
                          </span>
                        </button>

                        {isExpanded && (
                          <div className="grid gap-3 sm:grid-cols-2">
                            {unitLessons.map((lesson) => {
                              const lessonTracks = tracks.filter((t) => t.lessonId === lesson.id);
                              return (
                                <div
                                  key={lesson.id}
                                  className="rounded-lg border border-[#e2dfd7] bg-white p-3.5"
                                >
                                  <div className="flex items-start justify-between gap-2">
                                    <div className="min-w-0">
                                      <div className="flex items-center gap-1.5 text-xs text-[#52606a]">
                                        <BookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                        <span>{lesson.levelLabel}</span>
                                        <span aria-hidden="true">·</span>
                                        <span className="font-zh truncate">{lesson.titleZh}</span>
                                      </div>
                                      <h3 className="mt-1 text-sm font-semibold text-[#142028]">
                                        {lesson.title}
                                      </h3>
                                    </div>
                                  </div>
                                  <p className="mt-1 text-xs leading-relaxed text-[#52606a]">
                                    {lesson.summary}
                                  </p>

                                  <div className="mt-3 space-y-1 border-t border-[#efece5] pt-2.5">
                                    {lessonTracks.map((trk) => {
                                      const isActive = trk.id === activeTrackId;
                                      return (
                                        <button
                                          key={trk.id}
                                          type="button"
                                          onClick={() => onSelectTrack(displayShelfId, lesson.id, trk.id)}
                                          className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-md px-2.5 py-2 text-left text-xs transition-colors ${
                                            isActive
                                              ? 'bg-[#0f5c5c] font-semibold text-white'
                                              : 'bg-[#f6f5f0] text-[#142028] hover:bg-[#efece5]'
                                          }`}
                                        >
                                          <span className="flex min-w-0 items-center gap-1.5">
                                            <FileAudio className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                            <span className="truncate">{trk.title}</span>
                                          </span>
                                          <span
                                            className={`font-mono tabular-nums shrink-0 ${
                                              isActive ? 'text-white/85' : 'text-[#52606a]'
                                            }`}
                                          >
                                            {formatTimestamp(trk.durationSec)}
                                          </span>
                                        </button>
                                      );
                                    })}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {showIOSGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="ios-install-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#142028]/50 p-4"
        >
          <div className="w-full max-w-sm rounded-xl border border-[#e2dfd7] bg-white p-6 shadow-lg">
            <h3 id="ios-install-title" className="text-base font-semibold text-[#142028]">
              Install Putonghua on iOS
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#52606a]">
              1. Tap the <strong>Share</strong> button in Safari.
              <br />
              2. Scroll down and select <strong>Add to Home Screen</strong> for offline study.
            </p>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="mt-4 w-full cursor-pointer rounded-lg bg-[#0f5c5c] py-2 text-sm font-semibold text-white hover:bg-[#0b4747]"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

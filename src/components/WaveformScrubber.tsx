import { useRef, useState, type MouseEvent, type KeyboardEvent } from 'react';
import type { SectionMarker } from '../types/studio';
import { formatTimestamp } from '../utils/studioMath';

interface WaveformScrubberProps {
  peaks: number[];
  durationSec: number;
  currentTimeSec: number;
  activeRange?: { start: number; end: number } | null;
  markers: SectionMarker[];
  onSeek: (timeSec: number) => void;
}

export function WaveformScrubber({
  peaks,
  durationSec,
  currentTimeSec,
  activeRange,
  markers,
  onSeek,
}: WaveformScrubberProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [hoverTime, setHoverTime] = useState<number | null>(null);
  const safeDuration = Math.max(0.1, durationSec);
  const progressPct = Math.max(0, Math.min(100, (currentTimeSec / safeDuration) * 100));

  const timeFromClientX = (clientX: number): number => {
    const el = containerRef.current;
    if (!el) return 0;
    const rect = el.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
    return Number((ratio * safeDuration).toFixed(2));
  };

  const handleClick = (e: MouseEvent<HTMLDivElement>) => {
    onSeek(timeFromClientX(e.clientX));
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      onSeek(Math.max(0, currentTimeSec - 1));
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      onSeek(Math.min(safeDuration, currentTimeSec + 1));
    }
  };

  const activeStartPct = activeRange ? (activeRange.start / safeDuration) * 100 : 0;
  const activeWidthPct = activeRange
    ? Math.max(0, ((activeRange.end - activeRange.start) / safeDuration) * 100)
    : 0;

  return (
    <div className="space-y-1.5">
      {/* Clickable section markers row */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          {markers.map((marker) => (
            <button
              key={marker.id}
              type="button"
              onClick={() => onSeek(marker.timeSec)}
              className="cursor-pointer font-medium text-[#52606a] transition-colors hover:text-[#0f5c5c]"
            >
              {marker.label}{' '}
              <span className="font-mono tabular-nums text-[#839099]">
                {formatTimestamp(marker.timeSec, true)}
              </span>
            </button>
          ))}
        </div>
        <div className="font-mono tabular-nums text-[#52606a]">
          {formatTimestamp(hoverTime ?? currentTimeSec, true)} / {formatTimestamp(safeDuration, true)}
        </div>
      </div>

      {/* 240-bar RMS waveform stage */}
      <div
        ref={containerRef}
        role="slider"
        tabIndex={0}
        aria-label="Audio waveform scrubber"
        aria-valuemin={0}
        aria-valuemax={Number(safeDuration.toFixed(1))}
        aria-valuenow={Number(currentTimeSec.toFixed(1))}
        onClick={handleClick}
        onKeyDown={handleKeyDown}
        onMouseMove={(e) => setHoverTime(timeFromClientX(e.clientX))}
        onMouseLeave={() => setHoverTime(null)}
        data-testid="waveform-scrubber"
        data-bar-count={peaks.length}
        className="relative flex h-20 w-full cursor-pointer items-center overflow-hidden rounded-lg border border-[#e2dfd7] bg-[#fbfaf7] px-2 py-2.5 select-none sm:h-24"
      >
        {/* Active sentence highlight window */}
        {activeRange && activeWidthPct > 0 && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 bottom-0 bg-[#0f5c5c]/8"
            style={{ left: `${activeStartPct}%`, width: `${activeWidthPct}%` }}
          />
        )}

        {/* Section marker guide lines */}
        {markers.map((marker) => {
          const left = Math.max(0, Math.min(100, (marker.timeSec / safeDuration) * 100));
          return (
            <div
              key={`line-${marker.id}`}
              aria-hidden="true"
              className="pointer-events-none absolute top-0 bottom-0 w-px bg-[#0f5c5c]/25"
              style={{ left: `${left}%` }}
            />
          );
        })}

        {/* 240 RMS bars */}
        <svg
          viewBox={`0 0 ${peaks.length * 4} 100`}
          preserveAspectRatio="none"
          aria-hidden="true"
          className="h-full w-full"
        >
          {peaks.map((amp, idx) => {
            const barPct = (idx / Math.max(1, peaks.length)) * 100;
            const played = barPct <= progressPct;
            const height = Math.max(8, amp * 88);
            const y = (100 - height) / 2;
            return (
              <rect
                key={idx}
                x={idx * 4 + 0.5}
                y={y}
                width={2.6}
                height={height}
                rx={1.2}
                fill={played ? '#0f5c5c' : '#cbd1ce'}
              />
            );
          })}
        </svg>

        {/* Playhead needle */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-[#142028]"
          style={{ left: `${progressPct}%` }}
        />

        {/* Hover cursor guide */}
        {hoverTime !== null && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 bottom-0 w-px bg-[#0f5c5c]/50"
            style={{ left: `${(hoverTime / safeDuration) * 100}%` }}
          />
        )}
      </div>
    </div>
  );
}

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  BookmarkCheck,
  ChevronLeft,
  ChevronRight,
  FileAudio,
  FileText,
  Pause,
  Play,
  Plus,
  Repeat,
  RotateCcw,
  Search,
  Square,
  Upload,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type {
  BookmarkKey,
  EchoPauseSeconds,
  PlaybackSpeed,
  ScriptMode,
  StudioPreferences,
  SyncMode,
  Track,
  TranscriptLine,
  WordToken,
} from '../types/studio';
import { formatTimestamp, makeBookmarkKey } from '../utils/studioMath';
import { toSimplified } from '../utils/t2s';
import { WaveformScrubber } from './WaveformScrubber';
import { CharacterInspector } from './CharacterInspector';

interface ListenViewProps {
  track: Track | null;
  activeLineId: string;
  selectedToken: WordToken | null;
  currentTimeSec: number;
  isPlaying: boolean;
  isLoopingLine: boolean;
  echoPhase: 'idle' | 'mandarin' | 'pause' | 'english';
  bookmarks: BookmarkKey[];
  savedVocabSet: Set<string>;
  preferences: StudioPreferences;
  pdfUrl: string | null;
  onUpdatePreferences: (patch: Partial<StudioPreferences>) => void;
  onSeek: (timeSec: number) => void;
  onTogglePlay: () => void;
  onStop: () => void;
  onPrevLine: () => void;
  onNextLine: () => void;
  onReplayLine: () => void;
  onToggleLoopLine: () => void;
  onPlayLine: (line: TranscriptLine) => void;
  onStopLine: (line: TranscriptLine) => void;
  onLoopLine: (line: TranscriptLine) => void;
  onToggleBookmark: (lineId: string) => void;
  onSelectToken: (token: WordToken, line: TranscriptLine, fromTapToGloss?: boolean) => void;
  onSelectLine: (line: TranscriptLine) => void;
  onHearInspectorAudio: () => void;
  onSpeakText: (text: string) => void;
  onToggleSaveInspectorToken: () => void;
  onOpenUpload: () => void;
  onGoToCards: () => void;
}

const SPEEDS: PlaybackSpeed[] = [0.75, 0.85, 1.0, 1.15, 1.25];

export function ListenView({
  track,
  activeLineId,
  selectedToken,
  currentTimeSec,
  isPlaying,
  isLoopingLine,
  echoPhase,
  bookmarks,
  savedVocabSet,
  preferences,
  pdfUrl,
  onUpdatePreferences,
  onSeek,
  onTogglePlay,
  onStop,
  onPrevLine,
  onNextLine,
  onReplayLine,
  onToggleLoopLine,
  onPlayLine,
  onStopLine,
  onLoopLine,
  onToggleBookmark,
  onSelectToken,
  onSelectLine,
  onHearInspectorAudio,
  onSpeakText,
  onToggleSaveInspectorToken,
  onOpenUpload,
  onGoToCards,
}: ListenViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const activeRowRef = useRef<HTMLDivElement | null>(null);

  const lines = track?.lines ?? [];

  const activeLine = useMemo(
    () => lines.find((l) => l.id === activeLineId) ?? lines[0] ?? null,
    [lines, activeLineId]
  );

  const filteredLines = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return lines;
    return lines.filter(
      (l) =>
        l.simplified.toLowerCase().includes(q) ||
        l.pinyin.toLowerCase().includes(q) ||
        l.english.toLowerCase().includes(q) ||
        (l.speaker ?? '').toLowerCase().includes(q)
    );
  }, [lines, searchQuery]);

  useEffect(() => {
    if (preferences.autoScroll && isPlaying && activeRowRef.current) {
      activeRowRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [activeLineId, isPlaying, preferences.autoScroll]);

  if (!track) {
    return (
      <main className="mx-auto max-w-[780px] px-4 py-10 sm:px-6 sm:py-14">
        <section className="rounded-2xl border border-[#e2dfd7] bg-white p-8 text-center sm:p-12">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[#0f5c5c]/20 bg-[#e6f1f1] text-[#0f5c5c]">
            <FileAudio className="h-7 w-7" aria-hidden="true" />
          </div>
          <h1 className="mt-5 text-2xl font-bold tracking-tight text-[#142028]">
            Welcome to Putonghua <span className="font-zh font-medium text-[#52606a]">普通话</span>
          </h1>
          <p className="mx-auto mt-2.5 max-w-lg text-sm leading-relaxed text-[#52606a]">
            Your workspace is clean and ready. Upload a Mandarin MP3/WAV, optional matching English audio, and your transcript to start studying with synced playback, flashcards, stroke practice, and recall tests—all in modern Simplified Chinese.
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onOpenUpload}
              className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg bg-[#0f5c5c] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0b4747]"
            >
              <Upload className="h-4 w-4" aria-hidden="true" />
              <span>Upload Audio &amp; Transcript</span>
            </button>
            <button
              type="button"
              onClick={onGoToCards}
              className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg border border-[#e2dfd7] bg-[#f6f5f0] px-5 py-2.5 text-sm font-semibold text-[#142028] transition-colors hover:bg-[#efece5]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Add Character Card</span>
            </button>
          </div>

          <div className="mt-8 grid gap-3 border-t border-[#efece5] pt-6 text-left sm:grid-cols-3">
            <div className="rounded-lg bg-[#fbfaf7] p-3.5">
              <p className="text-xs font-semibold text-[#142028]">1. Verbatim Audio</p>
              <p className="mt-1 text-xs leading-relaxed text-[#52606a]">
                Mandarin and English MP3/WAV files stay untouched inside your browser.
              </p>
            </div>
            <div className="rounded-lg bg-[#fbfaf7] p-3.5">
              <p className="text-xs font-semibold text-[#142028]">2. Simplified Only</p>
              <p className="mt-1 text-xs leading-relaxed text-[#52606a]">
                Any Traditional characters you upload or paste convert automatically to Simplified.
              </p>
            </div>
            <div className="rounded-lg bg-[#fbfaf7] p-3.5">
              <p className="text-xs font-semibold text-[#142028]">3. Cards, Strokes &amp; Test</p>
              <p className="mt-1 text-xs leading-relaxed text-[#52606a]">
                Every unique character flows straight into flashcards, 米字格 strokes, and recall tests.
              </p>
            </div>
          </div>
        </section>
      </main>
    );
  }

  const isSelectedTokenSaved = selectedToken
    ? savedVocabSet.has(`v-${track.id}-${selectedToken.id}`)
    : false;

  return (
    <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6">
      {/* Main 2-column reading/speaking stage */}
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        {/* Left Zone: Transport + Waveform + Transcript */}
        <div className="min-w-0 space-y-5">
          {/* Audio Stage Card */}
          <section
            aria-label="Audio Playback Stage"
            className="rounded-xl border border-[#e2dfd7] bg-white p-4 sm:p-5"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <h1 className="text-lg font-bold tracking-tight text-[#142028] sm:text-xl">
                  {track.title}
                </h1>
                <p className="mt-0.5 text-xs text-[#52606a] sm:text-sm">
                  {track.subtitle}
                  {track.zhMedia ? ' · Verbatim Audio' : ''}
                  {track.enMedia ? ' · Dual English Track' : ''}
                  {echoPhase !== 'idle' && (
                    <span className="ml-2 font-semibold text-[#0f5c5c]">
                      · {echoPhase === 'mandarin' ? 'Mandarin' : echoPhase === 'pause' ? 'Repeat aloud…' : 'English'}
                    </span>
                  )}
                </p>
              </div>
              {pdfUrl && track.pdfFile && (
                <a
                  href={pdfUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#e2dfd7] bg-[#f6f5f0] px-2.5 py-1.5 text-xs font-medium text-[#142028] hover:border-[#0f5c5c]/40 hover:text-[#0f5c5c]"
                >
                  <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="max-w-[140px] truncate">{track.pdfFile.fileName}</span>
                </a>
              )}
            </div>

            {/* 240-bar RMS Waveform Scrubber */}
            <div className="mt-4">
              <WaveformScrubber
                peaks={track.waveform}
                durationSec={track.durationSec}
                currentTimeSec={currentTimeSec}
                activeRange={activeLine ? { start: activeLine.zhStart, end: activeLine.zhEnd } : null}
                markers={track.markers}
                onSeek={onSeek}
              />
            </div>

            {/* Broadcast Transport Console */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#efece5] pt-4">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={onPrevLine}
                  aria-label="Previous sentence"
                  className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-[#e2dfd7] bg-[#f6f5f0] text-[#142028] hover:bg-[#efece5]"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={onTogglePlay}
                  aria-label={isPlaying ? 'Pause playback' : 'Play playback'}
                  className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-lg bg-[#0f5c5c] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#0b4747]"
                >
                  {isPlaying ? (
                    <>
                      <Pause className="h-4 w-4" aria-hidden="true" />
                      <span>Pause</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                      <span>Play</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={onStop}
                  aria-label="Stop playback"
                  className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-[#e2dfd7] bg-[#f6f5f0] text-[#142028] hover:bg-[#efece5]"
                >
                  <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={onNextLine}
                  aria-label="Next sentence"
                  className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-[#e2dfd7] bg-[#f6f5f0] text-[#142028] hover:bg-[#efece5]"
                >
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={onReplayLine}
                  aria-label="Replay current sentence"
                  className="inline-flex h-10 cursor-pointer items-center gap-1 rounded-lg border border-[#e2dfd7] bg-white px-2.5 text-xs font-medium text-[#142028] hover:bg-[#f6f5f0]"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">Replay</span>
                </button>
                <button
                  type="button"
                  onClick={onToggleLoopLine}
                  aria-pressed={isLoopingLine}
                  aria-label="Loop current sentence"
                  className={`inline-flex h-10 cursor-pointer items-center gap-1 rounded-lg border px-2.5 text-xs font-medium transition-colors ${
                    isLoopingLine
                      ? 'border-[#0f5c5c] bg-[#e6f1f1] text-[#0f5c5c]'
                      : 'border-[#e2dfd7] bg-white text-[#142028] hover:bg-[#f6f5f0]'
                  }`}
                >
                  <Repeat className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">Loop</span>
                </button>
              </div>

              {/* Speed, Volume, Cues */}
              <div className="flex w-full items-center justify-between gap-2 sm:w-auto sm:justify-start sm:gap-3">
                <label className="flex items-center gap-1.5 text-xs font-medium text-[#52606a]">
                  <span className="hidden sm:inline">Speed</span>
                  <select
                    aria-label="Playback speed"
                    value={preferences.playbackSpeed}
                    onChange={(e) =>
                      onUpdatePreferences({ playbackSpeed: Number(e.target.value) as PlaybackSpeed })
                    }
                    className="rounded-md border border-[#e2dfd7] bg-[#f6f5f0] px-2 py-1.5 font-mono tabular-nums text-xs font-semibold text-[#142028]"
                  >
                    {SPEEDS.map((sp) => (
                      <option key={sp} value={sp}>
                        {sp.toFixed(2).replace(/\.00$/, '.0')}x
                      </option>
                    ))}
                  </select>
                </label>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onUpdatePreferences({ muted: !preferences.muted })}
                    aria-label={preferences.muted ? 'Unmute audio' : 'Mute audio'}
                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-[#142028] hover:bg-[#f6f5f0]"
                  >
                    {preferences.muted || preferences.volume === 0 ? (
                      <VolumeX className="h-4 w-4 text-[#9f1d1d]" aria-hidden="true" />
                    ) : (
                      <Volume2 className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    aria-label="Volume"
                    value={preferences.muted ? 0 : preferences.volume}
                    onChange={(e) =>
                      onUpdatePreferences({
                        volume: Number(e.target.value),
                        muted: Number(e.target.value) === 0,
                      })
                    }
                    className="h-1.5 w-16 cursor-pointer accent-[#0f5c5c] sm:w-20"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => onUpdatePreferences({ buttonCues: !preferences.buttonCues })}
                  aria-pressed={preferences.buttonCues}
                  className={`cursor-pointer rounded-md border px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                    preferences.buttonCues
                      ? 'border-[#0f5c5c]/40 bg-[#e6f1f1] text-[#0f5c5c]'
                      : 'border-[#e2dfd7] bg-white text-[#52606a] hover:text-[#142028]'
                  }`}
                >
                  Cues {preferences.buttonCues ? 'On' : 'Off'}
                </button>
              </div>
            </div>

            {/* Dual-Audio Sync Mode bar */}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-[#efece5] pt-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-[#52606a]">Sync mode:</span>
                <div role="group" aria-label="Dual-audio sync mode" className="flex flex-wrap items-center gap-1 rounded-lg bg-[#f6f5f0] p-1">
                  {(
                    [
                      { id: 'target-only', label: 'Target Only' },
                      { id: 'echo', label: 'Echo Mode' },
                      { id: 'tap-to-gloss', label: 'Tap-to-Gloss' },
                    ] as Array<{ id: SyncMode; label: string }>
                  ).map((mode) => {
                    const active = preferences.syncMode === mode.id;
                    return (
                      <button
                        key={mode.id}
                        type="button"
                        onClick={() => onUpdatePreferences({ syncMode: mode.id })}
                        aria-pressed={active}
                        className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                          active
                            ? 'bg-white font-semibold text-[#0f5c5c] shadow-xs'
                            : 'text-[#52606a] hover:text-[#142028]'
                        }`}
                      >
                        {mode.label}
                      </button>
                    );
                  })}
                </div>

                {preferences.syncMode === 'echo' && (
                  <div className="flex items-center gap-1 text-xs">
                    <span className="text-[#52606a]">Repeat pause:</span>
                    {([2, 4] as EchoPauseSeconds[]).map((sec) => (
                      <button
                        key={sec}
                        type="button"
                        onClick={() => onUpdatePreferences({ echoPauseSeconds: sec })}
                        className={`cursor-pointer rounded-md border px-2 py-1 font-mono tabular-nums text-xs font-semibold ${
                          preferences.echoPauseSeconds === sec
                            ? 'border-[#0f5c5c] bg-[#e6f1f1] text-[#0f5c5c]'
                            : 'border-[#e2dfd7] bg-white text-[#52606a]'
                        }`}
                      >
                        {sec}s
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <p className="hidden text-[11px] text-[#52606a] xl:block">
                Keys: Space play · S stop · ←/→ step · R replay · L loop · B bookmark
              </p>
            </div>
          </section>

          {/* Script Controls & Search Toolbar (Simplified Chinese only) */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <div role="group" aria-label="Script display mode" className="flex items-center gap-1 rounded-lg border border-[#e2dfd7] bg-white p-1">
                {(
                  [
                    { id: 'both', label: 'Both' },
                    { id: 'zh', label: '中文' },
                    { id: 'en', label: 'English' },
                  ] as Array<{ id: ScriptMode; label: string }>
                ).map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => onUpdatePreferences({ scriptMode: mode.id })}
                    className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                      preferences.scriptMode === mode.id
                        ? 'bg-[#e6f1f1] font-semibold text-[#0f5c5c]'
                        : 'text-[#52606a] hover:text-[#142028]'
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => onUpdatePreferences({ showPinyin: !preferences.showPinyin })}
                aria-pressed={preferences.showPinyin}
                className={`cursor-pointer rounded-lg border px-2.5 py-1.5 text-xs font-medium whitespace-nowrap ${
                  preferences.showPinyin
                    ? 'border-[#0f5c5c]/40 bg-[#e6f1f1] text-[#0f5c5c]'
                    : 'border-[#e2dfd7] bg-white text-[#52606a]'
                }`}
              >
                Pinyin {preferences.showPinyin ? 'On' : 'Off'}
              </button>

              <button
                type="button"
                onClick={() => onUpdatePreferences({ autoScroll: !preferences.autoScroll })}
                aria-pressed={preferences.autoScroll}
                className={`cursor-pointer rounded-lg border px-2.5 py-1.5 text-xs font-medium whitespace-nowrap ${
                  preferences.autoScroll
                    ? 'border-[#0f5c5c]/40 bg-[#e6f1f1] text-[#0f5c5c]'
                    : 'border-[#e2dfd7] bg-white text-[#52606a]'
                }`}
              >
                Auto-scroll
              </button>
            </div>

            <div className="relative w-full sm:w-56">
              <Search
                className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#839099]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter transcript…"
                aria-label="Filter transcript"
                className="w-full rounded-lg border border-[#e2dfd7] bg-white py-1.5 pr-3 pl-8 text-xs text-[#142028] placeholder:text-[#839099]"
              />
            </div>
          </div>

          {/* Interactive Bilingual Transcript Rows */}
          <section
            aria-label="Interactive Transcript"
            className="divide-y divide-[#efece5] overflow-hidden rounded-xl border border-[#e2dfd7] bg-white"
          >
            {filteredLines.length === 0 ? (
              <div className="p-8 text-center text-sm text-[#52606a]">
                No lines match &ldquo;{searchQuery}&rdquo;.
              </div>
            ) : (
              filteredLines.map((line) => {
                const isActive = line.id === activeLineId;
                const bKey = makeBookmarkKey(track.id, line.id);
                const isBookmarked = bookmarks.includes(bKey);

                return (
                  <div
                    key={line.id}
                    ref={isActive ? activeRowRef : null}
                    data-testid={`transcript-line-${line.id}`}
                    className={`p-4 transition-colors sm:p-5 ${
                      isActive ? 'bg-[#f1f7f7]' : 'bg-white hover:bg-[#fbfaf7]'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      {/* Sentence text area */}
                      <div
                        className="min-w-0 flex-1 space-y-1.5"
                        onClick={() => onSelectLine(line)}
                      >
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[#52606a]">
                          <span className="font-mono tabular-nums font-semibold text-[#142028]">
                            {String(line.order).padStart(2, '0')}
                          </span>
                          {line.speaker && <span>{line.speaker}</span>}
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
                            {formatTimestamp(line.zhStart, true)}–{formatTimestamp(line.zhEnd, true)}
                          </span>
                          {isActive && isLoopingLine && (
                            <span className="font-semibold text-[#0f5c5c]">· Looping</span>
                          )}
                        </div>

                        {/* Simplified Chinese line with clickable words */}
                        {(preferences.scriptMode === 'both' || preferences.scriptMode === 'zh') && (
                          <div className="font-zh text-xl leading-relaxed text-[#142028] sm:text-2xl">
                            {line.tokens.length > 0 ? (
                              line.tokens.map((tok) => {
                                if (tok.isPunctuation) {
                                  return <span key={tok.id}>{tok.simplified}</span>;
                                }
                                const wordSelected = selectedToken?.id === tok.id;
                                return (
                                  <button
                                    key={tok.id}
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      onSelectToken(
                                        tok,
                                        line,
                                        preferences.syncMode === 'tap-to-gloss'
                                      );
                                    }}
                                    className={`inline cursor-pointer rounded px-0.5 transition-colors hover:bg-[#0f5c5c]/12 ${
                                      wordSelected ? 'bg-[#0f5c5c]/16 text-[#0f5c5c]' : ''
                                    }`}
                                    title={`${tok.pinyin} — ${tok.english}`}
                                  >
                                    {toSimplified(tok.simplified)}
                                  </button>
                                );
                              })
                            ) : (
                              <span>{toSimplified(line.simplified)}</span>
                            )}
                          </div>
                        )}

                        {/* Pinyin */}
                        {preferences.showPinyin && line.pinyin && (
                          <p className="text-sm font-medium text-[#0f5c5c]">{line.pinyin}</p>
                        )}

                        {/* English translation */}
                        {(preferences.scriptMode === 'both' || preferences.scriptMode === 'en') && (
                          <p className="text-sm leading-relaxed text-[#3d4b54]">{line.english}</p>
                        )}
                      </div>

                      {/* Dedicated per-sentence controls: [Play] [Stop] [Loop] [Bookmark] */}
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => onPlayLine(line)}
                          aria-label={`Play line ${line.order}`}
                          title="Play sentence"
                          className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-md border border-[#e2dfd7] bg-white text-[#142028] transition-colors hover:border-[#0f5c5c] hover:text-[#0f5c5c]"
                        >
                          <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onStopLine(line)}
                          aria-label={`Stop and reset line ${line.order}`}
                          title="Stop and reset to line start"
                          className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-md border border-[#e2dfd7] bg-white text-[#142028] transition-colors hover:border-[#0f5c5c] hover:text-[#0f5c5c]"
                        >
                          <Square className="h-3 w-3 fill-current" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onLoopLine(line)}
                          aria-label={`Loop line ${line.order}`}
                          aria-pressed={isActive && isLoopingLine}
                          title="Loop this sentence"
                          className={`inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-md border transition-colors ${
                            isActive && isLoopingLine
                              ? 'border-[#0f5c5c] bg-[#e6f1f1] text-[#0f5c5c]'
                              : 'border-[#e2dfd7] bg-white text-[#142028] hover:border-[#0f5c5c] hover:text-[#0f5c5c]'
                          }`}
                        >
                          <Repeat className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleBookmark(line.id)}
                          aria-label={
                            isBookmarked
                              ? `Remove bookmark for line ${line.order}`
                              : `Bookmark line ${line.order}`
                          }
                          aria-pressed={isBookmarked}
                          title={isBookmarked ? 'Bookmarked' : 'Bookmark sentence'}
                          className={`inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-md border transition-colors ${
                            isBookmarked
                              ? 'border-[#0f5c5c] bg-[#e6f1f1] text-[#0f5c5c]'
                              : 'border-[#e2dfd7] bg-white text-[#52606a] hover:border-[#0f5c5c] hover:text-[#0f5c5c]'
                          }`}
                        >
                          {isBookmarked ? (
                            <BookmarkCheck className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : (
                            <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </section>
        </div>

        {/* Right Zone: Sticky Character Inspector */}
        <CharacterInspector
          token={selectedToken}
          lineContext={activeLine}
          isSaved={isSelectedTokenSaved}
          onHearInAudio={onHearInspectorAudio}
          onSpeak={onSpeakText}
          onToggleSave={onToggleSaveInspectorToken}
        />
      </div>
    </main>
  );
}

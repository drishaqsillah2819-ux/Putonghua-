import { useMemo, useRef, useState, type ChangeEvent } from 'react';
import {
  BookmarkX,
  Check,
  Copy,
  Download,
  PenTool,
  Play,
  RotateCcw,
  Search,
  Trash2,
  Upload,
  Volume2,
  X,
} from 'lucide-react';
import type {
  BookmarkKey,
  CharacterCard,
  CharacterMasteryState,
  MasteryStatus,
  SrsState,
  Track,
  VocabItem,
} from '../types/studio';
import { deduplicateVocab, formatTimestamp, parseBookmarkKey } from '../utils/studioMath';
import { ToneText } from './ToneText';

type SavedSubTab = 'characters' | 'sentences' | 'backup';
type StatusFilter = 'all' | 'weak' | 'due' | 'mastered';

interface SavedViewProps {
  characterCards: CharacterCard[];
  characterMastery: Record<string, CharacterMasteryState>;
  bookmarks: BookmarkKey[];
  savedVocabItems: VocabItem[];
  tracks: Track[];
  srs: Record<string, SrsState>;
  onJumpToLine: (trackId: string, lineId: string, zhStart: number) => void;
  onGoToStrokes: (char: string) => void;
  onRemoveBookmark: (key: BookmarkKey) => void;
  onRemoveSavedVocab: (vocabId: string) => void;
  onRateSrs: (cardKey: string, rating: 'again' | 'good' | 'easy') => void;
  onSpeak: (text: string) => void;
  onExportJson: () => void;
  onImportJson: (file: File) => Promise<void>;
  onClearAll: () => void;
  onOpenUpload: () => void;
}

export function SavedView({
  characterCards,
  characterMastery,
  bookmarks,
  savedVocabItems,
  tracks,
  srs,
  onJumpToLine,
  onGoToStrokes,
  onRemoveBookmark,
  onRemoveSavedVocab,
  onRateSrs,
  onSpeak,
  onExportJson,
  onImportJson,
  onClearAll,
  onOpenUpload,
}: SavedViewProps) {
  const [subTab, setSubTab] = useState<SavedSubTab>('characters');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedChar, setSelectedChar] = useState<string | null>(null);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [reviewIdx, setReviewIdx] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [copied, setCopied] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [importStatus, setImportStatus] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const uniqueVocab = deduplicateVocab(savedVocabItems);

  const resolvedBookmarks = bookmarks
    .map((key) => {
      const parsed = parseBookmarkKey(key);
      if (!parsed) return null;
      const track = tracks.find((t) => t.id === parsed.trackId);
      const line = track?.lines.find((l) => l.id === parsed.lineId);
      if (!track || !line) return null;
      return { key, track, line };
    })
    .filter((entry): entry is NonNullable<typeof entry> => entry !== null);

  const weakCount = useMemo(
    () => characterCards.filter((c) => (characterMastery[c.char]?.status ?? 'new') === 'weak').length,
    [characterCards, characterMastery]
  );

  const filteredChars = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return characterCards.filter((c) => {
      const status: MasteryStatus = characterMastery[c.char]?.status ?? 'new';
      if (statusFilter !== 'all' && status !== statusFilter) return false;
      if (q) {
        const hit =
          c.char.includes(q) ||
          c.pinyin.toLowerCase().includes(q) ||
          c.meaning.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [characterCards, characterMastery, statusFilter, searchQuery]);

  const activeCharCard = useMemo(
    () => characterCards.find((c) => c.char === selectedChar) ?? null,
    [characterCards, selectedChar]
  );

  const reviewCards = [
    ...uniqueVocab.map((v) => ({
      key: `vocab:${v.id}`,
      hanzi: v.simplified,
      pinyin: v.pinyin,
      english: v.english,
      trackId: v.trackId,
      lineId: v.lineId,
      zhStart: v.zhStart,
    })),
    ...resolvedBookmarks.map((b) => ({
      key: `line:${b.key}`,
      hanzi: b.line.simplified,
      pinyin: b.line.pinyin,
      english: b.line.english,
      trackId: b.track.id,
      lineId: b.line.id,
      zhStart: b.line.zhStart,
    })),
  ];

  const activeSrsCard = reviewCards[reviewIdx] ?? null;

  const handleCopyList = async () => {
    const lines = [
      ...characterCards.map((c) => `${c.char}\t${c.pinyin}\t${c.meaning}`),
      ...resolvedBookmarks.map((b) => `${b.line.simplified}\t${b.line.pinyin}\t${b.line.english}`),
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleImportChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      await onImportJson(file);
      setImportStatus('Backup imported and normalized to Simplified Chinese.');
    } catch {
      setImportStatus('Invalid JSON backup file.');
    }
    e.target.value = '';
  };

  const statusLabel = (status: MasteryStatus) => {
    if (status === 'weak') return 'Weak';
    if (status === 'due') return 'Due';
    if (status === 'mastered') return 'Mastered';
    return 'Not tested yet';
  };

  const formatDue = (key: string) => {
    const state = srs[key];
    if (!state) return 'New';
    const due = new Date(state.dueAt).getTime();
    const diffDays = Math.ceil((due - Date.now()) / (24 * 60 * 60 * 1000));
    if (diffDays <= 0) return 'Due today';
    return `In ${diffDays}d`;
  };

  return (
    <main className="mx-auto max-w-[1440px] space-y-5 px-4 py-6 sm:px-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#142028]">Library &amp; Saved</h1>
          <p className="mt-1 text-sm text-[#52606a] tabular-nums">
            {characterCards.length} {characterCards.length === 1 ? 'character' : 'characters'} · {weakCount} weak · {resolvedBookmarks.length} {resolvedBookmarks.length === 1 ? 'sentence' : 'sentences'} · Tap any character to hear it
          </p>
        </div>

        {/* Sub-tab switch: Characters | Sentences | Backup */}
        <div role="group" aria-label="Saved library tabs" className="flex items-center gap-1 rounded-xl border border-[#e2dfd7] bg-[#efece5] p-1">
          {(
            [
              { id: 'characters', label: `Characters (${characterCards.length})` },
              { id: 'sentences', label: `Sentences (${resolvedBookmarks.length})` },
              { id: 'backup', label: 'Backup' },
            ] as Array<{ id: SavedSubTab; label: string }>
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                subTab === t.id
                  ? 'bg-[#0f5c5c] text-white'
                  : 'text-[#52606a] hover:text-[#142028]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* CHARACTERS GRID TAB (Screenshot 6) */}
      {subTab === 'characters' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative w-full sm:w-80">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#839099]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search character, pinyin, or meaning…"
                aria-label="Search characters"
                className="w-full rounded-lg border border-[#e2dfd7] bg-white py-2 pr-3 pl-9 text-sm text-[#142028]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(['all', 'weak', 'due', 'mastered'] as StatusFilter[]).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-semibold capitalize transition-colors ${
                    statusFilter === st
                      ? 'border-[#0f5c5c] bg-[#0f5c5c] text-white'
                      : 'border-[#e2dfd7] bg-white text-[#52606a] hover:text-[#142028]'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          {characterCards.length === 0 ? (
            <div className="rounded-xl border border-[#e2dfd7] bg-white p-10 text-center">
              <p className="text-sm font-semibold text-[#142028]">Your character library is empty</p>
              <p className="mx-auto mt-1.5 max-w-md text-xs text-[#52606a]">
                Upload Simplified Chinese &amp; English lessons with transcripts, or add characters in Cards, and they will populate this searchable grid automatically.
              </p>
              <button
                type="button"
                onClick={onOpenUpload}
                className="mt-5 inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg bg-[#0f5c5c] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0b4747]"
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Upload Audio &amp; Transcript</span>
              </button>
            </div>
          ) : (
            <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
              {/* Responsive square character tiles grid */}
              <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6">
                {filteredChars.map((c) => {
                  const isSelected = activeCharCard?.char === c.char;
                  const status = characterMastery[c.char]?.status ?? 'new';
                  return (
                    <button
                      key={c.char}
                      type="button"
                      onClick={() => {
                        setSelectedChar(c.char);
                        onSpeak(c.char);
                      }}
                      className={`relative flex cursor-pointer flex-col items-center justify-center rounded-xl border p-3 text-center transition-colors ${
                        isSelected
                          ? 'border-[#0f5c5c] bg-[#e6f1f1]'
                          : status === 'weak'
                            ? 'border-[#9f1d1d]/40 bg-[#fceeee]/50 hover:border-[#9f1d1d]'
                            : 'border-[#e2dfd7] bg-white hover:border-[#0f5c5c]/50'
                      }`}
                    >
                      <Volume2
                        className="absolute top-2 right-2 h-3 w-3 text-[#9aa5ac]"
                        aria-hidden="true"
                      />
                      <span className="font-zh text-3xl font-semibold text-[#142028]">{c.char}</span>
                      <span className="mt-1 text-xs font-semibold text-[#a14908]">{c.pinyin || '—'}</span>
                      <span className="mt-0.5 w-full truncate text-[11px] text-[#52606a]">
                        {c.meaning}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Detail drawer card (matching Screenshot 6 bottom detail panel) */}
              <aside className="rounded-xl border border-[#e2dfd7] bg-white p-5 lg:sticky lg:top-[84px] lg:self-start">
                {!activeCharCard ? (
                  <p className="text-sm text-[#52606a]">
                    Tap any character tile to hear it and inspect its parts, memory trick, and common words.
                  </p>
                ) : (
                  <div className="space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <button
                          type="button"
                          onClick={() => onSpeak(activeCharCard.char)}
                          className="relative flex h-16 w-16 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[#e2dfd7] bg-[#fbfaf7] hover:border-[#0f5c5c]/50"
                        >
                          <span className="font-zh text-4xl font-semibold text-[#142028]">
                            {activeCharCard.char}
                          </span>
                        </button>
                        <div>
                          <p className="text-sm font-semibold text-[#a14908]">
                            {activeCharCard.pinyin}
                          </p>
                          <p className="text-sm font-semibold text-[#142028]">
                            {activeCharCard.meaning}
                          </p>
                          <p className="mt-0.5 text-xs text-[#52606a]">
                            {statusLabel(characterMastery[activeCharCard.char]?.status ?? 'new')}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedChar(null)}
                        aria-label="Close character detail"
                        className="cursor-pointer rounded-md p-1 text-[#52606a] hover:bg-[#f6f5f0]"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="border-t border-[#efece5] pt-3">
                      <p className="text-xs font-semibold text-[#52606a]">Parts</p>
                      <p className="mt-1 font-zh text-xs leading-relaxed text-[#142028]">
                        {activeCharCard.parts}
                      </p>
                    </div>

                    <div className="border-t border-[#efece5] pt-3">
                      <p className="text-xs font-semibold text-[#a14908]">
                        Memory trick (not history)
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-[#3d4b54]">
                        {activeCharCard.memoryTrick}
                      </p>
                    </div>

                    {activeCharCard.commonWords.length > 0 && (
                      <div className="grid grid-cols-2 gap-2 border-t border-[#efece5] pt-3">
                        {activeCharCard.commonWords.map((w, idx) => (
                          <button
                            key={`${w.zh}-${idx}`}
                            type="button"
                            onClick={() => onSpeak(w.zh)}
                            className="flex cursor-pointer items-center justify-between gap-1 rounded-lg border border-[#e2dfd7] bg-[#fbfaf7] px-2.5 py-2 text-left hover:border-[#0f5c5c]/40"
                          >
                            <div className="min-w-0">
                              <p className="font-zh text-sm font-semibold text-[#142028]">{w.zh}</p>
                              <p className="truncate text-[11px] text-[#52606a]">{w.pinyin}</p>
                            </div>
                            <Volume2 className="h-3 w-3 shrink-0 text-[#839099]" />
                          </button>
                        ))}
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => onGoToStrokes(activeCharCard.char)}
                      className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-[#0f5c5c] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0b4747]"
                    >
                      <PenTool className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Practice strokes</span>
                    </button>
                  </div>
                )}
              </aside>
            </div>
          )}
        </div>
      )}

      {/* SENTENCES & SRS TAB */}
      {subTab === 'sentences' && (
        <div className="space-y-5">
          {reviewCards.length > 0 && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setReviewOpen((v) => !v);
                  setReviewIdx(0);
                  setRevealed(false);
                }}
                className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg bg-[#0f5c5c] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0b4747]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{reviewOpen ? 'Exit SRS Review' : 'Start SRS Review'}</span>
              </button>
            </div>
          )}

          {reviewOpen && activeSrsCard && (
            <section className="rounded-xl border border-[#0f5c5c]/40 bg-white p-6 text-center sm:p-10">
              <p className="text-xs text-[#52606a] tabular-nums">
                Card {reviewIdx + 1} of {reviewCards.length} · {formatDue(activeSrsCard.key)}
              </p>
              <p className="font-zh mt-4 text-3xl font-bold text-[#142028]">{activeSrsCard.hanzi}</p>
              {!revealed ? (
                <button
                  type="button"
                  onClick={() => setRevealed(true)}
                  className="mt-6 min-h-[44px] cursor-pointer rounded-lg bg-[#0f5c5c] px-6 py-2.5 text-sm font-semibold text-white"
                >
                  Show Answer
                </button>
              ) : (
                <div className="mt-5 space-y-4">
                  <p className="text-base font-semibold text-[#0f5c5c]">{activeSrsCard.pinyin}</p>
                  <p className="text-base text-[#142028]">{activeSrsCard.english}</p>
                  <div className="flex justify-center gap-2.5">
                    {(['again', 'good', 'easy'] as const).map((rating) => (
                      <button
                        key={rating}
                        type="button"
                        onClick={() => {
                          onRateSrs(activeSrsCard.key, rating);
                          setRevealed(false);
                          setReviewIdx((i) => (i + 1) % reviewCards.length);
                        }}
                        className="cursor-pointer rounded-lg border border-[#e2dfd7] bg-[#f6f5f0] px-4 py-2 text-sm font-semibold capitalize text-[#142028] hover:border-[#0f5c5c]"
                      >
                        {rating}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </section>
          )}

          <div className="grid gap-6 lg:grid-cols-2">
            <section className="space-y-3">
              <h2 className="text-base font-semibold text-[#142028]">Bookmarked Sentences</h2>
              {resolvedBookmarks.length === 0 ? (
                <div className="rounded-xl border border-[#e2dfd7] bg-white p-6 text-sm text-[#52606a]">
                  No sentences bookmarked yet.
                </div>
              ) : (
                <div className="divide-y divide-[#efece5] overflow-hidden rounded-xl border border-[#e2dfd7] bg-white">
                  {resolvedBookmarks.map(({ key, track, line }) => (
                    <div key={key} className="p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-xs text-[#52606a]">
                            {track.title} ·{' '}
                            <span className="font-mono tabular-nums">{formatTimestamp(line.zhStart, true)}</span>
                          </p>
                          <p className="font-zh mt-1.5 text-lg font-medium text-[#142028]">
                            {line.simplified}
                          </p>
                          <p className="mt-0.5 text-xs font-medium text-[#0f5c5c]">{line.pinyin}</p>
                          <p className="mt-0.5 text-xs text-[#52606a]">{line.english}</p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => onJumpToLine(track.id, line.id, line.zhStart)}
                            aria-label="Jump to audio"
                            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-[#e2dfd7] bg-[#f6f5f0] text-[#0f5c5c]"
                          >
                            <Play className="h-3.5 w-3.5 fill-current" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onRemoveBookmark(key)}
                            aria-label="Remove bookmark"
                            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-[#e2dfd7] text-[#52606a] hover:text-[#9f1d1d]"
                          >
                            <BookmarkX className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="space-y-3">
              <h2 className="text-base font-semibold text-[#142028]">Saved Vocabulary</h2>
              {uniqueVocab.length === 0 ? (
                <div className="rounded-xl border border-[#e2dfd7] bg-white p-6 text-sm text-[#52606a]">
                  No saved words yet.
                </div>
              ) : (
                <div className="divide-y divide-[#efece5] overflow-hidden rounded-xl border border-[#e2dfd7] bg-white">
                  {uniqueVocab.map((item) => (
                    <div key={item.id} className="p-4 flex items-start justify-between gap-3">
                      <div>
                        <ToneText
                          simplified={item.simplified}
                          tones={item.tones}
                          className="text-xl font-bold"
                        />
                        <p className="text-xs font-medium text-[#0f5c5c]">{item.pinyin}</p>
                        <p className="text-sm text-[#142028]">{item.english}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemoveSavedVocab(item.id)}
                        aria-label={`Remove ${item.simplified}`}
                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-[#e2dfd7] text-[#52606a] hover:text-[#9f1d1d]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      )}

      {/* BACKUP TAB */}
      {subTab === 'backup' && (
        <section className="max-w-xl space-y-4 rounded-xl border border-[#e2dfd7] bg-white p-6">
          <h2 className="text-base font-semibold text-[#142028]">Local Backup &amp; Export</h2>
          <p className="text-sm leading-relaxed text-[#52606a]">
            Everything in Putonghua (普通话) lives strictly in your browser storage. Export a JSON snapshot anytime, or import a previous backup—any Traditional characters are automatically converted to modern Simplified Chinese.
          </p>

          <div className="flex flex-wrap items-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={handleCopyList}
              className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#e2dfd7] bg-[#f6f5f0] px-4 py-2 text-xs font-semibold text-[#142028] hover:bg-[#efece5]"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-[#0f5c5c]" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copied ? 'Copied' : 'Copy Review List'}</span>
            </button>
            <button
              type="button"
              onClick={onExportJson}
              className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg bg-[#0f5c5c] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0b4747]"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Export JSON</span>
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#e2dfd7] bg-white px-4 py-2 text-xs font-semibold text-[#142028] hover:bg-[#f6f5f0]"
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Import JSON</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              className="sr-only"
              onChange={handleImportChange}
            />
          </div>

          {importStatus && (
            <p className="rounded-lg border border-[#0f5c5c]/30 bg-[#e6f1f1] px-3 py-2 text-xs font-medium text-[#0f5c5c]">
              {importStatus}
            </p>
          )}

          <div className="border-t border-[#efece5] pt-4">
            {!confirmClear ? (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#9f1d1d]/30 bg-white px-3.5 py-2 text-xs font-semibold text-[#9f1d1d] hover:bg-[#fceeee]"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Clear All Local Data</span>
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onClearAll();
                    setConfirmClear(false);
                  }}
                  className="cursor-pointer rounded-lg bg-[#9f1d1d] px-4 py-2 text-xs font-semibold text-white"
                >
                  Confirm Clear All
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="cursor-pointer rounded-lg border border-[#e2dfd7] px-3 py-2 text-xs font-medium text-[#142028]"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </section>
      )}
    </main>
  );
}

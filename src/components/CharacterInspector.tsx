import { AlertTriangle, Bookmark, BookmarkCheck, Play, Volume2 } from 'lucide-react';
import type { WordToken } from '../types/studio';
import { getCharBreakdown } from '../utils/charDictionary';
import { getHskLabel, getToneMeta } from '../utils/studioMath';
import { toSimplified } from '../utils/t2s';
import { ToneText } from './ToneText';

interface CharacterInspectorProps {
  token: WordToken | null;
  lineContext?: {
    simplified: string;
    pinyin: string;
    english: string;
    grammarNote?: string;
  } | null;
  isSaved: boolean;
  onHearInAudio: () => void;
  onSpeak: (text: string) => void;
  onToggleSave: () => void;
}

export function CharacterInspector({
  token,
  lineContext,
  isSaved,
  onHearInAudio,
  onSpeak,
  onToggleSave,
}: CharacterInspectorProps) {
  if (!token) {
    return (
      <aside
        aria-label="Character Inspector"
        className="rounded-xl border border-[#e2dfd7] bg-white p-5 lg:sticky lg:top-[84px]"
      >
        <h2 className="text-sm font-semibold text-[#142028]">Character Inspector</h2>
        <p className="mt-2 text-sm leading-relaxed text-[#52606a]">
          Tap any Chinese word in the transcript to inspect tone-colored Simplified characters, radicals, stroke counts, measure words, and tone sandhi rules.
        </p>
      </aside>
    );
  }

  const cleanSimplified = toSimplified(token.simplified);
  const breakdown = getCharBreakdown(cleanSimplified, token.pinyin, token.tones);

  return (
    <aside
      aria-label="Character Inspector"
      className="rounded-xl border border-[#e2dfd7] bg-white p-5 lg:sticky lg:top-[84px]"
    >
      <div className="flex items-start justify-between gap-2 border-b border-[#efece5] pb-3">
        <div>
          <p className="text-xs font-medium text-[#52606a]">
            {token.category} · {getHskLabel(token.hskLevel)}
          </p>
          <div className="mt-1 flex items-baseline gap-2.5">
            <ToneText
              simplified={cleanSimplified}
              tones={token.tones}
              className="text-3xl font-bold tracking-tight"
            />
          </div>
          <p className="mt-1 text-sm font-medium text-[#0f5c5c]">{token.pinyin}</p>
          <p className="mt-0.5 text-sm font-semibold text-[#142028]">{token.english}</p>
        </div>
      </div>

      {/* Action buttons */}
      <div className="mt-3.5 grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={onHearInAudio}
          className="inline-flex min-h-[38px] cursor-pointer items-center justify-center gap-1 rounded-lg bg-[#0f5c5c] px-2 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#0b4747]"
        >
          <Play className="h-3.5 w-3.5 shrink-0 fill-current" aria-hidden="true" />
          <span className="truncate">Audio</span>
        </button>
        <button
          type="button"
          onClick={() => onSpeak(cleanSimplified)}
          className="inline-flex min-h-[38px] cursor-pointer items-center justify-center gap-1 rounded-lg border border-[#e2dfd7] bg-[#f6f5f0] px-2 py-1.5 text-xs font-semibold text-[#142028] transition-colors hover:bg-[#efece5]"
        >
          <Volume2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="truncate">Speak</span>
        </button>
        <button
          type="button"
          onClick={onToggleSave}
          className={`inline-flex min-h-[38px] cursor-pointer items-center justify-center gap-1 rounded-lg border px-2 py-1.5 text-xs font-semibold transition-colors ${
            isSaved
              ? 'border-[#0f5c5c]/40 bg-[#e6f1f1] text-[#0f5c5c]'
              : 'border-[#e2dfd7] bg-white text-[#142028] hover:bg-[#f6f5f0]'
          }`}
        >
          {isSaved ? (
            <BookmarkCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          ) : (
            <Bookmark className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          )}
          <span className="truncate">{isSaved ? 'Saved' : 'Save'}</span>
        </button>
      </div>

      {/* Tone Sandhi warning block */}
      {token.sandhi && token.sandhi.length > 0 && (
        <div className="mt-4 rounded-lg border border-[#a14908]/30 bg-[#fcf3e8] p-3">
          {token.sandhi.map((note, idx) => (
            <div key={idx} className={idx > 0 ? 'mt-2 border-t border-[#a14908]/20 pt-2' : ''}>
              <p className="flex items-center gap-1.5 text-xs font-semibold text-[#853b05]">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{note.title}</span>
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#5c300f]">
                <span className="font-zh font-semibold">{toSimplified(note.written)}</span> → spoken as{' '}
                <strong>{note.spoken}</strong>. {note.explanation}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Measure word / grammar note */}
      {(token.measureWord || token.grammarNote || lineContext?.grammarNote) && (
        <div className="mt-4 space-y-2 border-t border-[#efece5] pt-3.5 text-xs leading-relaxed text-[#52606a]">
          {token.measureWord && (
            <p>
              <span className="font-semibold text-[#142028]">Measure word:</span>{' '}
              <span className="font-zh">{toSimplified(token.measureWord)}</span>
            </p>
          )}
          {token.grammarNote && (
            <p>
              <span className="font-semibold text-[#142028]">Usage note:</span> {token.grammarNote}
            </p>
          )}
          {!token.grammarNote && lineContext?.grammarNote && (
            <p>
              <span className="font-semibold text-[#142028]">Sentence note:</span> {lineContext.grammarNote}
            </p>
          )}
        </div>
      )}

      {/* Character-by-character tone-color, radical & stroke breakdown */}
      <div className="mt-4 border-t border-[#efece5] pt-3.5">
        <p className="mb-2 text-xs font-semibold text-[#142028]">Character Breakdown</p>
        <div className="space-y-2">
          {breakdown.map((ch, idx) => {
            const toneMeta = getToneMeta(ch.tone);
            return (
              <div
                key={`${ch.char}-${idx}`}
                className="flex items-start justify-between gap-3 rounded-lg border border-[#efece5] bg-[#fbfaf7] p-2.5"
              >
                <div className="flex items-start gap-2.5">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-md border ${toneMeta.borderClass} ${toneMeta.bgClass} ${toneMeta.textClass} font-zh text-xl font-semibold`}
                  >
                    {ch.char}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-baseline gap-1.5">
                      <span className={`text-xs font-semibold ${toneMeta.textClass}`}>{ch.pinyin}</span>
                      <span aria-hidden="true" className="text-[#9aa5ac]">·</span>
                      <span className="text-[11px] font-medium text-[#52606a]">{toneMeta.label}</span>
                    </div>
                    <p className="mt-0.5 text-xs text-[#142028]">{ch.meaning}</p>
                    <p className="mt-0.5 text-[11px] text-[#52606a]">
                      Radical <span className="font-zh font-semibold text-[#142028]">{ch.radical}</span> ({ch.radicalMeaning}) ·{' '}
                      <span className="tabular-nums">
                        {ch.strokes} {ch.strokes === 1 ? 'stroke' : 'strokes'}
                      </span>
                    </p>
                    {ch.parts && (
                      <p className="mt-0.5 text-[11px] text-[#52606a]">Parts: {ch.parts}</p>
                    )}
                    {ch.memoryTrick && (
                      <p className="mt-0.5 text-[11px] text-[#853b05]">Tip: {ch.memoryTrick}</p>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Tone color legend */}
      <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-[#efece5] pt-3 text-[11px] font-medium">
        <span className="text-[#0f5c5c]">T1 flat</span>
        <span className="text-[#a14908]">T2 rising</span>
        <span className="text-[#1e40af]">T3 dipping</span>
        <span className="text-[#9f1d1d]">T4 falling</span>
        <span className="text-[#52606a]">T5 neutral</span>
      </div>
    </aside>
  );
}

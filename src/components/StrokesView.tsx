import { useEffect, useRef, useState } from 'react';
import HanziWriter from 'hanzi-writer';
import { Lightbulb, Play, RotateCcw, Upload, Volume2 } from 'lucide-react';
import type { CharacterCard } from '../types/studio';

type StrokeMode = 'animate' | 'trace' | 'memory';

interface StrokesViewProps {
  cards: CharacterCard[];
  initialChar?: string | null;
  onSpeak: (text: string) => void;
  onOpenUpload: () => void;
}

export function StrokesView({
  cards,
  initialChar,
  onSpeak,
  onOpenUpload,
}: StrokesViewProps) {
  const [selectedChar, setSelectedChar] = useState<string>(
    initialChar && cards.some((c) => c.char === initialChar)
      ? initialChar
      : cards[0]?.char ?? ''
  );
  const [mode, setMode] = useState<StrokeMode>('animate');
  const [resetNonce, setResetNonce] = useState(0);
  const [statusMessage, setStatusMessage] = useState('');
  const [loadFailed, setLoadFailed] = useState(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const writerRef = useRef<HanziWriter | null>(null);

  useEffect(() => {
    if (initialChar && cards.some((c) => c.char === initialChar)) {
      setSelectedChar(initialChar);
    } else if (!cards.some((c) => c.char === selectedChar)) {
      setSelectedChar(cards[0]?.char ?? '');
    }
  }, [initialChar, cards, selectedChar]);

  const activeIndex = Math.max(
    0,
    cards.findIndex((c) => c.char === selectedChar)
  );
  const activeCard = cards[activeIndex] ?? null;

  useEffect(() => {
    const host = stageRef.current;
    if (!host || !activeCard) return;

    host.innerHTML = '';
    setLoadFailed(false);
    setStatusMessage(
      mode === 'animate'
        ? 'Playing stroke-by-stroke animation…'
        : mode === 'trace'
          ? 'Trace over the outline in the correct stroke order.'
          : 'Write the character from memory on the grid.'
    );

    const size = Math.min(300, Math.max(240, host.clientWidth || 280));

    try {
      const writer = HanziWriter.create(host, activeCard.char, {
        width: size,
        height: size,
        padding: 18,
        showOutline: mode !== 'memory',
        showCharacter: false,
        strokeAnimationSpeed: 1.15,
        delayBetweenStrokes: 260,
        strokeColor: '#142028',
        outlineColor: '#d1cdc3',
        radicalColor: '#b94a3a',
        highlightColor: '#0f5c5c',
        drawingColor: '#0f5c5c',
        drawingWidth: 16,
        showHintAfterMisses: 2,
        onLoadCharDataError: () => {
          setLoadFailed(true);
          setStatusMessage('Stroke data requires internet the first time this character is viewed.');
        },
      });
      writerRef.current = writer;

      if (mode === 'animate') {
        writer.animateCharacter({
          onComplete: () => {
            setStatusMessage('Animation finished. Switch to Trace to practice writing it.');
          },
        });
      } else {
        writer.quiz({
          onMistake: () => {
            setStatusMessage('Try the next stroke in order—tap Show hint if needed.');
          },
          onCorrectStroke: (data) => {
            setStatusMessage(`Stroke ${data.strokeNum + 1} correct.`);
          },
          onComplete: (summary) => {
            setStatusMessage(
              `Completed ${activeCard.char} with ${summary.totalMistakes} mistake${summary.totalMistakes === 1 ? '' : 's'}.`
            );
          },
        });
      }
    } catch {
      setLoadFailed(true);
      setStatusMessage('Could not initialize stroke writer.');
    }

    return () => {
      writerRef.current = null;
      host.innerHTML = '';
    };
  }, [activeCard?.char, mode, resetNonce]);

  if (cards.length === 0 || !activeCard) {
    return (
      <main className="mx-auto max-w-[760px] px-4 py-10 sm:px-6">
        <div className="rounded-xl border border-[#e2dfd7] bg-white p-8 text-center sm:p-12">
          <p className="font-zh text-4xl font-semibold text-[#0f5c5c]/30">笔</p>
          <h1 className="mt-3 text-xl font-bold tracking-tight text-[#142028]">
            No characters ready for stroke practice
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#52606a]">
            Upload a Mandarin &amp; English lesson with its transcript—every unique Simplified Chinese character will appear here for Animate, Trace, and Memory writing practice.
          </p>
          <button
            type="button"
            onClick={onOpenUpload}
            className="mt-6 inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-lg bg-[#0f5c5c] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0b4747]"
          >
            <Upload className="h-4 w-4" aria-hidden="true" />
            <span>Upload Audio &amp; Transcript</span>
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-[680px] space-y-5 px-4 py-6 sm:px-6">
      {/* Header row */}
      <div className="space-y-2">
        <p className="text-xs font-semibold text-[#0f5c5c]">Stroke practice</p>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-[#142028] tabular-nums">
              {activeIndex + 1} of {cards.length} ·{' '}
              <span className="font-zh">{activeCard.char}</span>
            </h1>
            <button
              type="button"
              onClick={() => onSpeak(activeCard.char)}
              aria-label={`Hear ${activeCard.char}`}
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-[#0f5c5c]/30 bg-[#e6f1f1] text-[#0f5c5c] hover:bg-[#d7e8e8]"
            >
              <Volume2 className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="button"
            onClick={() => onSpeak(activeCard.char)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#0f5c5c]/30 bg-[#e6f1f1] px-3 py-1.5 text-xs font-semibold text-[#0f5c5c] hover:bg-[#d7e8e8]"
          >
            <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Tap to listen</span>
          </button>
          <div className="text-sm">
            <span className="font-semibold text-[#a14908]">{activeCard.pinyin}</span>
            <span className="mx-1.5 text-[#9aa5ac]">·</span>
            <span className="text-[#52606a]">{activeCard.meaning}</span>
          </div>
        </div>
      </div>

      {/* Horizontal scrollable character selector strip */}
      <div className="studio-scroll flex gap-2 overflow-x-auto pb-1">
        {cards.map((c) => {
          const isSelected = c.char === activeCard.char;
          return (
            <button
              key={c.char}
              type="button"
              onClick={() => setSelectedChar(c.char)}
              className={`flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-xl border font-zh text-xl font-semibold transition-colors ${
                isSelected
                  ? 'border-[#0f5c5c] bg-[#e6f1f1] text-[#0f5c5c]'
                  : 'border-[#e2dfd7] bg-white text-[#52606a] hover:border-[#0f5c5c]/40 hover:text-[#142028]'
              }`}
            >
              {c.char}
            </button>
          );
        })}
      </div>

      {/* Segmented mode selector: 1. Animate | 2. Trace | 3. Memory */}
      <div
        role="group"
        aria-label="Stroke practice mode"
        className="grid grid-cols-3 gap-1 rounded-xl border border-[#e2dfd7] bg-[#efece5] p-1"
      >
        {(
          [
            { id: 'animate', label: '1. Animate' },
            { id: 'trace', label: '2. Trace' },
            { id: 'memory', label: '3. Memory' },
          ] as Array<{ id: StrokeMode; label: string }>
        ).map((tab) => {
          const active = mode === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setMode(tab.id)}
              aria-pressed={active}
              className={`min-h-[40px] cursor-pointer rounded-lg px-2 py-2 text-xs font-semibold transition-colors sm:text-sm ${
                active
                  ? 'bg-[#0f5c5c] text-white shadow-xs'
                  : 'text-[#52606a] hover:text-[#142028]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* 米字格 Writing Canvas Card */}
      <section className="flex flex-col items-center rounded-2xl border border-[#e2dfd7] bg-white p-5 sm:p-7">
        <div
          className="relative flex items-center justify-center overflow-hidden rounded-xl border border-[#e2dfd7] bg-[#fbfaf7]"
          style={{ width: 300, height: 300, maxWidth: '100%' }}
        >
          {/* Traditional 米字格 SVG background grid */}
          <svg
            viewBox="0 0 300 300"
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full"
          >
            <line x1="150" y1="0" x2="150" y2="300" stroke="#e2dfd7" strokeWidth="1.5" strokeDasharray="6 6" />
            <line x1="0" y1="150" x2="300" y2="150" stroke="#e2dfd7" strokeWidth="1.5" strokeDasharray="6 6" />
            <line x1="0" y1="0" x2="300" y2="300" stroke="#efece5" strokeWidth="1.5" strokeDasharray="6 6" />
            <line x1="300" y1="0" x2="0" y2="300" stroke="#efece5" strokeWidth="1.5" strokeDasharray="6 6" />
          </svg>

          {loadFailed ? (
            <div className="relative z-10 flex flex-col items-center justify-center p-6 text-center">
              <span className="font-zh text-8xl font-semibold text-[#142028]/25">{activeCard.char}</span>
              <p className="mt-2 text-xs text-[#52606a]">Offline fallback preview</p>
            </div>
          ) : (
            <div ref={stageRef} className="relative z-10 flex items-center justify-center touch-none" />
          )}
        </div>

        <p className="mt-4 text-center text-xs text-[#52606a]">{statusMessage}</p>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          {mode === 'animate' ? (
            <button
              type="button"
              onClick={() => {
                setStatusMessage('Replaying animation…');
                writerRef.current?.animateCharacter({
                  onComplete: () =>
                    setStatusMessage('Animation finished. Switch to Trace to practice writing it.'),
                });
              }}
              className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg bg-[#0f5c5c] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0b4747]"
            >
              <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              <span>Replay Animation</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => writerRef.current?.showOutline()}
                className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#e2dfd7] bg-[#f6f5f0] px-3.5 py-2 text-xs font-semibold text-[#142028] hover:bg-[#efece5]"
              >
                <Lightbulb className="h-3.5 w-3.5 text-[#a14908]" aria-hidden="true" />
                <span>Show Hint</span>
              </button>
              <button
                type="button"
                onClick={() => setResetNonce((n) => n + 1)}
                className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#e2dfd7] bg-white px-3.5 py-2 text-xs font-semibold text-[#142028] hover:bg-[#f6f5f0]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reset Grid</span>
              </button>
            </>
          )}
        </div>
      </section>
    </main>
  );
}

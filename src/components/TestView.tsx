import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Play,
  RotateCcw,
  Upload,
  Volume2,
  XCircle,
} from 'lucide-react';
import type {
  CharacterCard,
  CharacterMasteryState,
  EchoPauseSeconds,
  MasteryStatus,
  QuizKind,
  Track,
  TranscriptLine,
} from '../types/studio';
import { generateQuizQuestions } from '../utils/studioMath';

type TestTab = 'recall' | 'listening' | 'reading' | 'shadowing';
type ScopeMode = 'lesson' | 'book';

interface TestViewProps {
  cards: CharacterCard[];
  mastery: Record<string, CharacterMasteryState>;
  tracks: Track[];
  activeBookId: string;
  activeLessonId: string;
  echoPauseSeconds: EchoPauseSeconds;
  practiceStats: {
    listeningAnswered: number;
    listeningCorrect: number;
    readingAnswered: number;
    readingCorrect: number;
    shadowingCompleted: number;
    recallTried: number;
    recallMastered: number;
  };
  onRateCharacter: (char: string, outcome: Exclude<MasteryStatus, 'new'>) => void;
  onPlaySnippet: (trackId: string, line: TranscriptLine) => void;
  onSpeak: (text: string) => void;
  onRecordAnswer: (kind: QuizKind, correct: boolean) => void;
  onCompleteShadowCard: () => void;
  onOpenUpload: () => void;
}

export function TestView({
  cards,
  mastery,
  tracks,
  activeBookId,
  activeLessonId,
  echoPauseSeconds,
  practiceStats,
  onRateCharacter,
  onPlaySnippet,
  onSpeak,
  onRecordAnswer,
  onCompleteShadowCard,
  onOpenUpload,
}: TestViewProps) {
  const [tab, setTab] = useState<TestTab>('recall');
  const [scope, setScope] = useState<ScopeMode>('lesson');
  const [quizSeed, setQuizSeed] = useState(11);
  const [questionIdx, setQuestionIdx] = useState(0);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);

  // Recall test state (Screenshot 3: Step 4 of 5 · Test · Part A: Recall)
  const [recallIdx, setRecallIdx] = useState(0);
  const [recallRevealed, setRecallRevealed] = useState(false);

  // Shadowing deck state
  const [shadowIdx, setShadowIdx] = useState(0);
  const [showHanzi, setShowHanzi] = useState(true);
  const [showPinyin, setShowPinyin] = useState(false);
  const [showEnglish, setShowEnglish] = useState(false);
  const [shadowPause, setShadowPause] = useState<EchoPauseSeconds>(echoPauseSeconds);
  const [pauseRemaining, setPauseRemaining] = useState<number | null>(null);
  const pauseTimerRef = useRef<number | null>(null);

  const scopedLines = useMemo(() => {
    const matched = tracks.filter((t) =>
      scope === 'lesson' ? t.lessonId === activeLessonId : t.bookId === activeBookId
    );
    const source = matched.length > 0 ? matched : tracks;
    return source.flatMap((t) =>
      t.lines.map((line) => ({ line, trackId: t.id, trackTitle: t.title }))
    );
  }, [tracks, scope, activeBookId, activeLessonId]);

  const listeningQuestions = useMemo(
    () => generateQuizQuestions(scopedLines, 'listening', 6, quizSeed),
    [scopedLines, quizSeed]
  );
  const readingQuestions = useMemo(
    () => generateQuizQuestions(scopedLines, 'reading', 6, quizSeed + 100),
    [scopedLines, quizSeed]
  );

  const activeQuestions = tab === 'listening' ? listeningQuestions : readingQuestions;
  const currentQuestion = activeQuestions[questionIdx] ?? activeQuestions[0] ?? null;
  const currentShadow = scopedLines[shadowIdx % Math.max(1, scopedLines.length)] ?? null;

  const recallCards = useMemo(() => {
    // Prioritize weak/due/untested cards first
    const weight = (c: CharacterCard) => {
      const s = mastery[c.char]?.status ?? 'new';
      if (s === 'weak') return 0;
      if (s === 'due') return 1;
      if (s === 'new') return 2;
      return 3;
    };
    return [...cards].sort((a, b) => weight(a) - weight(b));
  }, [cards, mastery]);

  const activeRecall = recallCards[recallIdx % Math.max(1, recallCards.length)] ?? null;
  const recallRemaining = Math.max(0, recallCards.length - (recallIdx % Math.max(1, recallCards.length)));

  useEffect(() => {
    setQuestionIdx(0);
    setSelectedOptionId(null);
    setShadowIdx(0);
  }, [scope, tab, activeBookId, activeLessonId]);

  useEffect(() => {
    return () => {
      if (pauseTimerRef.current !== null) window.clearInterval(pauseTimerRef.current);
    };
  }, []);

  const startRepeatPause = () => {
    if (pauseTimerRef.current !== null) window.clearInterval(pauseTimerRef.current);
    setPauseRemaining(shadowPause);
    let left = shadowPause;
    pauseTimerRef.current = window.setInterval(() => {
      left -= 1;
      if (left <= 0) {
        if (pauseTimerRef.current !== null) window.clearInterval(pauseTimerRef.current);
        pauseTimerRef.current = null;
        setPauseRemaining(null);
      } else {
        setPauseRemaining(left);
      }
    }, 1000);
  };

  const renderEmpty = (label: string) => (
    <div className="rounded-xl border border-[#e2dfd7] bg-white p-8 text-center sm:p-12">
      <p className="text-sm font-semibold text-[#142028]">{label}</p>
      <p className="mx-auto mt-1.5 max-w-md text-xs text-[#52606a]">
        Upload an English &amp; Simplified Chinese MP3 pair with its transcript to populate drills and recall tests.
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
  );

  return (
    <main className="mx-auto max-w-[960px] space-y-6 px-4 py-6 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#142028]">Test &amp; Practice</h1>
          <p className="mt-1 text-sm text-[#52606a]">
            Recall characters before revealing, quiz your listening, or shadow aloud.
          </p>
        </div>

        {(tab === 'listening' || tab === 'reading' || tab === 'shadowing') && (
          <div role="group" aria-label="Drill scope" className="flex items-center gap-1 rounded-lg border border-[#e2dfd7] bg-white p-1">
            <button
              type="button"
              onClick={() => setScope('lesson')}
              className={`cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap ${
                scope === 'lesson'
                  ? 'bg-[#e6f1f1] font-semibold text-[#0f5c5c]'
                  : 'text-[#52606a] hover:text-[#142028]'
              }`}
            >
              Current Lesson
            </button>
            <button
              type="button"
              onClick={() => setScope('book')}
              className={`cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap ${
                scope === 'book'
                  ? 'bg-[#e6f1f1] font-semibold text-[#0f5c5c]'
                  : 'text-[#52606a] hover:text-[#142028]'
              }`}
            >
              Entire Book
            </button>
          </div>
        )}
      </div>

      {/* Mode tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e2dfd7] pb-3">
        <div className="flex flex-wrap items-center gap-5">
          {(
            [
              { id: 'recall', label: 'Recall Test' },
              { id: 'listening', label: 'Listening Quiz' },
              { id: 'reading', label: 'Characters & Pinyin' },
              { id: 'shadowing', label: 'Shadowing Deck' },
            ] as Array<{ id: TestTab; label: string }>
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`relative cursor-pointer pb-2 text-sm font-semibold whitespace-nowrap transition-colors ${
                tab === t.id ? 'text-[#0f5c5c]' : 'text-[#52606a] hover:text-[#142028]'
              }`}
            >
              {t.label}
              {tab === t.id && (
                <span className="absolute right-0 bottom-[-13px] left-0 h-0.5 bg-[#0f5c5c]" />
              )}
            </button>
          ))}
        </div>

        <p className="text-xs text-[#52606a] tabular-nums">
          Recall {practiceStats.recallTried} · Listening {practiceStats.listeningCorrect}/{practiceStats.listeningAnswered} · Shadowed {practiceStats.shadowingCompleted}
        </p>
      </div>

      {/* Part A: Recall Test (matching Screenshot 3) */}
      {tab === 'recall' && (
        !activeRecall ? (
          renderEmpty('No characters to test yet')
        ) : (
          <section className="mx-auto max-w-[520px] space-y-4">
            <div className="flex items-baseline justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-[#0f5c5c]">Part A: Recall</p>
                <h2 className="text-2xl font-bold tracking-tight text-[#142028] tabular-nums">
                  {recallRemaining} left
                </h2>
              </div>
              <p className="text-xs text-[#52606a] tabular-nums">
                {practiceStats.recallTried} of {recallCards.length} tried
              </p>
            </div>

            <div className="flex min-h-[360px] flex-col items-center justify-between rounded-2xl border border-[#e2dfd7] bg-white p-7 text-center">
              <p className="text-sm text-[#52606a]">
                Recall the sound and meaning before revealing
              </p>

              <div className="my-6">
                <p className="font-zh text-8xl font-semibold leading-none text-[#142028]">
                  {activeRecall.char}
                </p>

                {recallRevealed && (
                  <div className="mt-5 space-y-1.5">
                    <button
                      type="button"
                      onClick={() => onSpeak(activeRecall.char)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#0f5c5c]/30 bg-[#e6f1f1] px-3 py-1 text-xs font-semibold text-[#0f5c5c]"
                    >
                      <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Hear</span>
                    </button>
                    <p className="text-xl font-semibold text-[#a14908]">{activeRecall.pinyin}</p>
                    <p className="text-base font-medium text-[#142028]">{activeRecall.meaning}</p>
                  </div>
                )}
              </div>

              {!recallRevealed ? (
                <button
                  type="button"
                  onClick={() => setRecallRevealed(true)}
                  className="min-h-[48px] w-full cursor-pointer rounded-xl bg-[#0f5c5c] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#0b4747]"
                >
                  Reveal answer
                </button>
              ) : (
                <div className="grid w-full grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onRateCharacter(activeRecall.char, 'weak');
                      setRecallRevealed(false);
                      setRecallIdx((i) => i + 1);
                    }}
                    className="min-h-[44px] cursor-pointer rounded-lg border border-[#9f1d1d]/30 bg-[#fceeee] px-2 py-2 text-xs font-semibold text-[#9f1d1d] hover:bg-[#f8dfdf]"
                  >
                    Weak
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onRateCharacter(activeRecall.char, 'due');
                      setRecallRevealed(false);
                      setRecallIdx((i) => i + 1);
                    }}
                    className="min-h-[44px] cursor-pointer rounded-lg border border-[#a14908]/30 bg-[#fcf3e8] px-2 py-2 text-xs font-semibold text-[#a14908] hover:bg-[#f7e7d3]"
                  >
                    Due soon
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onRateCharacter(activeRecall.char, 'mastered');
                      setRecallRevealed(false);
                      setRecallIdx((i) => i + 1);
                    }}
                    className="min-h-[44px] cursor-pointer rounded-lg bg-[#0f5c5c] px-2 py-2 text-xs font-semibold text-white hover:bg-[#0b4747]"
                  >
                    Mastered
                  </button>
                </div>
              )}
            </div>
          </section>
        )
      )}

      {/* Listening & Characters Quiz Panels */}
      {(tab === 'listening' || tab === 'reading') && (
        !currentQuestion ? (
          renderEmpty('No transcript lines ready for quiz yet')
        ) : (
          <section className="rounded-xl border border-[#e2dfd7] bg-white p-5 sm:p-8">
            <div className="flex items-center justify-between gap-2 text-xs text-[#52606a]">
              <span>
                {tab === 'listening'
                  ? 'Listen to the Mandarin sentence and choose the English meaning'
                  : 'Select the matching Pinyin and meaning for this line'}
              </span>
              <span className="font-mono tabular-nums font-semibold text-[#142028]">
                {questionIdx + 1} / {activeQuestions.length}
              </span>
            </div>

            <div className="my-6 flex flex-col items-center justify-center rounded-xl border border-[#efece5] bg-[#fbfaf7] px-5 py-8 text-center">
              {tab === 'listening' ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      const matched = scopedLines.find(
                        (s) => s.trackId === currentQuestion.trackId && s.line.id === currentQuestion.lineId
                      );
                      if (matched) onPlaySnippet(matched.trackId, matched.line);
                    }}
                    className="inline-flex min-h-[48px] cursor-pointer items-center gap-2 rounded-lg bg-[#0f5c5c] px-6 py-3 text-sm font-semibold text-white hover:bg-[#0b4747]"
                  >
                    <Volume2 className="h-5 w-5" aria-hidden="true" />
                    <span>Play Mandarin Clip</span>
                  </button>
                  {selectedOptionId && (
                    <div className="mt-4 space-y-1">
                      <p className="font-zh text-2xl font-semibold text-[#142028]">
                        {currentQuestion.promptZh}
                      </p>
                      <p className="text-sm font-medium text-[#0f5c5c]">{currentQuestion.promptPinyin}</p>
                    </div>
                  )}
                </>
              ) : (
                <>
                  <p className="font-zh text-3xl font-bold tracking-tight text-[#142028] sm:text-4xl">
                    {currentQuestion.promptZh}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      const matched = scopedLines.find(
                        (s) => s.trackId === currentQuestion.trackId && s.line.id === currentQuestion.lineId
                      );
                      if (matched) onPlaySnippet(matched.trackId, matched.line);
                    }}
                    className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#e2dfd7] bg-white px-3 py-1.5 text-xs font-medium text-[#142028] hover:border-[#0f5c5c]"
                  >
                    <Play className="h-3 w-3 fill-current" aria-hidden="true" />
                    <span>Hear audio</span>
                  </button>
                </>
              )}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {currentQuestion.options.map((opt) => {
                const isSelected = selectedOptionId === opt.id;
                const isCorrect = opt.id === currentQuestion.correctOptionId;
                const answered = selectedOptionId !== null;

                let cls = 'border-[#e2dfd7] bg-white text-[#142028] hover:border-[#0f5c5c] hover:bg-[#fbfaf7]';
                if (answered && isCorrect) cls = 'border-[#0f5c5c] bg-[#e6f1f1] text-[#0f5c5c]';
                else if (answered && isSelected && !isCorrect) cls = 'border-[#9f1d1d] bg-[#fceeee] text-[#9f1d1d]';

                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={answered}
                    onClick={() => {
                      if (selectedOptionId !== null) return;
                      setSelectedOptionId(opt.id);
                      onRecordAnswer(currentQuestion.kind, isCorrect);
                    }}
                    className={`flex cursor-pointer items-start justify-between gap-2 rounded-lg border p-4 text-left transition-colors disabled:cursor-default ${cls}`}
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold">{opt.label}</p>
                      {opt.sublabel && <p className="mt-0.5 text-xs opacity-80">{opt.sublabel}</p>}
                    </div>
                    {answered && isCorrect && <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0f5c5c]" />}
                    {answered && isSelected && !isCorrect && <XCircle className="h-4 w-4 shrink-0 text-[#9f1d1d]" />}
                  </button>
                );
              })}
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-[#efece5] pt-4">
              <button
                type="button"
                onClick={() => {
                  setSelectedOptionId(null);
                  setQuestionIdx(0);
                  setQuizSeed((s) => s + 13);
                }}
                className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-[#52606a] hover:text-[#142028]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Shuffle set</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setSelectedOptionId(null);
                  if (questionIdx + 1 < activeQuestions.length) setQuestionIdx((i) => i + 1);
                  else {
                    setQuestionIdx(0);
                    setQuizSeed((s) => s + 17);
                  }
                }}
                className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg bg-[#0f5c5c] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0b4747]"
              >
                <span>{questionIdx + 1 < activeQuestions.length ? 'Next Question' : 'New Round'}</span>
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </section>
        )
      )}

      {/* Shadowing Deck */}
      {tab === 'shadowing' && (
        !currentShadow ? (
          renderEmpty('No transcript lines ready for shadowing yet')
        ) : (
          <section className="rounded-xl border border-[#e2dfd7] bg-white p-5 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowHanzi((v) => !v)}
                  className={`inline-flex cursor-pointer items-center gap-1 rounded-md border px-2.5 py-1.5 text-xs font-medium ${
                    showHanzi ? 'border-[#0f5c5c]/40 bg-[#e6f1f1] text-[#0f5c5c]' : 'border-[#e2dfd7] bg-white text-[#52606a]'
                  }`}
                >
                  {showHanzi ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                  <span>Hanzi</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowPinyin((v) => !v)}
                  className={`inline-flex cursor-pointer items-center gap-1 rounded-md border px-2.5 py-1.5 text-xs font-medium ${
                    showPinyin ? 'border-[#0f5c5c]/40 bg-[#e6f1f1] text-[#0f5c5c]' : 'border-[#e2dfd7] bg-white text-[#52606a]'
                  }`}
                >
                  {showPinyin ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                  <span>Pinyin</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowEnglish((v) => !v)}
                  className={`inline-flex cursor-pointer items-center gap-1 rounded-md border px-2.5 py-1.5 text-xs font-medium ${
                    showEnglish ? 'border-[#0f5c5c]/40 bg-[#e6f1f1] text-[#0f5c5c]' : 'border-[#e2dfd7] bg-white text-[#52606a]'
                  }`}
                >
                  {showEnglish ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                  <span>English</span>
                </button>
              </div>

              <div className="flex items-center gap-2 text-xs text-[#52606a]">
                <span>Pause:</span>
                {([2, 4] as EchoPauseSeconds[]).map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => setShadowPause(sec)}
                    className={`cursor-pointer rounded border px-2 py-1 font-mono tabular-nums font-semibold ${
                      shadowPause === sec
                        ? 'border-[#0f5c5c] bg-[#e6f1f1] text-[#0f5c5c]'
                        : 'border-[#e2dfd7] bg-white text-[#52606a]'
                    }`}
                  >
                    {sec}s
                  </button>
                ))}
                <span className="ml-2 font-mono tabular-nums font-semibold text-[#142028]">
                  {(shadowIdx % scopedLines.length) + 1} / {scopedLines.length}
                </span>
              </div>
            </div>

            <div className="my-6 flex min-h-[200px] flex-col items-center justify-center rounded-xl border border-[#efece5] bg-[#fbfaf7] p-6 text-center">
              <p className="text-xs text-[#52606a]">
                {currentShadow.trackTitle}
                {currentShadow.line.speaker ? ` · ${currentShadow.line.speaker}` : ''}
              </p>

              {showHanzi ? (
                <p className="font-zh mt-3 text-3xl font-bold tracking-tight text-[#142028] sm:text-4xl">
                  {currentShadow.line.simplified}
                </p>
              ) : (
                <p className="mt-3 text-sm text-[#7a8790]">Hanzi hidden — listen closely first</p>
              )}

              {showPinyin && (
                <p className="mt-2 text-base font-medium text-[#0f5c5c]">{currentShadow.line.pinyin}</p>
              )}
              {showEnglish && (
                <p className="mt-2 max-w-xl text-sm text-[#3d4b54]">{currentShadow.line.english}</p>
              )}

              <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onPlaySnippet(currentShadow.trackId, currentShadow.line);
                    startRepeatPause();
                  }}
                  className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-lg bg-[#0f5c5c] px-5 py-2 text-sm font-semibold text-white hover:bg-[#0b4747]"
                >
                  <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                  <span>Play &amp; Shadow</span>
                </button>
                {pauseRemaining !== null && (
                  <span className="font-mono tabular-nums text-sm font-semibold text-[#a14908]">
                    Repeat aloud… {pauseRemaining}s
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#efece5] pt-4">
              <button
                type="button"
                onClick={() => setShadowIdx((i) => (i - 1 + scopedLines.length) % scopedLines.length)}
                className="inline-flex min-h-[40px] cursor-pointer items-center gap-1 rounded-lg border border-[#e2dfd7] px-3.5 py-2 text-xs font-semibold text-[#142028] hover:bg-[#f6f5f0]"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                <span>Previous</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onCompleteShadowCard();
                  setShadowIdx((i) => (i + 1) % scopedLines.length);
                }}
                className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg bg-[#0f5c5c] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0b4747]"
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                <span>Said It Clearly · Next</span>
              </button>
            </div>
          </section>
        )
      )}
    </main>
  );
}

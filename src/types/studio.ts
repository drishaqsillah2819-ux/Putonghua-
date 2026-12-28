/**
 * Core domain types for Putonghua (普通话) — Simplified Mandarin & English bilingual audio studio.
 */

export type ShelfId =
  | 'integrated-chinese'
  | 'hsk'
  | 'contemporary-chinese'
  | 'colloquial-chinese'
  | 'graded-readers'
  | 'custom';

export type MainView = 'listen' | 'cards' | 'strokes' | 'test' | 'saved';

export type SyncMode = 'target-only' | 'echo' | 'tap-to-gloss';

export type ScriptMode = 'both' | 'zh' | 'en';

export type EchoPauseSeconds = 2 | 4;

export type PlaybackSpeed = 0.75 | 0.85 | 1.0 | 1.15 | 1.25;

export type VocabCategory =
  | 'Nouns'
  | 'Verbs'
  | 'Pronouns'
  | 'Particles'
  | 'Measure Words'
  | 'Expressions'
  | 'Idioms'
  | 'Proper Nouns';

export type HskLevel = 1 | 2 | 3 | 4 | 5 | 6;

export type ToneNumber = 1 | 2 | 3 | 4 | 5;

export type MasteryStatus = 'new' | 'weak' | 'due' | 'mastered';

export interface CommonWord {
  zh: string;
  pinyin: string;
  en: string;
}

export interface CharacterCard {
  char: string; // Always modern Simplified Chinese
  pinyin: string;
  meaning: string;
  tone: ToneNumber;
  parts: string; // e.g., "口 (mouth) + 丩 (calling line)"
  memoryTrick: string; // Mnemonic story (not etymology)
  commonWords: CommonWord[];
  exampleZh: string;
  examplePinyin: string;
  exampleEn: string;
  bookId?: ShelfId;
  lessonId?: string;
  trackId?: string;
  lineId?: string;
  zhStart?: number;
  zhEnd?: number;
  saved?: boolean;
}

export interface CharacterMasteryState {
  status: MasteryStatus;
  attempts: number;
  correct: number;
  lastTestedAt?: string;
  dueAt?: string;
}

export interface CharacterBreakdown {
  char: string;
  pinyin: string;
  tone: ToneNumber;
  radical: string;
  radicalMeaning: string;
  strokes: number;
  meaning: string;
  parts?: string;
  memoryTrick?: string;
}

export interface ToneSandhiNote {
  rule: 'yi' | 'bu' | 'third-tone' | 'other';
  title: string;
  written: string;
  spoken: string;
  explanation: string;
}

export interface WordToken {
  id: string;
  simplified: string;
  pinyin: string;
  english: string;
  tones: ToneNumber[];
  hskLevel?: HskLevel;
  category: VocabCategory;
  grammarNote?: string;
  measureWord?: string;
  sandhi?: ToneSandhiNote[];
  chars?: CharacterBreakdown[];
  isPunctuation?: boolean;
}

export interface TranscriptLine {
  id: string;
  order: number;
  speaker?: string;
  simplified: string;
  pinyin: string;
  english: string;
  /** Exact Mandarin [start, end] timestamps in seconds */
  zhStart: number;
  zhEnd: number;
  /** Exact English [start, end] timestamps in seconds (for dual-audio sync) */
  enStart: number;
  enEnd: number;
  grammarNote?: string;
  tokens: WordToken[];
}

export interface VocabItem {
  id: string;
  simplified: string;
  pinyin: string;
  english: string;
  tones: ToneNumber[];
  category: VocabCategory;
  hskLevel: HskLevel;
  usageNote: string;
  measureWord?: string;
  sandhi?: ToneSandhiNote[];
  /** Cross-lesson jump reference */
  bookId: ShelfId;
  lessonId: string;
  trackId: string;
  lineId: string;
  zhStart: number;
  zhEnd: number;
}

export interface MediaAssetMeta {
  id: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  durationSec: number;
  uploadedAt: string;
}

export interface SectionMarker {
  id: string;
  label: string;
  timeSec: number;
}

export interface Track {
  id: string;
  lessonId: string;
  bookId: ShelfId;
  title: string;
  subtitle: string;
  durationSec: number;
  enDurationSec: number;
  /** Exactly 240 normalized RMS amplitude peaks in [0, 1] */
  waveform: number[];
  markers: SectionMarker[];
  lines: TranscriptLine[];
  /** Reference to IndexedDB verbatim audio blobs when user-uploaded */
  zhMedia?: MediaAssetMeta;
  enMedia?: MediaAssetMeta;
  /** Direct URLs for bundled verbatim audio assets in /assets/aistudio/ (never modified) */
  zhAudioUrl?: string;
  enAudioUrl?: string;
  transcriptFile?: {
    fileName: string;
    mimeType: string;
    sizeBytes: number;
    uploadedAt: string;
  };
  pdfFile?: MediaAssetMeta;
  isBuiltIn?: boolean;
}

export interface Lesson {
  id: string;
  bookId: ShelfId;
  unitId: string;
  title: string;
  titleZh: string;
  levelLabel: string;
  trackIds: string[];
  summary: string;
}

export interface Unit {
  id: string;
  bookId: ShelfId;
  title: string;
  lessonIds: string[];
}

export interface BookShelf {
  id: ShelfId;
  name: string;
  nameZh: string;
  description: string;
  unitIds: string[];
}

export interface SrsState {
  intervalDays: number;
  ease: number;
  repetitions: number;
  dueAt: string;
  lastReviewedAt?: string;
  lastRating?: 'again' | 'good' | 'easy';
}

export type BookmarkKey = string; // `${trackId}:${lineId}`

export interface StudioPreferences {
  scriptMode: ScriptMode;
  showPinyin: boolean;
  autoScroll: boolean;
  syncMode: SyncMode;
  echoPauseSeconds: EchoPauseSeconds;
  playbackSpeed: PlaybackSpeed;
  volume: number;
  muted: boolean;
  buttonCues: boolean;
  libraryOpen: boolean;
}

export interface PersistedStudioState {
  version: 2;
  activeBookId: ShelfId;
  activeLessonId: string;
  activeTrackId: string;
  activeLineId: string;
  bookmarks: BookmarkKey[];
  savedVocabIds: string[];
  customVocab: VocabItem[];
  characterCards: CharacterCard[];
  characterMastery: Record<string, CharacterMasteryState>;
  srs: Record<string, SrsState>;
  preferences: StudioPreferences;
  userLibrary: {
    units: Unit[];
    lessons: Lesson[];
    tracks: Track[];
  };
  practiceStats: {
    listeningAnswered: number;
    listeningCorrect: number;
    readingAnswered: number;
    readingCorrect: number;
    shadowingCompleted: number;
    recallTried: number;
    recallMastered: number;
  };
}

export type QuizKind = 'listening' | 'reading';

export interface QuizQuestion {
  id: string;
  kind: QuizKind;
  promptZh: string;
  promptPinyin: string;
  promptEnglish: string;
  trackId: string;
  lineId: string;
  zhStart: number;
  zhEnd: number;
  correctOptionId: string;
  options: Array<{
    id: string;
    label: string;
    sublabel?: string;
  }>;
}

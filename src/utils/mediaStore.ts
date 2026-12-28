import { buildSeedCharacterCards } from '../data/seedLibrary';
import type { PersistedStudioState, StudioPreferences } from '../types/studio';
import { computeRmsWaveform, detectSilenceSegments, WAVEFORM_BARS } from './studioMath';
import { toSimplified } from './t2s';

const STORAGE_KEY = 'putonghua-studio-state-v3';
const DB_NAME = 'putonghua-studio-media-v1';
const STORE_NAME = 'blobs';

export const DEFAULT_PREFERENCES: StudioPreferences = {
  scriptMode: 'both',
  showPinyin: true,
  autoScroll: true,
  syncMode: 'target-only',
  echoPauseSeconds: 2,
  playbackSpeed: 1.0,
  volume: 0.9,
  muted: false,
  buttonCues: false,
  libraryOpen: false,
};

/**
 * Initial workspace pre-loaded with Integrated Chinese 1 (4th Ed.) Lesson 1
 * verbatim audio files, synced English narration, and Simplified character cards.
 */
export const INITIAL_STATE: PersistedStudioState = {
  version: 2,
  activeBookId: 'integrated-chinese',
  activeLessonId: 'les-ic-1',
  activeTrackId: 'trk-ic-l1-d1',
  activeLineId: 'ic-l1-d1-l1',
  bookmarks: [],
  savedVocabIds: [],
  customVocab: [],
  characterCards: buildSeedCharacterCards(),
  characterMastery: {},
  srs: {},
  preferences: DEFAULT_PREFERENCES,
  userLibrary: {
    units: [],
    lessons: [],
    tracks: [],
  },
  practiceStats: {
    listeningAnswered: 0,
    listeningCorrect: 0,
    readingAnswered: 0,
    readingCorrect: 0,
    shadowingCompleted: 0,
    recallTried: 0,
    recallMastered: 0,
  },
};

export function loadStudioState(): PersistedStudioState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_STATE;
    const parsed = JSON.parse(raw) as Partial<PersistedStudioState>;
    return normalizeToSimplifiedState({
      ...INITIAL_STATE,
      ...parsed,
      version: 2,
      preferences: {
        ...DEFAULT_PREFERENCES,
        ...(parsed.preferences ?? {}),
      },
      userLibrary: {
        units: parsed.userLibrary?.units ?? [],
        lessons: parsed.userLibrary?.lessons ?? [],
        tracks: parsed.userLibrary?.tracks ?? [],
      },
      practiceStats: {
        ...INITIAL_STATE.practiceStats,
        ...(parsed.practiceStats ?? {}),
      },
      bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks : [],
      savedVocabIds: Array.isArray(parsed.savedVocabIds) ? parsed.savedVocabIds : [],
      customVocab: Array.isArray(parsed.customVocab) ? parsed.customVocab : [],
      characterCards: Array.isArray(parsed.characterCards) ? parsed.characterCards : [],
      characterMastery:
        parsed.characterMastery && typeof parsed.characterMastery === 'object'
          ? parsed.characterMastery
          : {},
      srs: parsed.srs && typeof parsed.srs === 'object' ? parsed.srs : {},
    });
  } catch {
    return INITIAL_STATE;
  }
}

export function normalizeToSimplifiedState(state: PersistedStudioState): PersistedStudioState {
  return {
    ...state,
    characterCards: state.characterCards.map((c) => ({
      ...c,
      char: toSimplified(c.char),
      parts: toSimplified(c.parts),
      memoryTrick: toSimplified(c.memoryTrick),
      exampleZh: toSimplified(c.exampleZh),
      commonWords: (c.commonWords ?? []).map((w) => ({ ...w, zh: toSimplified(w.zh) })),
    })),
    userLibrary: {
      units: state.userLibrary.units,
      lessons: state.userLibrary.lessons.map((l) => ({
        ...l,
        titleZh: toSimplified(l.titleZh),
      })),
      tracks: state.userLibrary.tracks.map((t) => ({
        ...t,
        lines: t.lines.map((line) => ({
          ...line,
          simplified: toSimplified(line.simplified),
          tokens: line.tokens.map((tok) => ({
            ...tok,
            simplified: toSimplified(tok.simplified),
          })),
        })),
      })),
    },
  };
}

export function saveStudioState(state: PersistedStudioState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

function openMediaDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

/**
 * Stores an uploaded audio or PDF file verbatim as a Blob inside IndexedDB.
 * Never trims, re-encodes, or mutates the uploaded file.
 */
export async function saveMediaBlob(id: string, blob: Blob): Promise<void> {
  const db = await openMediaDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(blob, id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getMediaBlob(id: string): Promise<Blob | null> {
  try {
    const db = await openMediaDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(id);
      req.onsuccess = () => resolve((req.result as Blob) ?? null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export async function deleteMediaBlob(id: string): Promise<void> {
  try {
    const db = await openMediaDb();
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // Ignore cleanup errors
  }
}

/**
 * Read-only audio analysis: computes duration, 240-bar RMS waveform, and silence-detected segments
 * from a copy of the file bytes without altering the original File/Blob.
 */
export async function analyzeAudioReadOnly(file: File): Promise<{
  durationSec: number;
  waveform: number[];
  segments: Array<{ start: number; end: number }>;
}> {
  const fallbackDuration = 12;
  try {
    const arrayBuffer = await file.arrayBuffer();
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) {
      return {
        durationSec: fallbackDuration,
        waveform: new Array(WAVEFORM_BARS).fill(0.28),
        segments: [],
      };
    }
    const ctx = new AudioCtx();
    try {
      const audioBuffer = await ctx.decodeAudioData(arrayBuffer);
      const channel = audioBuffer.getChannelData(0);
      const waveform = computeRmsWaveform(channel, WAVEFORM_BARS);
      const segments = detectSilenceSegments(channel, audioBuffer.sampleRate);
      return {
        durationSec: Number(Math.max(0.5, audioBuffer.duration).toFixed(2)),
        waveform,
        segments,
      };
    } finally {
      ctx.close().catch(() => {});
    }
  } catch {
    return {
      durationSec: fallbackDuration,
      waveform: new Array(WAVEFORM_BARS).fill(0.3),
      segments: [],
    };
  }
}

export function exportStateAsJson(state: PersistedStudioState): string {
  return JSON.stringify(state, null, 2);
}

export function importStateFromJson(raw: string): PersistedStudioState {
  const parsed = JSON.parse(raw) as Partial<PersistedStudioState>;
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Invalid backup JSON file.');
  }
  return normalizeToSimplifiedState({
    ...INITIAL_STATE,
    ...parsed,
    version: 2,
    preferences: {
      ...DEFAULT_PREFERENCES,
      ...(parsed.preferences ?? {}),
    },
    userLibrary: {
      units: Array.isArray(parsed.userLibrary?.units) ? parsed.userLibrary!.units : [],
      lessons: Array.isArray(parsed.userLibrary?.lessons) ? parsed.userLibrary!.lessons : [],
      tracks: Array.isArray(parsed.userLibrary?.tracks) ? parsed.userLibrary!.tracks : [],
    },
    bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks : [],
    savedVocabIds: Array.isArray(parsed.savedVocabIds) ? parsed.savedVocabIds : [],
    customVocab: Array.isArray(parsed.customVocab) ? parsed.customVocab : [],
    characterCards: Array.isArray(parsed.characterCards) ? parsed.characterCards : [],
    characterMastery:
      parsed.characterMastery && typeof parsed.characterMastery === 'object'
        ? parsed.characterMastery
        : {},
    srs: parsed.srs && typeof parsed.srs === 'object' ? parsed.srs : {},
    practiceStats: {
      ...INITIAL_STATE.practiceStats,
      ...(parsed.practiceStats ?? {}),
    },
  });
}

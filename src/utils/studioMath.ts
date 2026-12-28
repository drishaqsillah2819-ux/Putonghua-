import type {
  BookmarkKey,
  HskLevel,
  QuizKind,
  QuizQuestion,
  SrsState,
  ToneNumber,
  ToneSandhiNote,
  Track,
  TranscriptLine,
  VocabItem,
} from '../types/studio';
import { convertTextToSimplified, toSimplified } from './t2s';

export const WAVEFORM_BARS = 240;

/**
 * Computes a read-only normalized RMS waveform of exact length `bars` (default 240)
 * from raw PCM channel samples without mutating the source buffer.
 */
export function computeRmsWaveform(samples: Float32Array, bars: number = WAVEFORM_BARS): number[] {
  const safeBars = Math.max(1, Math.floor(bars));
  if (!samples || samples.length === 0) {
    return new Array(safeBars).fill(0.08);
  }

  const blockSize = samples.length / safeBars;
  const rawRms: number[] = new Array(safeBars);
  let maxRms = 0;

  for (let i = 0; i < safeBars; i++) {
    const start = Math.floor(i * blockSize);
    const end = Math.min(samples.length, Math.max(start + 1, Math.floor((i + 1) * blockSize)));
    let sumSq = 0;
    let count = 0;
    for (let j = start; j < end; j++) {
      const s = samples[j];
      sumSq += s * s;
      count++;
    }
    const rms = count > 0 ? Math.sqrt(sumSq / count) : 0;
    rawRms[i] = rms;
    if (rms > maxRms) maxRms = rms;
  }

  if (maxRms <= 1e-6) {
    return new Array(safeBars).fill(0.08);
  }

  return rawRms.map((val) => {
    const normalized = Math.pow(val / maxRms, 0.78);
    return Number(Math.max(0.06, Math.min(1, normalized)).toFixed(4));
  });
}

/**
 * Generates a deterministic speech-envelope waveform (240 bars) for tracks without decoded PCM.
 */
export function generateEnvelopeWaveform(
  lines: Array<{ zhStart: number; zhEnd: number }>,
  durationSec: number,
  seed: number = 17
): number[] {
  const totalSamples = WAVEFORM_BARS * 32;
  const buffer = new Float32Array(totalSamples);
  const safeDuration = Math.max(1, durationSec);

  let rng = seed >>> 0;
  const nextRand = () => {
    rng = (rng * 1664525 + 1013904223) >>> 0;
    return rng / 0xffffffff;
  };

  for (let i = 0; i < totalSamples; i++) {
    const t = (i / totalSamples) * safeDuration;
    const active = lines.some((l) => t >= l.zhStart && t <= l.zhEnd);
    if (!active) {
      buffer[i] = (nextRand() - 0.5) * 0.03;
      continue;
    }
    const syllable = Math.abs(Math.sin(t * 11.4 + seed) * Math.cos(t * 3.7));
    const phrase = 0.55 + 0.45 * Math.sin(t * 1.9 + seed * 0.5);
    const noise = 0.75 + 0.35 * nextRand();
    buffer[i] = syllable * phrase * noise * 0.9;
  }

  return computeRmsWaveform(buffer, WAVEFORM_BARS);
}

/**
 * Detects non-silent speech intervals in a PCM buffer for automatic sentence timestamp alignment.
 */
export function detectSilenceSegments(
  samples: Float32Array,
  sampleRate: number,
  options?: {
    silenceThreshold?: number;
    minSilenceSec?: number;
    minSpeechSec?: number;
  }
): Array<{ start: number; end: number }> {
  if (!samples.length || sampleRate <= 0) return [];
  const threshold = options?.silenceThreshold ?? 0.025;
  const minSilenceSec = options?.minSilenceSec ?? 0.32;
  const minSpeechSec = options?.minSpeechSec ?? 0.35;

  const frameSize = Math.max(1, Math.floor(sampleRate * 0.04)); // 40ms frames
  const totalFrames = Math.ceil(samples.length / frameSize);
  const segments: Array<{ start: number; end: number }> = [];

  let inSpeech = false;
  let speechStartFrame = 0;
  let silenceFrames = 0;
  const minSilenceFrames = Math.ceil(minSilenceSec / 0.04);

  for (let f = 0; f < totalFrames; f++) {
    const start = f * frameSize;
    const end = Math.min(samples.length, start + frameSize);
    let sumSq = 0;
    for (let i = start; i < end; i++) {
      sumSq += samples[i] * samples[i];
    }
    const rms = Math.sqrt(sumSq / Math.max(1, end - start));

    if (rms >= threshold) {
      if (!inSpeech) {
        inSpeech = true;
        speechStartFrame = f;
      }
      silenceFrames = 0;
    } else if (inSpeech) {
      silenceFrames++;
      if (silenceFrames >= minSilenceFrames) {
        const endFrame = f - silenceFrames + 1;
        const segStart = Math.max(0, (speechStartFrame * frameSize) / sampleRate);
        const segEnd = Math.min(samples.length / sampleRate, (endFrame * frameSize) / sampleRate);
        if (segEnd - segStart >= minSpeechSec) {
          segments.push({
            start: Number(segStart.toFixed(2)),
            end: Number(segEnd.toFixed(2)),
          });
        }
        inSpeech = false;
        silenceFrames = 0;
      }
    }
  }

  if (inSpeech) {
    const segStart = Math.max(0, (speechStartFrame * frameSize) / sampleRate);
    const segEnd = samples.length / sampleRate;
    if (segEnd - segStart >= minSpeechSec) {
      segments.push({
        start: Number(segStart.toFixed(2)),
        end: Number(segEnd.toFixed(2)),
      });
    }
  }

  return segments;
}

/**
 * Aligns an array of sentence count with detected speech segments, or distributes evenly.
 */
export function alignTimestampsToSegments(
  lineCount: number,
  durationSec: number,
  segments: Array<{ start: number; end: number }>
): Array<{ start: number; end: number }> {
  const safeCount = Math.max(1, lineCount);
  const safeDuration = Math.max(0.5, durationSec);

  if (segments.length === safeCount) {
    return clampSegmentsToDuration(segments, safeDuration);
  }

  const gap = Math.min(0.25, (safeDuration * 0.08) / safeCount);
  const slot = (safeDuration - gap * Math.max(0, safeCount - 1)) / safeCount;
  const result: Array<{ start: number; end: number }> = [];
  for (let i = 0; i < safeCount; i++) {
    const start = Number((i * (slot + gap)).toFixed(2));
    const end = Number(Math.min(safeDuration, start + slot).toFixed(2));
    result.push({ start, end: Math.max(start + 0.1, end) });
  }
  return clampSegmentsToDuration(result, safeDuration);
}

/**
 * Ensures timestamps are strictly ordered and within [0, durationSec].
 */
export function clampSegmentsToDuration(
  segments: Array<{ start: number; end: number }>,
  durationSec: number
): Array<{ start: number; end: number }> {
  const maxDur = Math.max(0.1, durationSec);
  let prevEnd = 0;
  return segments.map((seg) => {
    const rawStart = Number.isFinite(seg.start) ? seg.start : prevEnd;
    const rawEnd = Number.isFinite(seg.end) ? seg.end : rawStart + 0.5;
    const start = Math.max(prevEnd, Math.min(maxDur - 0.05, rawStart));
    const end = Math.max(start + 0.05, Math.min(maxDur, rawEnd));
    prevEnd = end;
    return {
      start: Number(start.toFixed(2)),
      end: Number(end.toFixed(2)),
    };
  });
}

/**
 * Validates that every transcript line in a track has ordered timestamps within audio bounds.
 */
export function validateTrackTimestamps(track: Track): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  if (track.waveform.length !== WAVEFORM_BARS) {
    errors.push(`Waveform must contain ${WAVEFORM_BARS} bars, got ${track.waveform.length}`);
  }
  if (track.durationSec <= 0) {
    errors.push(`Mandarin duration must be positive, got ${track.durationSec}`);
  }

  let prevZhEnd = -1;
  let prevEnEnd = -1;

  for (const line of track.lines) {
    if (line.zhStart < 0 || line.zhEnd > track.durationSec + 0.05) {
      errors.push(`Line ${line.id} Mandarin range [${line.zhStart}, ${line.zhEnd}] out of bounds [0, ${track.durationSec}]`);
    }
    if (line.zhEnd <= line.zhStart) {
      errors.push(`Line ${line.id} Mandarin end (${line.zhEnd}) must be greater than start (${line.zhStart})`);
    }
    if (line.zhStart < prevZhEnd - 0.01) {
      errors.push(`Line ${line.id} Mandarin start (${line.zhStart}) overlaps previous end (${prevZhEnd})`);
    }
    prevZhEnd = line.zhEnd;

    if (track.enDurationSec > 0) {
      if (line.enStart < 0 || line.enEnd > track.enDurationSec + 0.05) {
        errors.push(`Line ${line.id} English range [${line.enStart}, ${line.enEnd}] out of bounds [0, ${track.enDurationSec}]`);
      }
      if (line.enEnd <= line.enStart) {
        errors.push(`Line ${line.id} English end (${line.enEnd}) must be greater than start (${line.enStart})`);
      }
      if (line.enStart < prevEnEnd - 0.01) {
        errors.push(`Line ${line.id} English start (${line.enStart}) overlaps previous end (${prevEnEnd})`);
      }
      prevEnEnd = line.enEnd;
    }
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Formats seconds as MM:SS.t or MM:SS with tabular-friendly zero padding.
 */
export function formatTimestamp(seconds: number, includeTenths: boolean = false): string {
  const safe = Number.isFinite(seconds) && seconds >= 0 ? seconds : 0;
  const mins = Math.floor(safe / 60);
  const secs = Math.floor(safe % 60);
  const tenths = Math.floor((safe - Math.floor(safe)) * 10);
  const base = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  return includeTenths ? `${base}.${tenths}` : base;
}

export function makeBookmarkKey(trackId: string, lineId: string): BookmarkKey {
  return `${trackId}:${lineId}`;
}

export function parseBookmarkKey(key: BookmarkKey): { trackId: string; lineId: string } | null {
  const idx = key.indexOf(':');
  if (idx <= 0 || idx >= key.length - 1) return null;
  return {
    trackId: key.slice(0, idx),
    lineId: key.slice(idx + 1),
  };
}

export function findLineAtTime(lines: TranscriptLine[], timeSec: number): TranscriptLine | null {
  if (!lines.length) return null;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (timeSec >= line.zhStart && timeSec <= line.zhEnd) {
      return line;
    }
    if (i < lines.length - 1 && timeSec > line.zhEnd && timeSec < lines[i + 1].zhStart) {
      return line;
    }
  }
  if (timeSec < lines[0].zhStart) return lines[0];
  return lines[lines.length - 1];
}

/**
 * Detects Mandarin tone sandhi patterns (一, 不, and consecutive 3rd tones).
 */
export function detectToneSandhi(text: string, tones: ToneNumber[]): ToneSandhiNote[] {
  const notes: ToneSandhiNote[] = [];
  const chars = Array.from(toSimplified(text));

  for (let i = 0; i < chars.length - 1; i++) {
    const ch = chars[i];
    const nextTone = tones[i + 1];
    const currTone = tones[i];

    if (ch === '一' && chars[i - 1] !== '第' && nextTone) {
      if (nextTone === 4) {
        notes.push({
          rule: 'yi',
          title: '一 (yī) sandhi before Tone 4',
          written: `${ch}${chars[i + 1]}`,
          spoken: 'yí (Tone 2)',
          explanation: '一 changes from 1st tone (yī) to 2nd tone (yí) before a 4th-tone syllable.',
        });
      } else if (nextTone === 1 || nextTone === 2 || nextTone === 3) {
        notes.push({
          rule: 'yi',
          title: '一 (yī) sandhi before Tone 1/2/3',
          written: `${ch}${chars[i + 1]}`,
          spoken: 'yì (Tone 4)',
          explanation: '一 changes from 1st tone (yī) to 4th tone (yì) before 1st, 2nd, or 3rd tones.',
        });
      }
    }

    if (ch === '不' && nextTone === 4) {
      notes.push({
        rule: 'bu',
        title: '不 (bù) sandhi before Tone 4',
        written: `${ch}${chars[i + 1]}`,
        spoken: 'bú (Tone 2)',
        explanation: '不 changes from 4th tone (bù) to 2nd tone (bú) before another 4th-tone syllable.',
      });
    }

    if (currTone === 3 && nextTone === 3) {
      notes.push({
        rule: 'third-tone',
        title: 'Third-tone sandhi (3 + 3 → 2 + 3)',
        written: `${ch}${chars[i + 1]}`,
        spoken: 'Tone 2 + Tone 3',
        explanation: 'Two consecutive 3rd tones are spoken with the first syllable raised to a 2nd tone.',
      });
    }
  }

  return notes;
}

/**
 * Generates quiz questions for Listening Quiz or Characters & Pinyin Quiz.
 */
export function generateQuizQuestions(
  lines: Array<{ line: TranscriptLine; trackId: string }>,
  kind: QuizKind,
  maxQuestions: number = 6,
  seed: number = 42
): QuizQuestion[] {
  const usable = lines.filter((item) => item.line.simplified.trim() && item.line.english.trim());
  if (usable.length === 0) return [];

  let rng = seed >>> 0;
  const nextRand = () => {
    rng = (rng * 1664525 + 1013904223) >>> 0;
    return rng / 0xffffffff;
  };

  const shuffled = [...usable];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(nextRand() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  const count = Math.min(maxQuestions, shuffled.length);
  const questions: QuizQuestion[] = [];

  for (let i = 0; i < count; i++) {
    const target = shuffled[i];
    const distractors = usable
      .filter((item) => item.line.id !== target.line.id || item.trackId !== target.trackId)
      .sort(() => nextRand() - 0.5)
      .slice(0, 3);

    const correctOptionId = `opt-${target.trackId}-${target.line.id}`;
    const rawOptions = [
      {
        id: correctOptionId,
        label: kind === 'listening' ? target.line.english : target.line.pinyin || target.line.simplified,
        sublabel: kind === 'listening' ? undefined : target.line.english,
      },
      ...distractors.map((d) => ({
        id: `opt-${d.trackId}-${d.line.id}`,
        label: kind === 'listening' ? d.line.english : d.line.pinyin || d.line.simplified,
        sublabel: kind === 'listening' ? undefined : d.line.english,
      })),
    ];

    const seen = new Set<string>();
    const uniqueOptions = rawOptions.filter((o) => {
      const k = o.label.toLowerCase();
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });

    for (let k = uniqueOptions.length - 1; k > 0; k--) {
      const m = Math.floor(nextRand() * (k + 1));
      [uniqueOptions[k], uniqueOptions[m]] = [uniqueOptions[m], uniqueOptions[k]];
    }

    questions.push({
      id: `q-${kind}-${i}-${target.line.id}`,
      kind,
      promptZh: toSimplified(target.line.simplified),
      promptPinyin: target.line.pinyin,
      promptEnglish: target.line.english,
      trackId: target.trackId,
      lineId: target.line.id,
      zhStart: target.line.zhStart,
      zhEnd: target.line.zhEnd,
      correctOptionId,
      options: uniqueOptions,
    });
  }

  return questions;
}

/**
 * Computes the next SM-2-lite Spaced Repetition review state for "Again · Good · Easy".
 */
export function computeNextSrsState(
  prev: SrsState | undefined,
  rating: 'again' | 'good' | 'easy',
  now: Date = new Date()
): SrsState {
  const ease = prev?.ease ?? 2.5;
  const reps = prev?.repetitions ?? 0;
  const interval = prev?.intervalDays ?? 0;

  let nextInterval = 1;
  let nextEase = ease;
  let nextReps = reps;

  if (rating === 'again') {
    nextInterval = 0.01;
    nextEase = Math.max(1.3, Number((ease - 0.2).toFixed(2)));
    nextReps = 0;
  } else if (rating === 'good') {
    if (reps === 0) nextInterval = 1;
    else if (reps === 1) nextInterval = 3;
    else nextInterval = Math.max(1, Math.round(interval * ease));
    nextReps = reps + 1;
  } else {
    if (reps === 0) nextInterval = 4;
    else nextInterval = Math.max(4, Math.round(interval * ease * 1.3));
    nextEase = Math.min(3.2, Number((ease + 0.15).toFixed(2)));
    nextReps = reps + 1;
  }

  const dueMs = now.getTime() + nextInterval * 24 * 60 * 60 * 1000;
  return {
    intervalDays: Number(nextInterval.toFixed(2)),
    ease: nextEase,
    repetitions: nextReps,
    dueAt: new Date(dueMs).toISOString(),
    lastReviewedAt: now.toISOString(),
    lastRating: rating,
  };
}

/**
 * Parses uploaded transcript text (.srt, .vtt, .lrc, or plain bilingual lines)
 * and AUTOMATICALLY converts any Traditional Chinese characters to modern Simplified Chinese.
 */
export function parseTranscriptText(rawText: string, durationSec: number): TranscriptLine[] {
  const { text: converted } = convertTextToSimplified(rawText);
  const text = converted.replace(/\r\n/g, '\n').trim();
  if (!text) return [];

  const srtBlocks = text
    .replace(/^WEBVTT.*?\n\n/i, '')
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean);

  const timeRangeRegex = /(\d{1,2}:)?(\d{2}):(\d{2})[.,](\d{2,3})\s*-->\s*(\d{1,2}:)?(\d{2}):(\d{2})[.,](\d{2,3})/;

  const parsedSrt: TranscriptLine[] = [];
  for (let i = 0; i < srtBlocks.length; i++) {
    const lines = srtBlocks[i].split('\n').map((l) => l.trim()).filter(Boolean);
    const timeIdx = lines.findIndex((l) => timeRangeRegex.test(l));
    if (timeIdx === -1) continue;
    const match = lines[timeIdx].match(timeRangeRegex);
    if (!match) continue;

    const toSec = (h: string | undefined, m: string, s: string, ms: string) =>
      (h ? parseInt(h, 10) : 0) * 3600 +
      parseInt(m, 10) * 60 +
      parseInt(s, 10) +
      parseInt(ms.padEnd(3, '0').slice(0, 3), 10) / 1000;

    const start = toSec(match[1], match[2], match[3], match[4]);
    const end = toSec(match[5], match[6], match[7], match[8]);
    const body = lines.slice(timeIdx + 1);
    const zh = toSimplified(body[0] ?? '');
    const pinyinOrEn = body[1] ?? '';
    const en = body[2] ?? (body.length === 2 ? body[1] : '');
    const pinyin = body.length >= 3 ? pinyinOrEn : '';

    parsedSrt.push({
      id: `u-line-${parsedSrt.length + 1}`,
      order: parsedSrt.length + 1,
      simplified: zh,
      pinyin,
      english: en || 'Uploaded subtitle line',
      zhStart: Number(start.toFixed(2)),
      zhEnd: Number(Math.max(start + 0.2, end).toFixed(2)),
      enStart: Number(start.toFixed(2)),
      enEnd: Number(Math.max(start + 0.2, end).toFixed(2)),
      tokens: [],
    });
  }

  if (parsedSrt.length > 0) {
    const clamped = clampSegmentsToDuration(
      parsedSrt.map((l) => ({ start: l.zhStart, end: l.zhEnd })),
      Math.max(durationSec, parsedSrt[parsedSrt.length - 1].zhEnd)
    );
    return parsedSrt.map((l, idx) => ({
      ...l,
      zhStart: clamped[idx].start,
      zhEnd: clamped[idx].end,
      enStart: clamped[idx].start,
      enEnd: clamped[idx].end,
    }));
  }

  const rows = text
    .split('\n')
    .map((r) => r.trim())
    .filter(Boolean);

  const aligned = alignTimestampsToSegments(rows.length, Math.max(durationSec, rows.length * 3), []);

  return rows.map((row, idx) => {
    const parts = row.split('|').map((p) => p.trim());
    return {
      id: `u-line-${idx + 1}`,
      order: idx + 1,
      simplified: toSimplified(parts[0] || row),
      pinyin: parts.length >= 3 ? parts[1] : '',
      english: parts.length >= 3 ? parts[2] : parts[1] || 'Add translation or use tap-to-gloss',
      zhStart: aligned[idx].start,
      zhEnd: aligned[idx].end,
      enStart: aligned[idx].start,
      enEnd: aligned[idx].end,
      tokens: [],
    };
  });
}

export function deduplicateVocab(items: VocabItem[]): VocabItem[] {
  const seen = new Set<string>();
  const result: VocabItem[] = [];
  for (const item of items) {
    const simp = toSimplified(item.simplified);
    const key = `${simp}::${item.pinyin.toLowerCase().trim()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    result.push({ ...item, simplified: simp });
  }
  return result;
}

export function getToneMeta(tone: ToneNumber): {
  label: string;
  shortLabel: string;
  textClass: string;
  borderClass: string;
  bgClass: string;
} {
  switch (tone) {
    case 1:
      return {
        label: 'Tone 1 · Flat (¯)',
        shortLabel: 'T1',
        textClass: 'text-[#0f5c5c]',
        borderClass: 'border-[#0f5c5c]/30',
        bgClass: 'bg-[#e6f1f1]',
      };
    case 2:
      return {
        label: 'Tone 2 · Rising (´)',
        shortLabel: 'T2',
        textClass: 'text-[#a14908]',
        borderClass: 'border-[#a14908]/30',
        bgClass: 'bg-[#fcf3e8]',
      };
    case 3:
      return {
        label: 'Tone 3 · Dipping (ˇ)',
        shortLabel: 'T3',
        textClass: 'text-[#1e40af]',
        borderClass: 'border-[#1e40af]/30',
        bgClass: 'bg-[#edf2fc]',
      };
    case 4:
      return {
        label: 'Tone 4 · Falling (`)',
        shortLabel: 'T4',
        textClass: 'text-[#9f1d1d]',
        borderClass: 'border-[#9f1d1d]/30',
        bgClass: 'bg-[#fceeee]',
      };
    default:
      return {
        label: 'Neutral Tone (·)',
        shortLabel: 'T5',
        textClass: 'text-[#52606a]',
        borderClass: 'border-[#cbd2d6]',
        bgClass: 'bg-[#f1f0ec]',
      };
  }
}

export function getHskLabel(level?: HskLevel): string {
  return level ? `HSK ${level}` : 'Core';
}

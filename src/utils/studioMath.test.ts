import test from 'node:test';
import assert from 'node:assert/strict';
import {
  alignTimestampsToSegments,
  computeNextSrsState,
  computeRmsWaveform,
  deduplicateVocab,
  detectSilenceSegments,
  detectToneSandhi,
  formatTimestamp,
  generateQuizQuestions,
  makeBookmarkKey,
  parseBookmarkKey,
  parseTranscriptText,
  validateTrackTimestamps,
  WAVEFORM_BARS,
} from './studioMath';
import {
  containsTraditional,
  convertTextToSimplified,
  extractUniqueHanzi,
  toSimplified,
} from './t2s';
import { buildCharacterCard, CHAR_DICTIONARY } from './charDictionary';
import {
  buildSeedCharacterCards,
  SEED_LESSONS,
  SEED_TRACKS,
  SEED_UNITS,
  SHELVES,
} from '../data/seedLibrary';
import type { Track } from '../types/studio';

function makeSyntheticTrack(): Track {
  const waveform = computeRmsWaveform(
    Float32Array.from({ length: 2400 }, (_, i) => Math.sin(i * 0.1) * 0.6),
    WAVEFORM_BARS
  );
  return {
    id: 'trk-syn-1',
    lessonId: 'les-syn-1',
    bookId: 'integrated-chinese',
    title: 'Synthetic Dialogue',
    subtitle: 'Unit test track',
    durationSec: 12,
    enDurationSec: 12,
    waveform,
    markers: [{ id: 'm1', label: 'Start', timeSec: 0 }],
    lines: [
      {
        id: 'l1',
        order: 1,
        simplified: '你好',
        pinyin: 'Nǐ hǎo',
        english: 'Hello',
        zhStart: 0.2,
        zhEnd: 2.0,
        enStart: 0.2,
        enEnd: 2.0,
        tokens: [],
      },
      {
        id: 'l2',
        order: 2,
        simplified: '你叫什么名字？',
        pinyin: 'Nǐ jiào shénme míngzi?',
        english: 'What is your name?',
        zhStart: 2.4,
        zhEnd: 5.0,
        enStart: 2.4,
        enEnd: 5.0,
        tokens: [],
      },
      {
        id: 'l3',
        order: 3,
        simplified: '我学习中文。',
        pinyin: 'Wǒ xuéxí Zhōngwén.',
        english: 'I study Chinese.',
        zhStart: 5.4,
        zhEnd: 8.2,
        enStart: 5.4,
        enEnd: 8.2,
        tokens: [],
      },
      {
        id: 'l4',
        order: 4,
        simplified: '谢谢！',
        pinyin: 'Xièxie!',
        english: 'Thank you!',
        zhStart: 8.6,
        zhEnd: 10.6,
        enStart: 8.6,
        enEnd: 10.6,
        tokens: [],
      },
    ],
    isBuiltIn: false,
  };
}

test('Integrated Chinese Lesson 1 loads with 6 verbatim tracks, 240-bar waveforms, and valid timestamps', () => {
  assert.equal(SHELVES.length, 6);
  assert.equal(SEED_UNITS.length, 1);
  assert.equal(SEED_LESSONS.length, 1);
  assert.equal(SEED_TRACKS.length, 6);

  for (const track of SEED_TRACKS) {
    assert.equal(track.waveform.length, WAVEFORM_BARS, `${track.id} waveform length`);
    assert.ok(track.zhAudioUrl?.startsWith('/assets/aistudio/'), `${track.id} missing zhAudioUrl`);
    assert.ok(track.enAudioUrl?.startsWith('/assets/aistudio/'), `${track.id} missing enAudioUrl`);
    const validation = validateTrackTimestamps(track);
    assert.equal(validation.valid, true, `${track.id}: ${validation.errors.join('; ')}`);

    for (const ln of track.lines) {
      assert.equal(
        containsTraditional(ln.simplified),
        false,
        `Traditional character found in ${track.id}:${ln.id}: ${ln.simplified}`
      );
    }
  }

  const cards = buildSeedCharacterCards();
  assert.ok(cards.length >= 45, `Expected >= 45 Lesson 1 characters, got ${cards.length}`);
  const missing = cards.filter((c) => !CHAR_DICTIONARY[c.char] || !c.pinyin).map((c) => c.char);
  assert.deepEqual(missing, [], `Missing dictionary entries for: ${missing.join(', ')}`);
});

test('synthetic track has 240 waveform bars and valid ordered timestamps', () => {
  const track = makeSyntheticTrack();
  assert.equal(track.waveform.length, WAVEFORM_BARS);
  const validation = validateTrackTimestamps(track);
  assert.equal(validation.valid, true, validation.errors.join('; '));
});

test('t2s auto-converts Traditional characters to modern Simplified Chinese', () => {
  assert.equal(containsTraditional('學習普通話'), true);
  assert.equal(containsTraditional('学习普通话'), false);

  const res = convertTextToSimplified('學習普通話，謝謝！');
  assert.equal(res.text, '学习普通话，谢谢！');
  assert.ok(res.convertedCount >= 3);

  assert.equal(toSimplified('點擊'), '点击');
  assert.deepEqual(extractUniqueHanzi('你好，你好！学习'), ['你', '好', '学', '习']);
  assert.deepEqual(extractUniqueHanzi('學習'), ['学', '习']);
});

test('buildCharacterCard normalizes Traditional input to Simplified and enriches known entries', () => {
  const card = buildCharacterCard('叫');
  assert.equal(card.char, '叫');
  assert.equal(card.pinyin, 'jiào');
  assert.ok(card.parts.includes('口'));
  assert.ok(card.memoryTrick.length > 0);
  assert.ok(card.commonWords.length >= 1);

  const converted = buildCharacterCard('學');
  assert.equal(converted.char, '学');
});

test('computeRmsWaveform always returns exact 240 normalized peaks in [0, 1]', () => {
  const samples = new Float32Array(2400);
  for (let i = 0; i < samples.length; i++) {
    samples[i] = Math.sin(i * 0.08) * (i / samples.length);
  }
  const peaks = computeRmsWaveform(samples, 240);
  assert.equal(peaks.length, 240);
  for (const p of peaks) {
    assert.ok(p >= 0 && p <= 1);
  }
  assert.ok(peaks[230] > peaks[10]);

  const emptyPeaks = computeRmsWaveform(new Float32Array(0), 240);
  assert.equal(emptyPeaks.length, 240);
});

test('detectSilenceSegments identifies non-silent speech intervals accurately', () => {
  const sampleRate = 1000;
  const buf = new Float32Array(sampleRate * 4);
  for (let i = 400; i < 1400; i++) buf[i] = 0.5 * Math.sin(i * 0.2);
  for (let i = 2200; i < 3400; i++) buf[i] = 0.6 * Math.sin(i * 0.2);

  const segments = detectSilenceSegments(buf, sampleRate);
  assert.equal(segments.length, 2);
  assert.ok(segments[0].start >= 0.3 && segments[0].end <= 1.5);
  assert.ok(segments[1].start >= 2.1 && segments[1].end <= 3.5);
});

test('alignTimestampsToSegments produces ordered non-overlapping ranges inside duration', () => {
  const aligned = alignTimestampsToSegments(4, 16, []);
  assert.equal(aligned.length, 4);
  for (let i = 0; i < aligned.length; i++) {
    assert.ok(aligned[i].end > aligned[i].start);
    assert.ok(aligned[i].end <= 16);
    if (i > 0) assert.ok(aligned[i].start >= aligned[i - 1].end);
  }
});

test('detectToneSandhi detects 一, 不, and third-tone sandhi', () => {
  const yi = detectToneSandhi('一起', [1, 3]);
  assert.equal(yi.length, 1);
  assert.equal(yi[0].rule, 'yi');

  const bu = detectToneSandhi('不是', [4, 4]);
  assert.equal(bu.length, 1);
  assert.equal(bu[0].rule, 'bu');

  const third = detectToneSandhi('你好', [3, 3]);
  assert.equal(third.length, 1);
  assert.equal(third[0].rule, 'third-tone');

  const ordinal = detectToneSandhi('第一课', [4, 1, 4]);
  assert.equal(ordinal.length, 0);
});

test('generateQuizQuestions creates valid listening and reading quizzes with correct answer included', () => {
  const track = makeSyntheticTrack();
  const input = track.lines.map((line) => ({ line, trackId: track.id }));

  const listening = generateQuizQuestions(input, 'listening', 4, 7);
  assert.equal(listening.length, 4);
  for (const q of listening) {
    assert.ok(q.options.some((o) => o.id === q.correctOptionId));
    assert.ok(q.options.length >= 2);
  }

  const reading = generateQuizQuestions(input, 'reading', 4, 9);
  assert.equal(reading.length, 4);
  for (const q of reading) {
    assert.ok(q.options.some((o) => o.id === q.correctOptionId));
  }
});

test('computeNextSrsState handles Again, Good, and Easy spacing intervals', () => {
  const now = new Date('2026-12-28T12:00:00Z');
  const firstGood = computeNextSrsState(undefined, 'good', now);
  assert.equal(firstGood.intervalDays, 1);
  assert.equal(firstGood.repetitions, 1);

  const secondGood = computeNextSrsState(firstGood, 'good', now);
  assert.equal(secondGood.intervalDays, 3);
  assert.equal(secondGood.repetitions, 2);

  const again = computeNextSrsState(secondGood, 'again', now);
  assert.equal(again.repetitions, 0);
  assert.ok(again.intervalDays < 1);

  const easy = computeNextSrsState(undefined, 'easy', now);
  assert.equal(easy.intervalDays, 4);
});

test('parseTranscriptText handles SRT and auto-converts Traditional to Simplified', () => {
  const srt = `1\n00:00:00,500 --> 00:00:03,200\n學習中文\nXuéxí Zhōngwén\nStudy Chinese\n\n2\n00:00:03,600 --> 00:00:06,100\n謝謝\nXièxie\nThank you`;
  const parsed = parseTranscriptText(srt, 8);
  assert.equal(parsed.length, 2);
  assert.equal(parsed[0].simplified, '学习中文');
  assert.equal(parsed[1].simplified, '谢谢');
  assert.equal(parsed[0].english, 'Study Chinese');
  assert.ok(parsed[1].zhStart >= parsed[0].zhEnd);

  const plain = `你好 | Nǐ hǎo | Hello\n再見 | Zàijiàn | Goodbye`;
  const plainParsed = parseTranscriptText(plain, 10);
  assert.equal(plainParsed.length, 2);
  assert.equal(plainParsed[1].simplified, '再见');
  assert.equal(plainParsed[1].pinyin, 'Zàijiàn');
});

test('bookmark composite keys, formatting, and deduplication work cleanly', () => {
  const key = makeBookmarkKey('trk-1', 'l2');
  assert.equal(key, 'trk-1:l2');
  assert.deepEqual(parseBookmarkKey(key), { trackId: 'trk-1', lineId: 'l2' });
  assert.equal(formatTimestamp(65.4, true), '01:05.4');
  assert.equal(formatTimestamp(65.4, false), '01:05');

  const deduped = deduplicateVocab([
    {
      id: 'a',
      simplified: '學習',
      pinyin: 'xuéxí',
      english: 'to study',
      tones: [2, 2],
      category: 'Verbs',
      hskLevel: 1,
      usageNote: '',
      bookId: 'integrated-chinese',
      lessonId: 'les-1',
      trackId: 'trk-1',
      lineId: 'l1',
      zhStart: 0,
      zhEnd: 1,
    },
    {
      id: 'b',
      simplified: '学习',
      pinyin: 'xuéxí',
      english: 'to study',
      tones: [2, 2],
      category: 'Verbs',
      hskLevel: 1,
      usageNote: '',
      bookId: 'hsk',
      lessonId: 'les-2',
      trackId: 'trk-2',
      lineId: 'l1',
      zhStart: 0,
      zhEnd: 1,
    },
  ]);
  assert.equal(deduped.length, 1);
  assert.equal(deduped[0].simplified, '学习');
});

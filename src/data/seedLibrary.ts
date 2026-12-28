import type {
  BookShelf,
  CharacterCard,
  HskLevel,
  Lesson,
  ToneNumber,
  Track,
  TranscriptLine,
  Unit,
  VocabCategory,
  VocabItem,
  WordToken,
} from '../types/studio';
import { buildCharacterCard, getCharBreakdown } from '../utils/charDictionary';
import { detectToneSandhi } from '../utils/studioMath';
import { extractUniqueHanzi } from '../utils/t2s';
import { LESSON1_WAVEFORMS } from './lesson1Waveforms';

/**
 * Shared verbatim English narration WAV covering all 6 sections of Integrated Chinese Lesson 1.
 * Never trimmed, re-encoded, or modified.
 */
export const IC_L1_ENGLISH_WAV_URL =
  '/assets/aistudio/Generated_Audio_December_28__2026_-_10_48PM_81411741.wav';
export const IC_L1_ENGLISH_WAV_DUR = 214.02;

/**
 * Helper to create a clickable WordToken with automatic character breakdowns and tone sandhi notes.
 */
function tok(
  id: string,
  simplified: string,
  pinyin: string,
  english: string,
  tones: ToneNumber[],
  category: VocabCategory,
  hskLevel: HskLevel = 1,
  grammarNote?: string,
  measureWord?: string
): WordToken {
  const sandhi = detectToneSandhi(simplified, tones);
  return {
    id,
    simplified,
    pinyin,
    english,
    tones,
    category,
    hskLevel,
    grammarNote,
    measureWord,
    sandhi: sandhi.length > 0 ? sandhi : undefined,
    chars: getCharBreakdown(simplified, pinyin, tones),
  };
}

function punct(id: string, symbol: string): WordToken {
  return {
    id,
    simplified: symbol,
    pinyin: '',
    english: '',
    tones: [],
    category: 'Particles',
    isPunctuation: true,
  };
}

function line(
  id: string,
  order: number,
  simplified: string,
  pinyin: string,
  english: string,
  zhStart: number,
  zhEnd: number,
  enStart: number,
  enEnd: number,
  tokens: WordToken[],
  speaker?: string,
  grammarNote?: string
): TranscriptLine {
  return {
    id,
    order,
    speaker,
    simplified,
    pinyin,
    english,
    zhStart,
    zhEnd,
    enStart,
    enEnd,
    grammarNote,
    tokens,
  };
}

/**
 * Six pre-wired Book / Series shelves for Putonghua (普通话).
 * Integrated Chinese is populated with the user's Lesson 1 verbatim MP3s & synced English WAV.
 */
export const SHELVES: BookShelf[] = [
  {
    id: 'integrated-chinese',
    name: 'Integrated Chinese',
    nameZh: '中文听说读写',
    description: 'Core university dialogues with natural pacing, greetings, and grammar focus.',
    unitIds: ['u-ic-1'],
  },
  {
    id: 'hsk',
    name: 'HSK (Levels 1–6)',
    nameZh: '汉语水平考试',
    description: 'Graded audio dialogues spanning HSK 1 foundations through HSK 6 nuance.',
    unitIds: [],
  },
  {
    id: 'contemporary-chinese',
    name: 'Contemporary Chinese',
    nameZh: '当代中文',
    description: 'Everyday modern Mandarin for cafes, transit, and urban conversation.',
    unitIds: [],
  },
  {
    id: 'colloquial-chinese',
    name: 'Colloquial Chinese',
    nameZh: '口语会话',
    description: 'Natural spoken rhythm, idiomatic fillers, and quick social replies.',
    unitIds: [],
  },
  {
    id: 'graded-readers',
    name: 'Graded Readers',
    nameZh: '分级读物',
    description: 'Short narrative listening passages crafted for effortless extensive reading.',
    unitIds: [],
  },
  {
    id: 'custom',
    name: 'Custom / Additional Resources',
    nameZh: '自定义资源',
    description: 'Upload your own Mandarin & English MP3/WAV pairs, SRT transcripts, and PDFs.',
    unitIds: [],
  },
];

export const SEED_UNITS: Unit[] = [
  {
    id: 'u-ic-1',
    bookId: 'integrated-chinese',
    title: 'Unit 1 · First Contact',
    lessonIds: ['les-ic-1'],
  },
];

export const SEED_LESSONS: Lesson[] = [
  {
    id: 'les-ic-1',
    bookId: 'integrated-chinese',
    unitId: 'u-ic-1',
    title: 'Lesson 1 · Greetings & Nationality',
    titleZh: '第一课 · 问候与国籍',
    levelLabel: 'HSK 1 · IC Vol 1',
    trackIds: [
      'trk-ic-l1-d1',
      'trk-ic-l1-d1-vocab',
      'trk-ic-l1-d1-pn',
      'trk-ic-l1-d2',
      'trk-ic-l1-d2-vocab',
      'trk-ic-l1-d2-pn',
    ],
    summary: 'Integrated Chinese 1 (4th Ed.) Lesson 1: Dialogue 1, Dialogue 2, Vocabulary, and Proper Nouns.',
  },
];

export const SEED_TRACKS: Track[] = [
  // ── Track 1: Lesson 1 Dialogue 1 ──────────────────────────────────────────
  {
    id: 'trk-ic-l1-d1',
    lessonId: 'les-ic-1',
    bookId: 'integrated-chinese',
    title: 'Dialogue 1 — Exchanging Greetings',
    subtitle: '第一课 · 对话一 · 互致问候',
    durationSec: 42.35,
    enDurationSec: IC_L1_ENGLISH_WAV_DUR,
    waveform: LESSON1_WAVEFORMS.d1,
    zhAudioUrl: '/assets/aistudio/IC1_4E_TB_L01_Dialogue1_314062ac.mp3',
    enAudioUrl: IC_L1_ENGLISH_WAV_URL,
    isBuiltIn: true,
    markers: [
      { id: 'm-d1-intro', label: 'Intro', timeSec: 1.45 },
      { id: 'm-d1-greet', label: '你好', timeSec: 8.1 },
      { id: 'm-d1-surname', label: '贵姓', timeSec: 11.95 },
      { id: 'm-d1-names', label: '名字', timeSec: 22.95 },
    ],
    lines: [
      line(
        'ic-l1-d1-l1', 1,
        '第一课。对话一。互致问候。',
        'Dì-yī kè. Duìhuà yī. Hùzhì wènhòu.',
        'Lesson one. Dialogue one. Exchanging greetings.',
        1.45, 6.45, 0.0, 4.9,
        [
          tok('d1-1-a', '第一课', 'dì-yī kè', 'Lesson 1', [4, 1, 4], 'Expressions', 1, '第 (dì) turns cardinal numbers into ordinals: 第一 = first.'),
          punct('d1-1-p1', '。'),
          tok('d1-1-b', '对话', 'duìhuà', 'dialogue', [4, 4], 'Nouns', 2),
          tok('d1-1-c', '一', 'yī', 'one', [1], 'Nouns', 1),
          punct('d1-1-p2', '。'),
          tok('d1-1-d', '互致问候', 'hùzhì wènhòu', 'exchanging greetings', [4, 4, 4, 4], 'Expressions', 3),
          punct('d1-1-p3', '。'),
        ],
        'Narrator'
      ),
      line(
        'ic-l1-d1-l2', 2,
        '你好！',
        'Nǐ hǎo!',
        'Hello.',
        8.1, 9.25, 4.9, 6.2,
        [
          tok('d1-2-a', '你好', 'nǐ hǎo', 'hello', [3, 3], 'Expressions', 1, 'Third-tone sandhi: spoken as ní hǎo (Tone 2 + Tone 3).'),
          punct('d1-2-p1', '！'),
        ],
        'Wang Peng',
        'Two consecutive 3rd tones shift: 你好 is pronounced ní hǎo.'
      ),
      line(
        'ic-l1-d1-l3', 3,
        '你好！',
        'Nǐ hǎo!',
        'Hello.',
        9.9, 10.9, 6.2, 7.8,
        [
          tok('d1-3-a', '你好', 'nǐ hǎo', 'hello', [3, 3], 'Expressions', 1, 'Third-tone sandhi: spoken as ní hǎo (Tone 2 + Tone 3).'),
          punct('d1-3-p1', '！'),
        ],
        'Li You'
      ),
      line(
        'ic-l1-d1-l4', 4,
        '请问，你贵姓？',
        'Qǐngwèn, nǐ guìxìng?',
        'May I ask, what is your honourable surname?',
        11.95, 14.75, 7.8, 10.8,
        [
          tok('d1-4-a', '请问', 'qǐngwèn', 'may I ask; excuse me', [3, 4], 'Expressions', 1, 'Polite phrase used before asking someone a question.'),
          punct('d1-4-p1', '，'),
          tok('d1-4-b', '你', 'nǐ', 'you', [3], 'Pronouns', 1),
          tok('d1-4-c', '贵姓', 'guìxìng', 'honourable surname', [4, 4], 'Expressions', 2, 'Polite way to ask someone’s surname. Never say 我贵姓 when answering!'),
          punct('d1-4-p2', '？'),
        ],
        'Wang Peng',
        '贵姓 is polite when asking others; answer simply with 我姓 + surname.'
      ),
      line(
        'ic-l1-d1-l5', 5,
        '我姓李。你呢？',
        'Wǒ xìng Lǐ. Nǐ ne?',
        'My surname is Li. And yours?',
        16.15, 19.05, 10.8, 14.0,
        [
          tok('d1-5-a', '我', 'wǒ', 'I; me', [3], 'Pronouns', 1),
          tok('d1-5-b', '姓', 'xìng', 'to be surnamed', [4], 'Verbs', 1),
          tok('d1-5-c', '李', 'Lǐ', 'Li (surname)', [3], 'Proper Nouns', 1),
          punct('d1-5-p1', '。'),
          tok('d1-5-d', '你', 'nǐ', 'you', [3], 'Pronouns', 1),
          tok('d1-5-e', '呢', 'ne', 'question particle (and you?)', [5], 'Particles', 1, 'Bounces the previous question back cleanly: 你呢？'),
          punct('d1-5-p2', '？'),
        ],
        'Li You',
        '呢 turns a pronoun into a follow-up question (“And you?”).'
      ),
      line(
        'ic-l1-d1-l6', 6,
        '我姓王。',
        'Wǒ xìng Wáng.',
        'My surname is Wang.',
        20.4, 21.8, 14.0, 16.2,
        [
          tok('d1-6-a', '我', 'wǒ', 'I; me', [3], 'Pronouns', 1),
          tok('d1-6-b', '姓', 'xìng', 'to be surnamed', [4], 'Verbs', 1),
          tok('d1-6-c', '王', 'Wáng', 'Wang (surname)', [2], 'Proper Nouns', 1),
          punct('d1-6-p1', '。'),
        ],
        'Wang Peng'
      ),
      line(
        'ic-l1-d1-l7', 7,
        '李小姐，你叫什么名字？',
        'Lǐ xiǎojiě, nǐ jiào shénme míngzi?',
        'Miss Li, what is your name?',
        22.95, 26.85, 16.2, 19.2,
        [
          tok('d1-7-a', '李', 'Lǐ', 'Li (surname)', [3], 'Proper Nouns', 1),
          tok('d1-7-b', '小姐', 'xiǎojiě', 'Miss; young lady', [3, 3], 'Nouns', 1, 'Titles always follow the surname in Mandarin: 李小姐.'),
          punct('d1-7-p1', '，'),
          tok('d1-7-c', '你', 'nǐ', 'you', [3], 'Pronouns', 1),
          tok('d1-7-d', '叫', 'jiào', 'to be called', [4], 'Verbs', 1),
          tok('d1-7-e', '什么', 'shénme', 'what', [2, 5], 'Pronouns', 1, 'Stays right where the answer goes — no word-order swap!'),
          tok('d1-7-f', '名字', 'míngzi', 'name', [2, 5], 'Nouns', 1, 'Measure word: 个 (gè).', '个'),
          punct('d1-7-p2', '？'),
        ],
        'Wang Peng',
        'In Chinese, titles come after the surname: 李小姐 (Miss Li).'
      ),
      line(
        'ic-l1-d1-l8', 8,
        '我叫李友。王先生，你叫什么名字？',
        'Wǒ jiào Lǐ Yǒu. Wáng xiānsheng, nǐ jiào shénme míngzi?',
        'My name is Li You. Mr Wang, what is your name?',
        28.25, 34.4, 19.2, 23.2,
        [
          tok('d1-8-a', '我', 'wǒ', 'I; me', [3], 'Pronouns', 1),
          tok('d1-8-b', '叫', 'jiào', 'to be called', [4], 'Verbs', 1),
          tok('d1-8-c', '李友', 'Lǐ Yǒu', 'Li You (personal name)', [3, 3], 'Proper Nouns', 1, 'Third-tone sandhi: spoken as Lí Yǒu.'),
          punct('d1-8-p1', '。'),
          tok('d1-8-d', '王', 'Wáng', 'Wang (surname)', [2], 'Proper Nouns', 1),
          tok('d1-8-e', '先生', 'xiānsheng', 'Mr; husband; teacher', [1, 5], 'Nouns', 1),
          punct('d1-8-p2', '，'),
          tok('d1-8-f', '你', 'nǐ', 'you', [3], 'Pronouns', 1),
          tok('d1-8-g', '叫', 'jiào', 'to be called', [4], 'Verbs', 1),
          tok('d1-8-h', '什么', 'shénme', 'what', [2, 5], 'Pronouns', 1),
          tok('d1-8-i', '名字', 'míngzi', 'name', [2, 5], 'Nouns', 1, undefined, '个'),
          punct('d1-8-p3', '？'),
        ],
        'Li You'
      ),
      line(
        'ic-l1-d1-l9', 9,
        '我叫王朋。',
        'Wǒ jiào Wáng Péng.',
        'My name is Wang Peng.',
        35.55, 37.65, 23.2, 31.0,
        [
          tok('d1-9-a', '我', 'wǒ', 'I; me', [3], 'Pronouns', 1),
          tok('d1-9-b', '叫', 'jiào', 'to be called', [4], 'Verbs', 1),
          tok('d1-9-c', '王朋', 'Wáng Péng', 'Wang Peng (personal name)', [2, 2], 'Proper Nouns', 1),
          punct('d1-9-p1', '。'),
        ],
        'Wang Peng'
      ),
    ],
  },

  // ── Track 2: Lesson 1 Dialogue 1 — Vocabulary ─────────────────────────────
  {
    id: 'trk-ic-l1-d1-vocab',
    lessonId: 'les-ic-1',
    bookId: 'integrated-chinese',
    title: 'Dialogue 1 — Vocabulary',
    subtitle: '第一课 · 对话一 · 生词',
    durationSec: 109.51,
    enDurationSec: IC_L1_ENGLISH_WAV_DUR,
    waveform: LESSON1_WAVEFORMS.d1v,
    zhAudioUrl: '/assets/aistudio/IC1_4E_TB_L01_Dialogue1_Vocabulary_8d478c4b.mp3',
    enAudioUrl: IC_L1_ENGLISH_WAV_URL,
    isBuiltIn: true,
    markers: [
      { id: 'm-d1v-1', label: '1–5', timeSec: 6.1 },
      { id: 'm-d1v-6', label: '6–9', timeSec: 44.8 },
      { id: 'm-d1v-10', label: '10–13', timeSec: 76.5 },
    ],
    lines: [
      line(
        'ic-l1-d1v-l0', 1, '第一课。对话一。生词。', 'Dì-yī kè. Duìhuà yī. Shēngcí.', 'Lesson one. Dialogue one. Vocabulary.',
        1.6, 5.4, 31.0, 35.0,
        [
          tok('d1v-0-a', '第一课', 'dì-yī kè', 'Lesson 1', [4, 1, 4], 'Expressions', 1),
          punct('d1v-0-p1', '。'),
          tok('d1v-0-b', '对话一', 'duìhuà yī', 'Dialogue 1', [4, 4, 1], 'Nouns', 2),
          punct('d1v-0-p2', '。'),
          tok('d1v-0-c', '生词', 'shēngcí', 'vocabulary; new words', [1, 2], 'Nouns', 2),
          punct('d1v-0-p3', '。'),
        ],
        'Narrator'
      ),
      line('ic-l1-d1v-l1', 2, '一。你。', 'Yī. Nǐ.', 'One. You.', 6.1, 9.75, 35.0, 38.0, [
        tok('d1v-1-n', '一', 'yī', 'one', [1], 'Nouns', 1), punct('d1v-1-p1', '。'),
        tok('d1v-1-w', '你', 'nǐ', 'you', [3], 'Pronouns', 1), punct('d1v-1-p2', '。'),
      ]),
      line('ic-l1-d1v-l2', 3, '二。好。', 'Èr. Hǎo.', 'Two. Fine. Good. Nice. Okay. It’s settled.', 10.45, 20.85, 38.0, 44.0, [
        tok('d1v-2-n', '二', 'èr', 'two', [4], 'Nouns', 1), punct('d1v-2-p1', '。'),
        tok('d1v-2-w', '好', 'hǎo', 'fine; good; nice; okay', [3], 'Expressions', 1), punct('d1v-2-p2', '。'),
      ]),
      line('ic-l1-d1v-l3', 4, '三。请。', 'Sān. Qǐng.', 'Three. Please. Polite form of request. To treat or invite somebody.', 21.6, 31.4, 44.0, 50.0, [
        tok('d1v-3-n', '三', 'sān', 'three', [1], 'Nouns', 1), punct('d1v-3-p1', '。'),
        tok('d1v-3-w', '请', 'qǐng', 'please; to treat or invite', [3], 'Verbs', 1), punct('d1v-3-p2', '。'),
      ]),
      line('ic-l1-d1v-l4', 5, '四。问。', 'Sì. Wèn.', 'Four. To ask a question.', 32.4, 36.9, 50.0, 53.0, [
        tok('d1v-4-n', '四', 'sì', 'four', [4], 'Nouns', 1), punct('d1v-4-p1', '。'),
        tok('d1v-4-w', '问', 'wèn', 'to ask (a question)', [4], 'Verbs', 1), punct('d1v-4-p2', '。'),
      ]),
      line('ic-l1-d1v-l5', 6, '五。贵。', 'Wǔ. Guì.', 'Five. Honourable. Expensive.', 37.75, 43.75, 53.0, 57.0, [
        tok('d1v-5-n', '五', 'wǔ', 'five', [3], 'Nouns', 1), punct('d1v-5-p1', '。'),
        tok('d1v-5-w', '贵', 'guì', 'honourable; expensive', [4], 'Expressions', 2), punct('d1v-5-p2', '。'),
      ]),
      line('ic-l1-d1v-l6', 7, '六。姓。', 'Liù. Xìng.', 'Six. One’s surname is. To be surnamed. Surname.', 44.8, 55.25, 57.0, 62.0, [
        tok('d1v-6-n', '六', 'liù', 'six', [4], 'Nouns', 1), punct('d1v-6-p1', '。'),
        tok('d1v-6-w', '姓', 'xìng', 'surname; to be surnamed', [4], 'Verbs', 1), punct('d1v-6-p2', '。'),
      ]),
      line('ic-l1-d1v-l7', 8, '七。我。', 'Qī. Wǒ.', 'Seven. I. Me.', 56.35, 61.55, 62.0, 65.0, [
        tok('d1v-7-n', '七', 'qī', 'seven', [1], 'Nouns', 1), punct('d1v-7-p1', '。'),
        tok('d1v-7-w', '我', 'wǒ', 'I; me', [3], 'Pronouns', 1), punct('d1v-7-p2', '。'),
      ]),
      line('ic-l1-d1v-l8', 9, '八。呢。', 'Bā. Ne.', 'Eight. Question particle.', 63.5, 68.3, 65.0, 68.0, [
        tok('d1v-8-n', '八', 'bā', 'eight', [1], 'Nouns', 1), punct('d1v-8-p1', '。'),
        tok('d1v-8-w', '呢', 'ne', 'question particle', [5], 'Particles', 1), punct('d1v-8-p2', '。'),
      ]),
      line('ic-l1-d1v-l9', 10, '九。小姐。', 'Jiǔ. Xiǎojiě.', 'Nine. Miss. Young lady.', 69.25, 75.45, 68.0, 72.0, [
        tok('d1v-9-n', '九', 'jiǔ', 'nine', [3], 'Nouns', 1), punct('d1v-9-p1', '。'),
        tok('d1v-9-w', '小姐', 'xiǎojiě', 'Miss; young lady', [3, 3], 'Nouns', 1), punct('d1v-9-p2', '。'),
      ]),
      line('ic-l1-d1v-l10', 11, '十。叫。', 'Shí. Jiào.', 'Ten. To be called. To call.', 76.5, 83.1, 72.0, 76.0, [
        tok('d1v-10-n', '十', 'shí', 'ten', [2], 'Nouns', 1), punct('d1v-10-p1', '。'),
        tok('d1v-10-w', '叫', 'jiào', 'to be called; to call', [4], 'Verbs', 1), punct('d1v-10-p2', '。'),
      ]),
      line('ic-l1-d1v-l11', 12, '十一。什么。', 'Shíyī. Shénme.', 'Eleven. What.', 84.1, 89.0, 76.0, 79.0, [
        tok('d1v-11-n', '十一', 'shíyī', 'eleven', [2, 1], 'Nouns', 1), punct('d1v-11-p1', '。'),
        tok('d1v-11-w', '什么', 'shénme', 'what', [2, 5], 'Pronouns', 1), punct('d1v-11-p2', '。'),
      ]),
      line('ic-l1-d1v-l12', 13, '十二。名字。', 'Shí’èr. Míngzi.', 'Twelve. Name.', 90.15, 95.0, 79.0, 82.0, [
        tok('d1v-12-n', '十二', 'shí’èr', 'twelve', [2, 4], 'Nouns', 1), punct('d1v-12-p1', '。'),
        tok('d1v-12-w', '名字', 'míngzi', 'name', [2, 5], 'Nouns', 1, undefined, '个'), punct('d1v-12-p2', '。'),
      ]),
      line('ic-l1-d1v-l13', 14, '十三。先生。', 'Shísān. Xiānsheng.', 'Thirteen. Mister. Husband. Teacher.', 96.7, 105.35, 82.0, 91.0, [
        tok('d1v-13-n', '十三', 'shísān', 'thirteen', [2, 1], 'Nouns', 1), punct('d1v-13-p1', '。'),
        tok('d1v-13-w', '先生', 'xiānsheng', 'mister; husband; teacher', [1, 5], 'Nouns', 1), punct('d1v-13-p2', '。'),
      ]),
    ],
  },

  // ── Track 3: Lesson 1 Dialogue 1 — Proper Nouns ───────────────────────────
  {
    id: 'trk-ic-l1-d1-pn',
    lessonId: 'les-ic-1',
    bookId: 'integrated-chinese',
    title: 'Dialogue 1 — Vocabulary (Proper Nouns)',
    subtitle: '第一课 · 对话一 · 专有名词',
    durationSec: 32.55,
    enDurationSec: IC_L1_ENGLISH_WAV_DUR,
    waveform: LESSON1_WAVEFORMS.d1pn,
    zhAudioUrl: '/assets/aistudio/IC1_4E_TB_L01_Dialogue1_Vocabulary_ProperNouns_f0e29a12.mp3',
    enAudioUrl: IC_L1_ENGLISH_WAV_URL,
    isBuiltIn: true,
    markers: [
      { id: 'm-d1pn-1', label: '李友', timeSec: 2.9 },
      { id: 'm-d1pn-2', label: '王朋', timeSec: 16.4 },
    ],
    lines: [
      line('ic-l1-d1pn-l0', 1, '专有名词。', 'Zhuānyǒu míngcí.', 'Proper nouns.', 0.25, 1.85, 91.0, 93.0, [
        tok('d1pn-0-a', '专有名词', 'zhuānyǒu míngcí', 'proper nouns', [1, 3, 2, 2], 'Nouns', 2), punct('d1pn-0-p1', '。'),
      ], 'Narrator'),
      line('ic-l1-d1pn-l1', 2, '十四。李友。李。', 'Shísì. Lǐ Yǒu. Lǐ.', 'Fourteen. Li You, a personal name. Li, a surname. Plum.', 2.9, 15.3, 93.0, 101.0, [
        tok('d1pn-1-n', '十四', 'shísì', 'fourteen', [2, 4], 'Nouns', 1), punct('d1pn-1-p1', '。'),
        tok('d1pn-1-a', '李友', 'Lǐ Yǒu', 'Li You (personal name)', [3, 3], 'Proper Nouns', 1), punct('d1pn-1-p2', '。'),
        tok('d1pn-1-b', '李', 'Lǐ', 'Li (surname); plum', [3], 'Proper Nouns', 1), punct('d1pn-1-p3', '。'),
      ]),
      line('ic-l1-d1pn-l2', 3, '十五。王朋。王。', 'Shíwǔ. Wáng Péng. Wáng.', 'Fifteen. Wang Peng, a personal name. Wang, a surname. King.', 16.4, 28.5, 101.0, 110.8, [
        tok('d1pn-2-n', '十五', 'shíwǔ', 'fifteen', [2, 3], 'Nouns', 1), punct('d1pn-2-p1', '。'),
        tok('d1pn-2-a', '王朋', 'Wáng Péng', 'Wang Peng (personal name)', [2, 2], 'Proper Nouns', 1), punct('d1pn-2-p2', '。'),
        tok('d1pn-2-b', '王', 'Wáng', 'Wang (surname); king', [2], 'Proper Nouns', 1), punct('d1pn-2-p3', '。'),
      ]),
    ],
  },

  // ── Track 4: Lesson 1 Dialogue 2 ──────────────────────────────────────────
  {
    id: 'trk-ic-l1-d2',
    lessonId: 'les-ic-1',
    bookId: 'integrated-chinese',
    title: 'Dialogue 2 — Asking About Someone’s Nationality',
    subtitle: '第一课 · 对话二 · 询问国籍',
    durationSec: 46.45,
    enDurationSec: IC_L1_ENGLISH_WAV_DUR,
    waveform: LESSON1_WAVEFORMS.d2,
    zhAudioUrl: '/assets/aistudio/IC1_4E_TB_L01_Dialogue2_6b072b0d.mp3',
    enAudioUrl: IC_L1_ENGLISH_WAV_URL,
    isBuiltIn: true,
    markers: [
      { id: 'm-d2-intro', label: 'Intro', timeSec: 0.7 },
      { id: 'm-d2-teacher', label: '老师', timeSec: 8.0 },
      { id: 'm-d2-nation', label: '国籍', timeSec: 23.85 },
    ],
    lines: [
      line('ic-l1-d2-l1', 1, '第一课。对话二。询问国籍。', 'Dì-yī kè. Duìhuà èr. Xúnwèn guójí.', 'Lesson one. Dialogue two. Asking about someone’s nationality.', 0.7, 5.55, 110.8, 115.2, [
        tok('d2-1-a', '第一课', 'dì-yī kè', 'Lesson 1', [4, 1, 4], 'Expressions', 1), punct('d2-1-p1', '。'),
        tok('d2-1-b', '对话二', 'duìhuà èr', 'Dialogue 2', [4, 4, 4], 'Nouns', 2), punct('d2-1-p2', '。'),
        tok('d2-1-c', '询问', 'xúnwèn', 'to ask about', [2, 4], 'Verbs', 4),
        tok('d2-1-d', '国籍', 'guójí', 'nationality', [2, 2], 'Nouns', 4), punct('d2-1-p3', '。'),
      ], 'Narrator'),
      line('ic-l1-d2-l2', 2, '王先生，你是老师吗？', 'Wáng xiānsheng, nǐ shì lǎoshī ma?', 'Mr Wang, are you a teacher?', 8.0, 11.55, 115.2, 118.2, [
        tok('d2-2-a', '王', 'Wáng', 'Wang (surname)', [2], 'Proper Nouns', 1),
        tok('d2-2-b', '先生', 'xiānsheng', 'Mr; husband; teacher', [1, 5], 'Nouns', 1), punct('d2-2-p1', '，'),
        tok('d2-2-c', '你', 'nǐ', 'you', [3], 'Pronouns', 1),
        tok('d2-2-d', '是', 'shì', 'to be', [4], 'Verbs', 1),
        tok('d2-2-e', '老师', 'lǎoshī', 'teacher', [3, 1], 'Nouns', 1, 'Measure word: 位 (polite) or 个.', '位'),
        tok('d2-2-f', '吗', 'ma', 'yes/no question particle', [5], 'Particles', 1, 'Turns any statement into a yes/no question without changing word order.'),
        punct('d2-2-p2', '？'),
      ], 'Li You', 'Add 吗 at the end of a statement to form a yes/no question.'),
      line('ic-l1-d2-l3', 3, '我不是老师，我是学生。李友，你呢？', 'Wǒ bú shì lǎoshī, wǒ shì xuésheng. Lǐ Yǒu, nǐ ne?', 'I’m not a teacher. I’m a student. Li You, and you?', 13.3, 22.15, 118.2, 124.2, [
        tok('d2-3-a', '我', 'wǒ', 'I; me', [3], 'Pronouns', 1),
        tok('d2-3-b', '不是', 'bú shì', 'is not', [4, 4], 'Verbs', 1, '不 changes from 4th tone (bù) to 2nd tone (bú) before 是 (4th tone).'),
        tok('d2-3-c', '老师', 'lǎoshī', 'teacher', [3, 1], 'Nouns', 1), punct('d2-3-p1', '，'),
        tok('d2-3-d', '我', 'wǒ', 'I; me', [3], 'Pronouns', 1),
        tok('d2-3-e', '是', 'shì', 'to be', [4], 'Verbs', 1),
        tok('d2-3-f', '学生', 'xuésheng', 'student', [2, 5], 'Nouns', 1, undefined, '个'), punct('d2-3-p2', '。'),
        tok('d2-3-g', '李友', 'Lǐ Yǒu', 'Li You', [3, 3], 'Proper Nouns', 1), punct('d2-3-p3', '，'),
        tok('d2-3-h', '你', 'nǐ', 'you', [3], 'Pronouns', 1),
        tok('d2-3-i', '呢', 'ne', 'and you?', [5], 'Particles', 1), punct('d2-3-p4', '？'),
      ], 'Wang Peng', '不 (bù) shifts to 2nd tone (bú) before a 4th-tone syllable like 是.'),
      line('ic-l1-d2-l4', 4, '我也是学生。你是中国人吗？', 'Wǒ yě shì xuésheng. Nǐ shì Zhōngguórén ma?', 'I’m also a student. Are you Chinese?', 23.85, 29.1, 124.2, 127.2, [
        tok('d2-4-a', '我', 'wǒ', 'I; me', [3], 'Pronouns', 1),
        tok('d2-4-b', '也', 'yě', 'also; too', [3], 'Particles', 1, 'Always goes right before the verb or adjective: 我也是.'),
        tok('d2-4-c', '是', 'shì', 'to be', [4], 'Verbs', 1),
        tok('d2-4-d', '学生', 'xuésheng', 'student', [2, 5], 'Nouns', 1), punct('d2-4-p1', '。'),
        tok('d2-4-e', '你', 'nǐ', 'you', [3], 'Pronouns', 1),
        tok('d2-4-f', '是', 'shì', 'to be', [4], 'Verbs', 1),
        tok('d2-4-g', '中国人', 'Zhōngguórén', 'Chinese person', [1, 2, 2], 'Nouns', 1),
        tok('d2-4-h', '吗', 'ma', 'question particle', [5], 'Particles', 1), punct('d2-4-p2', '？'),
      ], 'Li You', '也 (also) always sits before the verb: 我也是学生.'),
      line('ic-l1-d2-l5', 5, '是，我是北京人。你是美国人吗？', 'Shì, wǒ shì Běijīngrén. Nǐ shì Měiguórén ma?', 'Yes, I’m from Beijing. Are you American?', 30.05, 37.4, 127.2, 131.2, [
        tok('d2-5-a', '是', 'shì', 'yes; to be', [4], 'Verbs', 1), punct('d2-5-p1', '，'),
        tok('d2-5-b', '我', 'wǒ', 'I; me', [3], 'Pronouns', 1),
        tok('d2-5-c', '是', 'shì', 'to be', [4], 'Verbs', 1),
        tok('d2-5-d', '北京人', 'Běijīngrén', 'Beijinger; from Beijing', [3, 1, 2], 'Proper Nouns', 1), punct('d2-5-p2', '。'),
        tok('d2-5-e', '你', 'nǐ', 'you', [3], 'Pronouns', 1),
        tok('d2-5-f', '是', 'shì', 'to be', [4], 'Verbs', 1),
        tok('d2-5-g', '美国人', 'Měiguórén', 'American person', [3, 2, 2], 'Proper Nouns', 1),
        tok('d2-5-h', '吗', 'ma', 'question particle', [5], 'Particles', 1), punct('d2-5-p3', '？'),
      ], 'Wang Peng'),
      line('ic-l1-d2-l6', 6, '是，我是纽约人。', 'Shì, wǒ shì Niǔyuērén.', 'Yes, I’m from New York.', 38.55, 41.95, 131.2, 140.0, [
        tok('d2-6-a', '是', 'shì', 'yes; to be', [4], 'Verbs', 1), punct('d2-6-p1', '，'),
        tok('d2-6-b', '我', 'wǒ', 'I; me', [3], 'Pronouns', 1),
        tok('d2-6-c', '是', 'shì', 'to be', [4], 'Verbs', 1),
        tok('d2-6-d', '纽约人', 'Niǔyuērén', 'New Yorker; from New York', [3, 1, 2], 'Proper Nouns', 1), punct('d2-6-p1b', '。'),
      ], 'Li You'),
    ],
  },

  // ── Track 5: Lesson 1 Dialogue 2 — Vocabulary ─────────────────────────────
  {
    id: 'trk-ic-l1-d2-vocab',
    lessonId: 'les-ic-1',
    bookId: 'integrated-chinese',
    title: 'Dialogue 2 — Vocabulary',
    subtitle: '第一课 · 对话二 · 生词',
    durationSec: 57.24,
    enDurationSec: IC_L1_ENGLISH_WAV_DUR,
    waveform: LESSON1_WAVEFORMS.d2v,
    zhAudioUrl: '/assets/aistudio/IC1_4E_TB_L01_Dialogue2_Vocabulary_9fa2b679.mp3',
    enAudioUrl: IC_L1_ENGLISH_WAV_URL,
    isBuiltIn: true,
    markers: [
      { id: 'm-d2v-1', label: '1–4', timeSec: 5.2 },
      { id: 'm-d2v-5', label: '5–7', timeSec: 29.1 },
    ],
    lines: [
      line('ic-l1-d2v-l0', 1, '第一课。对话二。生词。', 'Dì-yī kè. Duìhuà èr. Shēngcí.', 'Lesson one. Dialogue two. Vocabulary.', 0.4, 4.1, 140.0, 143.0, [
        tok('d2v-0-a', '第一课', 'dì-yī kè', 'Lesson 1', [4, 1, 4], 'Expressions', 1), punct('d2v-0-p1', '。'),
        tok('d2v-0-b', '对话二', 'duìhuà èr', 'Dialogue 2', [4, 4, 4], 'Nouns', 2), punct('d2v-0-p2', '。'),
        tok('d2v-0-c', '生词', 'shēngcí', 'vocabulary; new words', [1, 2], 'Nouns', 2), punct('d2v-0-p3', '。'),
      ], 'Narrator'),
      line('ic-l1-d2v-l1', 2, '一。是。', 'Yī. Shì.', 'One. To be.', 5.2, 9.45, 143.0, 146.0, [
        tok('d2v-1-n', '一', 'yī', 'one', [1], 'Nouns', 1), punct('d2v-1-p1', '。'),
        tok('d2v-1-w', '是', 'shì', 'to be', [4], 'Verbs', 1), punct('d2v-1-p2', '。'),
      ]),
      line('ic-l1-d2v-l2', 3, '二。老师。', 'Èr. Lǎoshī.', 'Two. Teacher.', 10.55, 15.2, 146.0, 149.0, [
        tok('d2v-2-n', '二', 'èr', 'two', [4], 'Nouns', 1), punct('d2v-2-p1', '。'),
        tok('d2v-2-w', '老师', 'lǎoshī', 'teacher', [3, 1], 'Nouns', 1), punct('d2v-2-p2', '。'),
      ]),
      line('ic-l1-d2v-l3', 4, '三。吗。', 'Sān. Ma.', 'Three. Question particle.', 16.5, 22.35, 149.0, 152.0, [
        tok('d2v-3-n', '三', 'sān', 'three', [1], 'Nouns', 1), punct('d2v-3-p1', '。'),
        tok('d2v-3-w', '吗', 'ma', 'question particle', [5], 'Particles', 1), punct('d2v-3-p2', '。'),
      ]),
      line('ic-l1-d2v-l4', 5, '四。不。', 'Sì. Bù.', 'Four. Not. No.', 23.25, 27.75, 152.0, 156.0, [
        tok('d2v-4-n', '四', 'sì', 'four', [4], 'Nouns', 1), punct('d2v-4-p1', '。'),
        tok('d2v-4-w', '不', 'bù', 'not; no', [4], 'Particles', 1), punct('d2v-4-p2', '。'),
      ]),
      line('ic-l1-d2v-l5', 6, '五。学生。', 'Wǔ. Xuésheng.', 'Five. Student.', 29.1, 34.65, 156.0, 159.0, [
        tok('d2v-5-n', '五', 'wǔ', 'five', [3], 'Nouns', 1), punct('d2v-5-p1', '。'),
        tok('d2v-5-w', '学生', 'xuésheng', 'student', [2, 5], 'Nouns', 1), punct('d2v-5-p2', '。'),
      ]),
      line('ic-l1-d2v-l6', 7, '六。也。', 'Liù. Yě.', 'Six. Too. Also.', 35.65, 44.7, 159.0, 162.0, [
        tok('d2v-6-n', '六', 'liù', 'six', [4], 'Nouns', 1), punct('d2v-6-p1', '。'),
        tok('d2v-6-w', '也', 'yě', 'too; also', [3], 'Particles', 1), punct('d2v-6-p2', '。'),
      ]),
      line('ic-l1-d2v-l7', 8, '七。人。', 'Qī. Rén.', 'Seven. People. Person.', 45.75, 52.85, 162.0, 170.0, [
        tok('d2v-7-n', '七', 'qī', 'seven', [1], 'Nouns', 1), punct('d2v-7-p1', '。'),
        tok('d2v-7-w', '人', 'rén', 'people; person', [2], 'Nouns', 1), punct('d2v-7-p2', '。'),
      ]),
    ],
  },

  // ── Track 6: Lesson 1 Dialogue 2 — Proper Nouns ───────────────────────────
  {
    id: 'trk-ic-l1-d2-pn',
    lessonId: 'les-ic-1',
    bookId: 'integrated-chinese',
    title: 'Dialogue 2 — Vocabulary (Proper Nouns)',
    subtitle: '第一课 · 对话二 · 专有名词',
    durationSec: 30.26,
    enDurationSec: IC_L1_ENGLISH_WAV_DUR,
    waveform: LESSON1_WAVEFORMS.d2pn,
    zhAudioUrl: '/assets/aistudio/IC1_4E_TB_L01_Dialogue2_Vocabulary_ProperNouns_3837779a.mp3',
    enAudioUrl: IC_L1_ENGLISH_WAV_URL,
    isBuiltIn: true,
    markers: [
      { id: 'm-d2pn-cn', label: '中国', timeSec: 3.25 },
      { id: 'm-d2pn-bj', label: '北京', timeSec: 8.9 },
      { id: 'm-d2pn-us', label: '美国', timeSec: 14.7 },
      { id: 'm-d2pn-ny', label: '纽约', timeSec: 20.9 },
    ],
    lines: [
      line('ic-l1-d2pn-l0', 1, '专有名词。', 'Zhuānyǒu míngcí.', 'Proper nouns.', 0.65, 2.05, 170.0, 172.0, [
        tok('d2pn-0-a', '专有名词', 'zhuānyǒu míngcí', 'proper nouns', [1, 3, 2, 2], 'Nouns', 2), punct('d2pn-0-p1', '。'),
      ], 'Narrator'),
      line('ic-l1-d2pn-l1', 2, '八。中国。', 'Bā. Zhōngguó.', 'Eight. China.', 3.25, 7.8, 172.0, 175.0, [
        tok('d2pn-1-n', '八', 'bā', 'eight', [1], 'Nouns', 1), punct('d2pn-1-p1', '。'),
        tok('d2pn-1-w', '中国', 'Zhōngguó', 'China', [1, 2], 'Proper Nouns', 1), punct('d2pn-1-p2', '。'),
      ]),
      line('ic-l1-d2pn-l2', 3, '九。北京。', 'Jiǔ. Běijīng.', 'Nine. Beijing.', 8.9, 13.6, 175.0, 178.0, [
        tok('d2pn-2-n', '九', 'jiǔ', 'nine', [3], 'Nouns', 1), punct('d2pn-2-p1', '。'),
        tok('d2pn-2-w', '北京', 'Běijīng', 'Beijing', [3, 1], 'Proper Nouns', 1), punct('d2pn-2-p2', '。'),
      ]),
      line('ic-l1-d2pn-l3', 4, '十。美国。', 'Shí. Měiguó.', 'Ten. America.', 14.7, 19.7, 178.0, 181.0, [
        tok('d2pn-3-n', '十', 'shí', 'ten', [2], 'Nouns', 1), punct('d2pn-3-p1', '。'),
        tok('d2pn-3-w', '美国', 'Měiguó', 'America', [3, 2], 'Proper Nouns', 1), punct('d2pn-3-p2', '。'),
      ]),
      line('ic-l1-d2pn-l4', 5, '十一。纽约。', 'Shíyī. Niǔyuē.', 'Eleven. New York.', 20.9, 26.05, 181.0, IC_L1_ENGLISH_WAV_DUR, [
        tok('d2pn-4-n', '十一', 'shíyī', 'eleven', [2, 1], 'Nouns', 1), punct('d2pn-4-p1', '。'),
        tok('d2pn-4-w', '纽约', 'Niǔyuē', 'New York', [3, 1], 'Proper Nouns', 1), punct('d2pn-4-p2', '。'),
      ]),
    ],
  },
];

/**
 * Extracts all unique Simplified Chinese characters across the given tracks
 * and builds ready-to-study flashcards linked back to their exact source lines.
 */
export function buildSeedCharacterCards(tracks: Track[] = SEED_TRACKS): CharacterCard[] {
  const seen = new Set<string>();
  const cards: CharacterCard[] = [];

  for (const track of tracks) {
    for (const ln of track.lines) {
      // Prioritize dialogue lines first for richer example sentences
      const chars = extractUniqueHanzi(ln.simplified);
      for (const ch of chars) {
        if (seen.has(ch)) continue;
        seen.add(ch);
        cards.push(
          buildCharacterCard(ch, {
            bookId: track.bookId,
            lessonId: track.lessonId,
            trackId: track.id,
            lineId: ln.id,
            zhStart: ln.zhStart,
            zhEnd: ln.zhEnd,
            exampleZh: ln.simplified,
            examplePinyin: ln.pinyin,
            exampleEn: ln.english,
          })
        );
      }
    }
  }

  return cards;
}

/**
 * Derives a clean, deduplicated Simplified vocabulary catalog linked back to exact track & line timestamps.
 */
export function buildVocabFromTracks(tracks: Track[]): VocabItem[] {
  const seen = new Set<string>();
  const items: VocabItem[] = [];

  for (const track of tracks) {
    for (const line of track.lines) {
      for (const token of line.tokens) {
        if (token.isPunctuation || !token.simplified.trim() || !token.english.trim()) continue;
        const key = `${token.simplified}::${token.pinyin.toLowerCase().trim()}`;
        if (seen.has(key)) continue;
        seen.add(key);

        items.push({
          id: `v-${track.id}-${token.id}`,
          simplified: token.simplified,
          pinyin: token.pinyin,
          english: token.english,
          tones: token.tones,
          category: token.category,
          hskLevel: token.hskLevel ?? 1,
          usageNote: token.grammarNote ?? line.grammarNote ?? line.english,
          measureWord: token.measureWord,
          sandhi: token.sandhi,
          bookId: track.bookId,
          lessonId: track.lessonId,
          trackId: track.id,
          lineId: line.id,
          zhStart: line.zhStart,
          zhEnd: line.zhEnd,
        });
      }
    }
  }

  return items;
}

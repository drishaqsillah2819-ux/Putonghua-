/**
 * Built-in Simplified Chinese character metadata dictionary:
 * radical, radical meaning, stroke count, tone, parts, memory trick (not history),
 * common compound words, and short example sentence.
 * Used automatically whenever the user uploads lessons/transcripts or adds characters.
 */
import type { CharacterBreakdown, CharacterCard, CommonWord, ToneNumber } from '../types/studio';
import { toSimplified } from './t2s';

interface CharEntry {
  p: string;
  tone: ToneNumber;
  rad: string;
  radM: string;
  st: number;
  m: string;
  parts?: string;
  trick?: string;
  words?: CommonWord[];
  ex?: { zh: string; pinyin: string; en: string };
}

export const CHAR_DICTIONARY: Record<string, CharEntry> = {
  你: {
    p: 'nǐ', tone: 3, rad: '亻', radM: 'person', st: 7, m: 'you',
    parts: '亻 (person) + 尔 (near you)',
    trick: 'A person standing right next to you—that is “you”.',
    words: [{ zh: '你好', pinyin: 'nǐ hǎo', en: 'hello' }, { zh: '你们', pinyin: 'nǐmen', en: 'you (plural)' }],
    ex: { zh: '你好吗？', pinyin: 'Nǐ hǎo ma?', en: 'How are you?' },
  },
  好: {
    p: 'hǎo', tone: 3, rad: '女', radM: 'woman', st: 6, m: 'good; well',
    parts: '女 (woman) + 子 (child)',
    trick: 'A mother together with her child represents everything good.',
    words: [{ zh: '好吗', pinyin: 'hǎo ma', en: 'okay?' }, { zh: '好吃', pinyin: 'hǎochī', en: 'delicious' }],
    ex: { zh: '今天很好。', pinyin: 'Jīntiān hěn hǎo.', en: 'Today is very good.' },
  },
  我: {
    p: 'wǒ', tone: 3, rad: '戈', radM: 'halberd', st: 7, m: 'I; me',
    parts: '手 (hand) + 戈 (spear)',
    trick: 'Pointing right at yourself with strong confidence: “I / me”.',
    words: [{ zh: '我们', pinyin: 'wǒmen', en: 'we; us' }, { zh: '我的', pinyin: 'wǒ de', en: 'my; mine' }],
    ex: { zh: '我学中文。', pinyin: 'Wǒ xué Zhōngwén.', en: 'I study Chinese.' },
  },
  们: {
    p: 'men', tone: 5, rad: '亻', radM: 'person', st: 5, m: 'plural marker for people',
    parts: '亻 (person) + 门 (door)',
    trick: 'People gathered together outside a door make a plural group.',
    words: [{ zh: '我们', pinyin: 'wǒmen', en: 'we; us' }, { zh: '他们', pinyin: 'tāmen', en: 'they' }],
  },
  叫: {
    p: 'jiào', tone: 4, rad: '口', radM: 'mouth', st: 5, m: 'to be called; to call',
    parts: '口 (mouth) + 丩 (calling line)',
    trick: 'An open mouth (口) sending out a crisp sound (丩) to call someone by name.',
    words: [{ zh: '叫做', pinyin: 'jiàozuò', en: 'to be called' }, { zh: '叫好', pinyin: 'jiào hǎo', en: 'to cheer; applaud' }],
    ex: { zh: '你叫什么名字？', pinyin: 'Nǐ jiào shénme míngzi?', en: 'What is your name?' },
  },
  什: {
    p: 'shén', tone: 2, rad: '亻', radM: 'person', st: 4, m: 'what (used in 什么)',
    parts: '亻 (person) + 十 (ten)',
    trick: 'A person pointing at ten choices asking “what?”',
    words: [{ zh: '什么', pinyin: 'shénme', en: 'what' }],
    ex: { zh: '这是什么？', pinyin: 'Zhè shì shénme?', en: 'What is this?' },
  },
  么: {
    p: 'me', tone: 5, rad: '丿', radM: 'slash', st: 3, m: 'question/suffix particle',
    parts: '丿 (lean) + 厶 (hook)',
    trick: 'A light curling tail that attaches to 什, 怎, and 那.',
    words: [{ zh: '什么', pinyin: 'shénme', en: 'what' }, { zh: '怎么', pinyin: 'zěnme', en: 'how' }],
  },
  名: {
    p: 'míng', tone: 2, rad: '口', radM: 'mouth', st: 6, m: 'name; famous',
    parts: '夕 (evening) + 口 (mouth)',
    trick: 'In the dark evening, you use your mouth to call out someone’s name.',
    words: [{ zh: '名字', pinyin: 'míngzi', en: 'name' }, { zh: '有名', pinyin: 'yǒumíng', en: 'famous' }],
  },
  字: {
    p: 'zì', tone: 4, rad: '子', radM: 'child', st: 6, m: 'character; word',
    parts: '宀 (roof) + 子 (child)',
    trick: 'A child studying characters quietly under a roof.',
    words: [{ zh: '汉字', pinyin: 'hànzì', en: 'Chinese character' }, { zh: '名字', pinyin: 'míngzi', en: 'name' }],
  },
  生: {
    p: 'shēng', tone: 1, rad: '生', radM: 'life', st: 5, m: 'life; born; student',
    parts: 'sprout growing straight out of the earth',
    trick: 'A fresh green sprout pushing up from soil means life and growth.',
    words: [{ zh: '学生', pinyin: 'xuésheng', en: 'student' }, { zh: '医生', pinyin: 'yīshēng', en: 'doctor' }],
  },
  医: {
    p: 'yī', tone: 1, rad: '匚', radM: 'box', st: 7, m: 'medicine; doctor',
    parts: '匚 (medicine box) + 矢 (arrow)',
    trick: 'An open medical kit ready to treat an arrow wound.',
    words: [{ zh: '医生', pinyin: 'yīshēng', en: 'doctor' }, { zh: '医院', pinyin: 'yīyuàn', en: 'hospital' }],
    ex: { zh: '她是医生。', pinyin: 'Tā shì yīshēng.', en: 'She is a doctor.' },
  },
  吗: {
    p: 'ma', tone: 5, rad: '口', radM: 'mouth', st: 6, m: 'yes/no question particle',
    parts: '口 (mouth) + 马 (horse sound)',
    trick: 'A mouth (口) borrowing the horse (马) sound to turn any sentence into a yes/no question.',
    words: [{ zh: '好吗', pinyin: 'hǎo ma', en: 'is that okay?' }, { zh: '是吗', pinyin: 'shì ma', en: 'is that so?' }],
  },
  呢: {
    p: 'ne', tone: 5, rad: '口', radM: 'mouth', st: 8, m: 'what about...? particle',
    parts: '口 (mouth) + 尼 (bouncing back)',
    trick: 'A mouth tossing a question right back at someone: “and you?”',
    words: [{ zh: '你呢', pinyin: 'nǐ ne', en: 'and you?' }],
  },
  请: { p: 'qǐng', tone: 3, rad: '讠', radM: 'speech', st: 10, m: 'please; invite', parts: '讠 (speech) + 青 (fresh/green)', trick: 'Fresh, polite words begin with “please”.' },
  问: { p: 'wèn', tone: 4, rad: '门', radM: 'gate', st: 6, m: 'to ask', parts: '门 (doorway) + 口 (mouth)', trick: 'Calling with your mouth through a doorway to ask a question.' },
  贵: {
    p: 'guì', tone: 4, rad: '贝', radM: 'shell/value', st: 9, m: 'honorable; expensive',
    parts: '中 (middle) + 一 (one) + 贝 (shell/treasure)',
    trick: 'A single treasured shell (贝) held high—honorable and valuable.',
    words: [{ zh: '贵姓', pinyin: 'guìxìng', en: 'honorable surname' }, { zh: '很贵', pinyin: 'hěn guì', en: 'very expensive' }],
    ex: { zh: '请问，你贵姓？', pinyin: 'Qǐngwèn, nǐ guìxìng?', en: 'May I ask your surname?' },
  },
  姓: {
    p: 'xìng', tone: 4, rad: '女', radM: 'woman', st: 8, m: 'surname; family name',
    parts: '女 (woman) + 生 (birth)',
    trick: 'Long ago, family names (生 birth) passed through the mother’s line (女).',
    words: [{ zh: '贵姓', pinyin: 'guìxìng', en: 'honorable surname' }, { zh: '姓王', pinyin: 'xìng Wáng', en: 'surnamed Wang' }],
    ex: { zh: '我姓李。', pinyin: 'Wǒ xìng Lǐ.', en: 'My surname is Li.' },
  },
  是: {
    p: 'shì', tone: 4, rad: '日', radM: 'sun', st: 9, m: 'to be',
    parts: '日 (sun) + 疋 (straight/correct)',
    trick: 'Under the clear light of the sun (日), what is right and true simply “is”.',
    words: [{ zh: '是不是', pinyin: 'shì bu shì', en: 'is it or not' }, { zh: '是吗', pinyin: 'shì ma', en: 'really?' }],
    ex: { zh: '我是学生。', pinyin: 'Wǒ shì xuésheng.', en: 'I am a student.' },
  },
  一: {
    p: 'yī', tone: 1, rad: '一', radM: 'one', st: 1, m: 'one; single',
    parts: 'One single horizontal brush stroke',
    trick: 'A single straight line drawn across the page: number one.',
    words: [{ zh: '第一', pinyin: 'dì-yī', en: 'first' }, { zh: '一样', pinyin: 'yíyàng', en: 'the same' }],
  },
  不: {
    p: 'bù', tone: 4, rad: '一', radM: 'one', st: 4, m: 'not; no',
    parts: '一 (ceiling/stop line) + sprout stopping beneath',
    trick: 'A flat line blocking upward growth signals “no / not”.',
    words: [{ zh: '不是', pinyin: 'bú shì', en: 'is not' }, { zh: '不错', pinyin: 'búcuò', en: 'pretty good' }],
    ex: { zh: '我不是老师。', pinyin: 'Wǒ bú shì lǎoshī.', en: 'I am not a teacher.' },
  },
  客: { p: 'kè', tone: 4, rad: '宀', radM: 'roof', st: 9, m: 'guest; polite' },
  气: { p: 'qì', tone: 4, rad: '气', radM: 'air/steam', st: 4, m: 'air; spirit' },
  杯: { p: 'bēi', tone: 1, rad: '木', radM: 'wood', st: 8, m: 'cup; glass' },
  茶: { p: 'chá', tone: 2, rad: '艹', radM: 'grass', st: 9, m: 'tea' },
  咖: { p: 'kā', tone: 1, rad: '口', radM: 'mouth', st: 8, m: 'coffee (translit.)' },
  啡: { p: 'fēi', tone: 1, rad: '口', radM: 'mouth', st: 11, m: 'coffee (translit.)' },
  喝: { p: 'hē', tone: 1, rad: '口', radM: 'mouth', st: 12, m: 'to drink' },
  水: { p: 'shuǐ', tone: 3, rad: '水', radM: 'water', st: 4, m: 'water' },
  想: { p: 'xiǎng', tone: 3, rad: '心', radM: 'heart', st: 13, m: 'to want; think' },
  要: { p: 'yào', tone: 4, rad: '覀', radM: 'cover', st: 9, m: 'to want; need' },
  今: { p: 'jīn', tone: 1, rad: '人', radM: 'person', st: 4, m: 'today; now' },
  天: { p: 'tiān', tone: 1, rad: '大', radM: 'big', st: 4, m: 'day; sky' },
  明: { p: 'míng', tone: 2, rad: '日', radM: 'sun', st: 8, m: 'bright; tomorrow' },
  冷: { p: 'lěng', tone: 3, rad: '冫', radM: 'ice', st: 7, m: 'cold' },
  热: { p: 'rè', tone: 4, rad: '灬', radM: 'fire', st: 10, m: 'hot' },
  下: { p: 'xià', tone: 4, rad: '一', radM: 'one', st: 3, m: 'down; below' },
  雨: { p: 'yǔ', tone: 3, rad: '雨', radM: 'rain', st: 8, m: 'rain' },
  了: { p: 'le', tone: 5, rad: '乛', radM: 'hook', st: 2, m: 'aspect particle' },
  的: { p: 'de', tone: 5, rad: '白', radM: 'white', st: 8, m: 'possessive particle' },
  在: { p: 'zài', tone: 4, rad: '土', radM: 'earth', st: 6, m: 'at; in' },
  去: { p: 'qù', tone: 4, rad: '厶', radM: 'private', st: 5, m: 'to go' },
  回: { p: 'huí', tone: 2, rad: '囗', radM: 'enclosure', st: 6, m: 'to return' },
  家: { p: 'jiā', tone: 1, rad: '宀', radM: 'roof', st: 10, m: 'home; family' },
  学: { p: 'xué', tone: 2, rad: '子', radM: 'child', st: 8, m: 'to study', words: [{ zh: '学习', pinyin: 'xuéxí', en: 'to study' }, { zh: '学生', pinyin: 'xuésheng', en: 'student' }] },
  习: { p: 'xí', tone: 2, rad: '乙', radM: 'second', st: 3, m: 'to practice' },
  中: {
    p: 'zhōng', tone: 1, rad: '丨', radM: 'line', st: 4, m: 'middle; China',
    parts: '口 (box) + 丨 (line straight through center)',
    trick: 'A vertical line piercing dead center through a box—the middle.',
    words: [{ zh: '中国', pinyin: 'Zhōngguó', en: 'China' }, { zh: '中文', pinyin: 'Zhōngwén', en: 'Chinese' }],
    ex: { zh: '你是中国人吗？', pinyin: 'Nǐ shì Zhōngguórén ma?', en: 'Are you Chinese?' },
  },
  国: {
    p: 'guó', tone: 2, rad: '囗', radM: 'enclosure', st: 8, m: 'country; nation',
    parts: '囗 (border walls) + 玉 (jade treasure)',
    trick: 'A precious piece of jade (玉) protected inside borders (囗) makes a nation.',
    words: [{ zh: '中国', pinyin: 'Zhōngguó', en: 'China' }, { zh: '美国', pinyin: 'Měiguó', en: 'America' }],
    ex: { zh: '我喜欢中国。', pinyin: 'Wǒ xǐhuan Zhōngguó.', en: 'I like China.' },
  },
  人: {
    p: 'rén', tone: 2, rad: '人', radM: 'person', st: 2, m: 'person; people',
    parts: 'Two strokes leaning together like legs walking',
    trick: 'Two balanced strokes supporting each other like a walking person.',
    words: [{ zh: '中国人', pinyin: 'Zhōngguórén', en: 'Chinese person' }, { zh: '美国人', pinyin: 'Měiguórén', en: 'American person' }],
    ex: { zh: '我是北京人。', pinyin: 'Wǒ shì Běijīngrén.', en: 'I am from Beijing.' },
  },
  他: { p: 'tā', tone: 1, rad: '亻', radM: 'person', st: 5, m: 'he; him' },
  她: { p: 'tā', tone: 1, rad: '女', radM: 'woman', st: 6, m: 'she; her' },
  有: { p: 'yǒu', tone: 3, rad: '月', radM: 'moon', st: 6, m: 'to have; there is' },
  个: { p: 'gè', tone: 4, rad: '人', radM: 'person', st: 3, m: 'general measure word' },
  很: { p: 'hěn', tone: 3, rad: '彳', radM: 'step', st: 9, m: 'very' },
  这: { p: 'zhè', tone: 4, rad: '辶', radM: 'walk', st: 7, m: 'this' },
  那: { p: 'nà', tone: 4, rad: '阝', radM: 'city', st: 6, m: 'that' },
  大: { p: 'dà', tone: 4, rad: '大', radM: 'big', st: 3, m: 'big; large' },
  也: {
    p: 'yě', tone: 3, rad: '乙', radM: 'second', st: 3, m: 'also; too',
    parts: 'Curving stroke + cross bar',
    trick: 'Looks like a relaxed shrug saying “me too!”.',
    words: [{ zh: '也是', pinyin: 'yě shì', en: 'is also' }, { zh: '我也', pinyin: 'wǒ yě', en: 'I also' }],
    ex: { zh: '我也是学生。', pinyin: 'Wǒ yě shì xuésheng.', en: 'I am also a student.' },
  },
  和: { p: 'hé', tone: 2, rad: '口', radM: 'mouth', st: 8, m: 'and; with' },
  老: {
    p: 'lǎo', tone: 3, rad: '老', radM: 'old', st: 6, m: 'old; experienced',
    parts: '耂 (aged person leaning on a cane) + 匕 (seat)',
    trick: 'A respected elder seated comfortably after years of wisdom.',
    words: [{ zh: '老师', pinyin: 'lǎoshī', en: 'teacher' }],
    ex: { zh: '你是老师吗？', pinyin: 'Nǐ shì lǎoshī ma?', en: 'Are you a teacher?' },
  },
  师: {
    p: 'shī', tone: 1, rad: '巾', radM: 'cloth', st: 6, m: 'teacher; master',
    parts: '刂 (sharp guide) + 巾 (banner/cloth)',
    trick: 'A master holding up a guiding banner (巾) to lead students forward.',
    words: [{ zh: '老师', pinyin: 'lǎoshī', en: 'teacher' }],
    ex: { zh: '王老师好。', pinyin: 'Wáng lǎoshī hǎo.', en: 'Hello, Teacher Wang.' },
  },
  文: { p: 'wén', tone: 2, rad: '文', radM: 'script', st: 4, m: 'language; text' },
  朋: {
    p: 'péng', tone: 2, rad: '月', radM: 'moon', st: 8, m: 'friend',
    parts: '月 (moon) + 月 (moon)',
    trick: 'Two moons rising side by side—close friends walking together.',
    words: [{ zh: '朋友', pinyin: 'péngyou', en: 'friend' }, { zh: '王朋', pinyin: 'Wáng Péng', en: 'Wang Peng' }],
    ex: { zh: '我叫王朋。', pinyin: 'Wǒ jiào Wáng Péng.', en: 'My name is Wang Peng.' },
  },
  友: {
    p: 'yǒu', tone: 3, rad: '又', radM: 'right hand', st: 4, m: 'friend',
    parts: '𠂇 (left hand) + 又 (right hand)',
    trick: 'Two hands reaching out to shake warmly—that is a friend.',
    words: [{ zh: '朋友', pinyin: 'péngyou', en: 'friend' }, { zh: '李友', pinyin: 'Lǐ Yǒu', en: 'Li You' }],
    ex: { zh: '我叫李友。', pinyin: 'Wǒ jiào Lǐ Yǒu.', en: 'My name is Li You.' },
  },
  高: { p: 'gāo', tone: 1, rad: '高', radM: 'tall', st: 10, m: 'tall; high' },
  兴: { p: 'xìng', tone: 4, rad: '八', radM: 'eight', st: 6, m: 'happy; mood' },
  认: { p: 'rèn', tone: 4, rad: '讠', radM: 'speech', st: 4, m: 'to recognize' },
  识: { p: 'shi', tone: 5, rad: '讠', radM: 'speech', st: 7, m: 'to know' },
  说: { p: 'shuō', tone: 1, rad: '讠', radM: 'speech', st: 9, m: 'to speak; say' },
  听: { p: 'tīng', tone: 1, rad: '口', radM: 'mouth', st: 7, m: 'to listen' },
  看: { p: 'kàn', tone: 4, rad: '目', radM: 'eye', st: 9, m: 'to look; read' },
  写: { p: 'xiě', tone: 3, rad: '冖', radM: 'cover', st: 5, m: 'to write' },
  读: { p: 'dú', tone: 2, rad: '讠', radM: 'speech', st: 10, m: 'to read aloud' },
  汉: { p: 'hàn', tone: 4, rad: '氵', radM: 'water', st: 5, m: 'Han Chinese' },
  语: { p: 'yǔ', tone: 3, rad: '讠', radM: 'speech', st: 9, m: 'language' },
  书: { p: 'shū', tone: 1, rad: '乛', radM: 'hook', st: 4, m: 'book' },
  本: { p: 'běn', tone: 3, rad: '木', radM: 'wood', st: 5, m: 'measure for books' },
  买: { p: 'mǎi', tone: 3, rad: '乛', radM: 'hook', st: 6, m: 'to buy' },
  卖: { p: 'mài', tone: 4, rad: '十', radM: 'ten', st: 8, m: 'to sell' },
  钱: { p: 'qián', tone: 2, rad: '钅', radM: 'metal', st: 10, m: 'money' },
  块: { p: 'kuài', tone: 4, rad: '土', radM: 'earth', st: 7, m: 'yuan; piece' },
  多: { p: 'duō', tone: 1, rad: '夕', radM: 'evening', st: 6, m: 'many; much' },
  少: { p: 'shǎo', tone: 3, rad: '小', radM: 'small', st: 4, m: 'few; little' },
  吃: { p: 'chī', tone: 1, rad: '口', radM: 'mouth', st: 6, m: 'to eat' },
  饭: { p: 'fàn', tone: 4, rad: '饣', radM: 'food', st: 7, m: 'meal; rice' },
  早: { p: 'zǎo', tone: 3, rad: '日', radM: 'sun', st: 6, m: 'early; morning' },
  晚: { p: 'wǎn', tone: 3, rad: '日', radM: 'sun', st: 11, m: 'evening; late' },
  点: { p: 'diǎn', tone: 3, rad: '灬', radM: 'fire', st: 9, m: 'o’clock; order' },
  时: { p: 'shí', tone: 2, rad: '日', radM: 'sun', st: 7, m: 'time' },
  间: { p: 'jiān', tone: 1, rad: '门', radM: 'gate', st: 7, m: 'interval; room' },
  车: { p: 'chē', tone: 1, rad: '车', radM: 'vehicle', st: 4, m: 'vehicle; train' },
  站: { p: 'zhàn', tone: 4, rad: '立', radM: 'stand', st: 10, m: 'station; to stand' },
  票: { p: 'piào', tone: 4, rad: '示', radM: 'spirit', st: 11, m: 'ticket' },
  路: { p: 'lù', tone: 4, rad: '足', radM: 'foot', st: 13, m: 'road; path' },
  走: { p: 'zǒu', tone: 3, rad: '走', radM: 'walk', st: 7, m: 'to walk' },
  左: { p: 'zuǒ', tone: 3, rad: '工', radM: 'work', st: 5, m: 'left' },
  右: { p: 'yòu', tone: 4, rad: '口', radM: 'mouth', st: 5, m: 'right' },
  谢: { p: 'xiè', tone: 4, rad: '讠', radM: 'speech', st: 12, m: 'to thank' },
  吧: { p: 'ba', tone: 5, rad: '口', radM: 'mouth', st: 7, m: 'suggestion particle' },
  没: { p: 'méi', tone: 2, rad: '氵', radM: 'water', st: 7, m: 'not have' },
  关: { p: 'guān', tone: 1, rad: '八', radM: 'eight', st: 6, m: 'to close; concern' },
  系: { p: 'xì', tone: 4, rad: '糸', radM: 'silk', st: 7, m: 'system; relation' },
  会: { p: 'huì', tone: 4, rad: '人', radM: 'person', st: 6, m: 'can; meeting' },
  能: { p: 'néng', tone: 2, rad: '月', radM: 'moon', st: 10, m: 'to be able to' },
  帮: { p: 'bāng', tone: 1, rad: '巾', radM: 'cloth', st: 9, m: 'to help' },
  忙: { p: 'máng', tone: 2, rad: '忄', radM: 'heart', st: 6, m: 'busy' },
  再: { p: 'zài', tone: 4, rad: '冂', radM: 'down box', st: 6, m: 'again' },
  见: { p: 'jiàn', tone: 4, rad: '见', radM: 'see', st: 4, m: 'to see; meet' },
  爱: { p: 'ài', tone: 4, rad: '爫', radM: 'claw', st: 10, m: 'to love' },
  电: { p: 'diàn', tone: 4, rad: '田', radM: 'field', st: 5, m: 'electric' },
  话: { p: 'huà', tone: 4, rad: '讠', radM: 'speech', st: 8, m: 'speech; word' },
  普: { p: 'pǔ', tone: 3, rad: '日', radM: 'sun', st: 12, m: 'general; common' },
  通: { p: 'tōng', tone: 1, rad: '辶', radM: 'walk', st: 10, m: 'through; connected' },
  // Integrated Chinese Lesson 1 complete Simplified set
  第: {
    p: 'dì', tone: 4, rad: '竹', radM: 'bamboo', st: 11, m: 'ordinal prefix (-th)',
    parts: '竹 (bamboo slips) + 弟 (sequence)',
    trick: 'Numbered bamboo book slips stacked in order: first, second, third.',
    words: [{ zh: '第一', pinyin: 'dì-yī', en: 'first' }, { zh: '第一课', pinyin: 'dì-yī kè', en: 'Lesson 1' }],
  },
  课: {
    p: 'kè', tone: 4, rad: '讠', radM: 'speech', st: 10, m: 'lesson; class',
    parts: '讠 (speech) + 果 (fruit/result)',
    trick: 'Words (讠) that yield fruitful (果) learning make a lesson.',
    words: [{ zh: '第一课', pinyin: 'dì-yī kè', en: 'Lesson 1' }, { zh: '上课', pinyin: 'shàngkè', en: 'attend class' }],
  },
  对: {
    p: 'duì', tone: 4, rad: '寸', radM: 'inch', st: 5, m: 'correct; toward; pair',
    parts: '又 (hand) + 寸 (measure)',
    trick: 'Two sides measured neatly across from each other—matching and right.',
    words: [{ zh: '对话', pinyin: 'duìhuà', en: 'dialogue' }, { zh: '对不起', pinyin: 'duìbuqǐ', en: 'sorry' }],
  },
  互: {
    p: 'hù', tone: 4, rad: '二', radM: 'two', st: 4, m: 'mutual; each other',
    parts: 'Two interlocking hooks between top and bottom bars',
    trick: 'Two hands clasping mutually back and forth.',
    words: [{ zh: '互相', pinyin: 'hùxiāng', en: 'each other' }],
  },
  致: {
    p: 'zhì', tone: 4, rad: '至', radM: 'arrive', st: 10, m: 'to send; deliver',
    parts: '至 (arrive) + 攵 (action)',
    trick: 'Guiding a message straight until it arrives warmly.',
    words: [{ zh: '互致问候', pinyin: 'hùzhì wènhòu', en: 'exchange greetings' }],
  },
  候: {
    p: 'hòu', tone: 4, rad: '亻', radM: 'person', st: 10, m: 'time; wait; greet',
    parts: '亻 (person) + 丨 (stand) + 矢 (direction)',
    trick: 'A person standing alert to greet a guest arriving.',
    words: [{ zh: '问候', pinyin: 'wènhòu', en: 'greetings' }, { zh: '时候', pinyin: 'shíhou', en: 'time; moment' }],
  },
  李: {
    p: 'Lǐ', tone: 3, rad: '木', radM: 'wood/tree', st: 7, m: 'Li (surname); plum',
    parts: '木 (tree) + 子 (child)',
    trick: 'A child (子) reaching up under a sweet plum tree (木).',
    words: [{ zh: '李友', pinyin: 'Lǐ Yǒu', en: 'Li You' }, { zh: '李小姐', pinyin: 'Lǐ xiǎojiě', en: 'Miss Li' }],
    ex: { zh: '我姓李。', pinyin: 'Wǒ xìng Lǐ.', en: 'My surname is Li.' },
  },
  小: {
    p: 'xiǎo', tone: 3, rad: '小', radM: 'small', st: 3, m: 'small; little',
    parts: 'Center hook divided neatly left and right',
    trick: 'Splitting one piece into tiny bits left and right makes it small.',
    words: [{ zh: '小姐', pinyin: 'xiǎojiě', en: 'Miss' }, { zh: '小时', pinyin: 'xiǎoshí', en: 'hour' }],
    ex: { zh: '李小姐，你叫什么名字？', pinyin: 'Lǐ xiǎojiě, nǐ jiào shénme míngzi?', en: 'Miss Li, what is your name?' },
  },
  姐: {
    p: 'jiě', tone: 3, rad: '女', radM: 'woman', st: 8, m: 'older sister; miss',
    parts: '女 (woman) + 且 (stacked shelves)',
    trick: 'A woman (女) who stands tall like stacked books—an older sister.',
    words: [{ zh: '小姐', pinyin: 'xiǎojiě', en: 'Miss; young lady' }, { zh: '姐姐', pinyin: 'jiějie', en: 'older sister' }],
  },
  王: {
    p: 'Wáng', tone: 2, rad: '王', radM: 'king', st: 4, m: 'Wang (surname); king',
    parts: '三 (heaven, humanity, earth) + 丨 (connecting pillar)',
    trick: 'Three horizontal layers linked by one vertical pillar—the king unites them all.',
    words: [{ zh: '王朋', pinyin: 'Wáng Péng', en: 'Wang Peng' }, { zh: '王先生', pinyin: 'Wáng xiānsheng', en: 'Mr Wang' }],
    ex: { zh: '我姓王。', pinyin: 'Wǒ xìng Wáng.', en: 'My surname is Wang.' },
  },
  先: {
    p: 'xiān', tone: 1, rad: '儿', radM: 'legs', st: 6, m: 'first; ahead',
    parts: '土 (earth/step) + 儿 (walking legs)',
    trick: 'Legs stepping ahead of everyone else—going first.',
    words: [{ zh: '先生', pinyin: 'xiānsheng', en: 'Mr; husband; teacher' }],
    ex: { zh: '王先生，你是老师吗？', pinyin: 'Wáng xiānsheng, nǐ shì lǎoshī ma?', en: 'Mr Wang, are you a teacher?' },
  },
  词: {
    p: 'cí', tone: 2, rad: '讠', radM: 'speech', st: 7, m: 'word; phrase',
    parts: '讠 (speech) + 司 (manage)',
    trick: 'Speech (讠) organized neatly into a single usable word.',
    words: [{ zh: '生词', pinyin: 'shēngcí', en: 'new vocabulary' }],
  },
  专: {
    p: 'zhuān', tone: 1, rad: '一', radM: 'one', st: 4, m: 'special; proper',
    parts: 'Two bars + one steady loop underneath',
    trick: 'Focused on one dedicated spot—special and proper.',
    words: [{ zh: '专有名词', pinyin: 'zhuānyǒu míngcí', en: 'proper noun' }],
  },
  询: {
    p: 'xún', tone: 2, rad: '讠', radM: 'speech', st: 8, m: 'to inquire; ask',
    parts: '讠 (speech) + 旬 (ten-day cycle)',
    trick: 'Speaking carefully to ask and inquire about details.',
    words: [{ zh: '询问', pinyin: 'xúnwèn', en: 'to ask about' }],
  },
  籍: {
    p: 'jí', tone: 2, rad: '竹', radM: 'bamboo', st: 20, m: 'register; nationality',
    parts: '竹 (bamboo ledger) + 耤 (record)',
    trick: 'A bamboo ledger recording where someone belongs—their nationality.',
    words: [{ zh: '国籍', pinyin: 'guójí', en: 'nationality' }],
  },
  二: {
    p: 'èr', tone: 4, rad: '二', radM: 'two', st: 2, m: 'two',
    parts: 'Two parallel horizontal brush strokes',
    trick: 'Simply two clean horizontal lines: number two.',
    words: [{ zh: '第二', pinyin: 'dì-èr', en: 'second' }],
  },
  三: {
    p: 'sān', tone: 1, rad: '一', radM: 'one', st: 3, m: 'three',
    parts: 'Three horizontal brush strokes',
    trick: 'Three stacked lines representing heaven, earth, and humanity.',
  },
  四: {
    p: 'sì', tone: 4, rad: '囗', radM: 'enclosure', st: 5, m: 'four',
    parts: '囗 (box) + 儿 (legs inside)',
    trick: 'Four walls of a neat square window.',
  },
  五: {
    p: 'wǔ', tone: 3, rad: '二', radM: 'two', st: 4, m: 'five',
    parts: 'Top & bottom bars crossed inside',
    trick: 'Lines intersecting neatly to count to five.',
  },
  六: {
    p: 'liù', tone: 4, rad: '八', radM: 'eight', st: 4, m: 'six',
    parts: '亠 (roof top) + 八 (two legs)',
    trick: 'A little hat above two open legs: number six.',
  },
  七: {
    p: 'qī', tone: 1, rad: '一', radM: 'one', st: 2, m: 'seven',
    parts: 'Cross bar + curved hook',
    trick: 'Flip it upside down and it resembles a 7.',
  },
  八: {
    p: 'bā', tone: 1, rad: '八', radM: 'eight', st: 2, m: 'eight',
    parts: 'Two strokes dividing outward',
    trick: 'Two open arms spreading wide apart: number eight.',
  },
  九: {
    p: 'jiǔ', tone: 3, rad: '乙', radM: 'second', st: 2, m: 'nine',
    parts: 'Curved sweep + hooked turn',
    trick: 'A bending elbow reaching upward toward ten.',
  },
  十: {
    p: 'shí', tone: 2, rad: '十', radM: 'ten', st: 2, m: 'ten',
    parts: 'Horizontal line crossed by vertical line',
    trick: 'Two crossed lines marking a full count of ten.',
    words: [{ zh: '十一', pinyin: 'shíyī', en: 'eleven' }, { zh: '十二', pinyin: 'shí’èr', en: 'twelve' }],
  },
  北: {
    p: 'běi', tone: 3, rad: '匕', radM: 'spoon/figure', st: 5, m: 'north',
    parts: 'Two figures sitting back-to-back',
    trick: 'Two people facing away from each other to shield against the cold north wind.',
    words: [{ zh: '北京', pinyin: 'Běijīng', en: 'Beijing' }, { zh: '北京人', pinyin: 'Běijīngrén', en: 'Beijinger' }],
    ex: { zh: '我是北京人。', pinyin: 'Wǒ shì Běijīngrén.', en: 'I am from Beijing.' },
  },
  京: {
    p: 'jīng', tone: 1, rad: '亠', radM: 'lid', st: 8, m: 'capital city',
    parts: '亠 (tower roof) + 口 (window) + 小 (base)',
    trick: 'A tall grand tower rising above the gate of the capital city.',
    words: [{ zh: '北京', pinyin: 'Běijīng', en: 'Beijing' }],
    ex: { zh: '我是北京人。', pinyin: 'Wǒ shì Běijīngrén.', en: 'I am from Beijing.' },
  },
  美: {
    p: 'měi', tone: 3, rad: '羊', radM: 'sheep', st: 9, m: 'beautiful; America',
    parts: '羊 (sheep) + 大 (big)',
    trick: 'A big (大) plump sheep (羊) symbolized beauty and abundance.',
    words: [{ zh: '美国', pinyin: 'Měiguó', en: 'America' }, { zh: '美国人', pinyin: 'Měiguórén', en: 'American' }],
    ex: { zh: '你是美国人吗？', pinyin: 'Nǐ shì Měiguórén ma?', en: 'Are you American?' },
  },
  纽: {
    p: 'niǔ', tone: 3, rad: '纟', radM: 'silk thread', st: 7, m: 'knot; button; New (York)',
    parts: '纟 (thread) + 丑 (twist)',
    trick: 'A twisted loop of silk thread forming a button knot.',
    words: [{ zh: '纽约', pinyin: 'Niǔyuē', en: 'New York' }],
    ex: { zh: '我是纽约人。', pinyin: 'Wǒ shì Niǔyuērén.', en: 'I am from New York.' },
  },
  约: {
    p: 'yuē', tone: 1, rad: '纟', radM: 'silk thread', st: 6, m: 'appointment; (New) York',
    parts: '纟 (thread) + 勺 (ladle/hook)',
    trick: 'Tying a neat silk knot on a hook to mark a promise or appointment.',
    words: [{ zh: '纽约', pinyin: 'Niǔyuē', en: 'New York' }],
    ex: { zh: '我是纽约人。', pinyin: 'Wǒ shì Niǔyuērén.', en: 'I am from New York.' },
  },
};

export function getCharBreakdown(
  simplified: string,
  pinyin: string,
  tones: ToneNumber[]
): CharacterBreakdown[] {
  const clean = toSimplified(simplified);
  const sChars = Array.from(clean);
  const syllables = pinyin
    .trim()
    .split(/[\s-]+/)
    .filter(Boolean);
  const aligned = syllables.length === sChars.length;

  return sChars.map((ch, idx) => {
    const entry = CHAR_DICTIONARY[ch];
    const tone: ToneNumber = tones[idx] ?? entry?.tone ?? 5;
    return {
      char: ch,
      pinyin: (aligned ? syllables[idx] : entry?.p ?? syllables[idx]) ?? ch,
      tone,
      radical: entry?.rad ?? ch,
      radicalMeaning: entry?.radM ?? 'character root',
      strokes: entry?.st ?? 6,
      meaning: entry?.m ?? 'See word gloss above',
      parts: entry?.parts,
      memoryTrick: entry?.trick,
    };
  });
}

/**
 * Generates an editable CharacterCard skeleton from any Simplified character
 * using the built-in dictionary when available.
 */
export function buildCharacterCard(
  rawChar: string,
  context?: {
    bookId?: CharacterCard['bookId'];
    lessonId?: string;
    trackId?: string;
    lineId?: string;
    zhStart?: number;
    zhEnd?: number;
    exampleZh?: string;
    examplePinyin?: string;
    exampleEn?: string;
  }
): CharacterCard {
  const ch = toSimplified(rawChar).slice(0, 1);
  const entry = CHAR_DICTIONARY[ch];
  return {
    char: ch,
    pinyin: entry?.p ?? '',
    meaning: entry?.m ?? 'Tap Edit to add meaning',
    tone: entry?.tone ?? 5,
    parts: entry?.parts ?? (entry ? `${entry.rad} (${entry.radM})` : 'Tap Edit to add parts'),
    memoryTrick:
      entry?.trick ??
      'Tap Edit to write your own quick visual memory trick for this character.',
    commonWords: entry?.words ?? [],
    exampleZh: context?.exampleZh ? toSimplified(context.exampleZh) : entry?.ex?.zh ?? '',
    examplePinyin: context?.examplePinyin ?? entry?.ex?.pinyin ?? '',
    exampleEn: context?.exampleEn ?? entry?.ex?.en ?? '',
    bookId: context?.bookId,
    lessonId: context?.lessonId,
    trackId: context?.trackId,
    lineId: context?.lineId,
    zhStart: context?.zhStart,
    zhEnd: context?.zhEnd,
  };
}

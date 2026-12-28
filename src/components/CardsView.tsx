import { useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  Eye,
  EyeOff,
  Pencil,
  Plus,
  RefreshCw,
  Upload,
  Volume2,
  X,
} from 'lucide-react';
import type { CharacterCard } from '../types/studio';
import { buildCharacterCard } from '../utils/charDictionary';
import { convertTextToSimplified, toSimplified } from '../utils/t2s';
import { getToneMeta } from '../utils/studioMath';

interface CardsViewProps {
  cards: CharacterCard[];
  onUpdateCard: (char: string, updated: CharacterCard) => void;
  onAddCard: (card: CharacterCard) => void;
  onToggleSaveCard: (char: string) => void;
  onSpeak: (text: string) => void;
  onGoToListen: () => void;
  onGoToStrokes: (char: string) => void;
  onOpenUpload: () => void;
}

export function CardsView({
  cards,
  onUpdateCard,
  onAddCard,
  onToggleSaveCard,
  onSpeak,
  onGoToListen,
  onGoToStrokes,
  onOpenUpload,
}: CardsViewProps) {
  const [index, setIndex] = useState(0);
  const [hideHelp, setHideHelp] = useState(false);
  const [editing, setEditing] = useState(false);
  const [adding, setAdding] = useState(false);
  const [convertNotice, setConvertNotice] = useState('');

  // Form states for Add / Edit
  const [draftChar, setDraftChar] = useState('');
  const [draftPinyin, setDraftPinyin] = useState('');
  const [draftMeaning, setDraftMeaning] = useState('');
  const [draftParts, setDraftParts] = useState('');
  const [draftTrick, setDraftTrick] = useState('');
  const [draftWordsText, setDraftWordsText] = useState('');
  const [draftExZh, setDraftExZh] = useState('');
  const [draftExPinyin, setDraftExPinyin] = useState('');
  const [draftExEn, setDraftExEn] = useState('');

  const safeIndex = cards.length > 0 ? index % cards.length : 0;
  const activeCard = cards[safeIndex] ?? null;

  const openEdit = () => {
    if (!activeCard) return;
    setDraftChar(activeCard.char);
    setDraftPinyin(activeCard.pinyin);
    setDraftMeaning(activeCard.meaning);
    setDraftParts(activeCard.parts);
    setDraftTrick(activeCard.memoryTrick);
    setDraftWordsText(
      activeCard.commonWords.map((w) => `${w.zh} | ${w.pinyin} | ${w.en}`).join('\n')
    );
    setDraftExZh(activeCard.exampleZh);
    setDraftExPinyin(activeCard.examplePinyin);
    setDraftExEn(activeCard.exampleEn);
    setConvertNotice('');
    setEditing(true);
  };

  const openAdd = () => {
    setDraftChar('');
    setDraftPinyin('');
    setDraftMeaning('');
    setDraftParts('');
    setDraftTrick('');
    setDraftWordsText('');
    setDraftExZh('');
    setDraftExPinyin('');
    setDraftExEn('');
    setConvertNotice('');
    setAdding(true);
  };

  const handleShuffle = () => {
    if (cards.length <= 1) return;
    setIndex((i) => (i + 1 + Math.floor(Math.random() * (cards.length - 1))) % cards.length);
  };

  const handleSaveForm = (e: FormEvent) => {
    e.preventDefault();
    const convChar = convertTextToSimplified(draftChar.trim());
    const ch = convChar.text.slice(0, 1);
    if (!ch) return;

    const convParts = convertTextToSimplified(draftParts);
    const convTrick = convertTextToSimplified(draftTrick);
    const convExZh = convertTextToSimplified(draftExZh);
    const convWords = convertTextToSimplified(draftWordsText);

    const totalConverted =
      convChar.convertedCount +
      convParts.convertedCount +
      convTrick.convertedCount +
      convExZh.convertedCount +
      convWords.convertedCount;

    const parsedWords = convWords.text
      .split('\n')
      .map((row) => row.trim())
      .filter(Boolean)
      .map((row) => {
        const [zh = '', pinyin = '', en = ''] = row.split('|').map((s) => s.trim());
        return { zh: toSimplified(zh), pinyin, en };
      })
      .filter((w) => w.zh);

    const base = buildCharacterCard(ch);
    const nextCard: CharacterCard = {
      ...base,
      ...(editing && activeCard ? activeCard : {}),
      char: ch,
      pinyin: draftPinyin.trim() || base.pinyin,
      meaning: draftMeaning.trim() || base.meaning,
      parts: convParts.text.trim() || base.parts,
      memoryTrick: convTrick.text.trim() || base.memoryTrick,
      commonWords: parsedWords.length > 0 ? parsedWords : base.commonWords,
      exampleZh: convExZh.text.trim(),
      examplePinyin: draftExPinyin.trim(),
      exampleEn: draftExEn.trim(),
    };

    if (editing && activeCard) {
      onUpdateCard(activeCard.char, nextCard);
    } else {
      onAddCard(nextCard);
      setIndex(cards.length);
    }

    if (totalConverted > 0) {
      setConvertNotice(`Converted ${totalConverted} Traditional character${totalConverted === 1 ? '' : 's'} to Simplified Chinese.`);
    }
    setEditing(false);
    setAdding(false);
  };

  if (cards.length === 0) {
    return (
      <main className="mx-auto max-w-[760px] px-4 py-10 sm:px-6">
        <div className="rounded-xl border border-[#e2dfd7] bg-white p-8 text-center sm:p-12">
          <p className="font-zh text-4xl font-semibold text-[#0f5c5c]/30">字</p>
          <h1 className="mt-3 text-xl font-bold tracking-tight text-[#142028]">
            No flashcards yet
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#52606a]">
            Upload a Simplified Chinese &amp; English lesson with its transcript to build character flashcards automatically, or add your first character manually.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onOpenUpload}
              className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-lg bg-[#0f5c5c] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0b4747]"
            >
              <Upload className="h-4 w-4" aria-hidden="true" />
              <span>Upload Audio &amp; Transcript</span>
            </button>
            <button
              type="button"
              onClick={openAdd}
              className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-lg border border-[#e2dfd7] bg-[#f6f5f0] px-4 py-2.5 text-sm font-semibold text-[#142028] hover:bg-[#efece5]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Add Character</span>
            </button>
          </div>
        </div>

        {(adding || editing) && renderCardModal()}
      </main>
    );
  }

  function renderCardModal() {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="card-modal-title"
        className="fixed inset-0 z-50 flex items-center justify-center bg-[#142028]/50 p-4"
      >
        <div className="studio-scroll max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl border border-[#e2dfd7] bg-white p-6 shadow-xl">
          <div className="flex items-center justify-between border-b border-[#efece5] pb-3">
            <h2 id="card-modal-title" className="text-base font-semibold text-[#142028]">
              {editing ? `Edit Card · ${activeCard?.char}` : 'Add Character Card'}
            </h2>
            <button
              type="button"
              onClick={() => {
                setEditing(false);
                setAdding(false);
              }}
              aria-label="Close card editor"
              className="cursor-pointer rounded-md p-1.5 text-[#52606a] hover:bg-[#f6f5f0]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <form onSubmit={handleSaveForm} className="mt-4 space-y-3">
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label htmlFor="card-char" className="mb-1 block text-xs font-semibold text-[#142028]">
                  Hanzi *
                </label>
                <input
                  id="card-char"
                  type="text"
                  required
                  value={draftChar}
                  onChange={(e) => setDraftChar(e.target.value)}
                  placeholder="叫"
                  className="w-full rounded-lg border border-[#e2dfd7] px-3 py-2 font-zh text-lg text-[#142028]"
                />
              </div>
              <div>
                <label htmlFor="card-pinyin" className="mb-1 block text-xs font-semibold text-[#142028]">
                  Pinyin
                </label>
                <input
                  id="card-pinyin"
                  type="text"
                  value={draftPinyin}
                  onChange={(e) => setDraftPinyin(e.target.value)}
                  placeholder="jiào"
                  className="w-full rounded-lg border border-[#e2dfd7] px-3 py-2 text-sm text-[#142028]"
                />
              </div>
              <div>
                <label htmlFor="card-meaning" className="mb-1 block text-xs font-semibold text-[#142028]">
                  Meaning
                </label>
                <input
                  id="card-meaning"
                  type="text"
                  value={draftMeaning}
                  onChange={(e) => setDraftMeaning(e.target.value)}
                  placeholder="to be called"
                  className="w-full rounded-lg border border-[#e2dfd7] px-3 py-2 text-sm text-[#142028]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="card-parts" className="mb-1 block text-xs font-semibold text-[#142028]">
                Parts
              </label>
              <input
                id="card-parts"
                type="text"
                value={draftParts}
                onChange={(e) => setDraftParts(e.target.value)}
                placeholder="口 (mouth) + 丩 (calling line)"
                className="w-full rounded-lg border border-[#e2dfd7] px-3 py-2 text-sm text-[#142028]"
              />
            </div>

            <div>
              <label htmlFor="card-trick" className="mb-1 block text-xs font-semibold text-[#142028]">
                Memory trick (not history)
              </label>
              <textarea
                id="card-trick"
                rows={2}
                value={draftTrick}
                onChange={(e) => setDraftTrick(e.target.value)}
                placeholder="An open mouth sending out a crisp sound to call someone by name."
                className="w-full rounded-lg border border-[#e2dfd7] px-3 py-2 text-sm text-[#142028]"
              />
            </div>

            <div>
              <label htmlFor="card-words" className="mb-1 block text-xs font-semibold text-[#142028]">
                Common words (one per line: word | pinyin | English)
              </label>
              <textarea
                id="card-words"
                rows={2}
                value={draftWordsText}
                onChange={(e) => setDraftWordsText(e.target.value)}
                placeholder={'叫做 | jiàozuò | to be called\n叫好 | jiào hǎo | to cheer; applaud'}
                className="w-full rounded-lg border border-[#e2dfd7] px-3 py-2 font-zh text-xs text-[#142028]"
              />
            </div>

            <div className="grid gap-2 sm:grid-cols-3">
              <input
                type="text"
                value={draftExZh}
                onChange={(e) => setDraftExZh(e.target.value)}
                placeholder="Example Hanzi"
                aria-label="Example Simplified Chinese sentence"
                className="rounded-lg border border-[#e2dfd7] px-3 py-2 font-zh text-xs text-[#142028]"
              />
              <input
                type="text"
                value={draftExPinyin}
                onChange={(e) => setDraftExPinyin(e.target.value)}
                placeholder="Example Pinyin"
                aria-label="Example Pinyin"
                className="rounded-lg border border-[#e2dfd7] px-3 py-2 text-xs text-[#142028]"
              />
              <input
                type="text"
                value={draftExEn}
                onChange={(e) => setDraftExEn(e.target.value)}
                placeholder="Example English"
                aria-label="Example English meaning"
                className="rounded-lg border border-[#e2dfd7] px-3 py-2 text-xs text-[#142028]"
              />
            </div>

            <p className="text-[11px] text-[#52606a]">
              Any Traditional Chinese characters pasted here are automatically converted to modern Simplified Chinese.
            </p>

            <div className="flex items-center justify-end gap-2 border-t border-[#efece5] pt-3">
              <button
                type="button"
                onClick={() => {
                  setEditing(false);
                  setAdding(false);
                }}
                className="cursor-pointer rounded-lg border border-[#e2dfd7] px-4 py-2 text-xs font-semibold text-[#142028]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="cursor-pointer rounded-lg bg-[#0f5c5c] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0b4747]"
              >
                Save Card
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  const toneMeta = getToneMeta(activeCard.tone);
  const progressPct = ((safeIndex + 1) / cards.length) * 100;

  return (
    <main className="mx-auto max-w-[680px] space-y-5 px-4 py-6 sm:px-6">
      {/* Header row */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[#0f5c5c]">Flashcards · Simplified Hanzi</p>
            <h1 className="mt-0.5 text-2xl font-bold tracking-tight text-[#142028] tabular-nums">
              {safeIndex + 1} of {cards.length}
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleShuffle}
              aria-label="Shuffle card"
              className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-[#e2dfd7] bg-white text-[#142028] hover:bg-[#f6f5f0]"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={openEdit}
              className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-lg border border-[#e2dfd7] bg-white px-3 text-xs font-semibold text-[#142028] hover:bg-[#f6f5f0]"
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Edit</span>
            </button>
            <button
              type="button"
              onClick={openAdd}
              aria-label="Add new character card"
              className="inline-flex h-10 cursor-pointer items-center gap-1 rounded-lg border border-[#0f5c5c]/30 bg-[#e6f1f1] px-3 text-xs font-semibold text-[#0f5c5c] hover:bg-[#d7e8e8]"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Add</span>
            </button>
          </div>
        </div>

        {/* Clean progress track */}
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#e2dfd7]">
          <div
            className="h-full bg-[#0f5c5c] transition-all duration-200"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {convertNotice && (
        <p className="rounded-lg border border-[#0f5c5c]/30 bg-[#e6f1f1] px-3.5 py-2 text-xs font-medium text-[#0f5c5c]">
          {convertNotice}
        </p>
      )}

      {/* Main Flashcard */}
      <article className="rounded-2xl border border-[#e2dfd7] bg-white p-5 sm:p-7">
        {/* Tap-to-hear centered Simplified character */}
        <div className="flex flex-col items-center text-center">
          <button
            type="button"
            onClick={() => onSpeak(activeCard.char)}
            className="group flex h-44 w-44 cursor-pointer flex-col items-center justify-center rounded-2xl border border-[#e2dfd7] bg-[#fbfaf7] transition-colors hover:border-[#0f5c5c]/50 hover:bg-[#f1f7f7]"
          >
            <span className={`font-zh text-8xl font-semibold leading-none ${toneMeta.textClass}`}>
              {activeCard.char}
            </span>
            <span className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-[#52606a] group-hover:text-[#0f5c5c]">
              <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Tap to hear</span>
            </span>
          </button>

          <p className="mt-4 text-xl font-semibold text-[#a14908]">{activeCard.pinyin || '—'}</p>
          <p className="mt-1 text-lg font-semibold text-[#142028]">{activeCard.meaning}</p>

          <button
            type="button"
            onClick={() => onGoToStrokes(activeCard.char)}
            className="mt-2.5 cursor-pointer text-xs font-semibold text-[#0f5c5c] underline-offset-4 hover:underline"
          >
            Practice stroke order for {activeCard.char}
          </button>
        </div>

        {/* Parts */}
        <div className="mt-6 border-t border-[#efece5] pt-4">
          <p className="text-xs font-semibold text-[#52606a]">Parts</p>
          <p className="mt-1 font-zh text-sm leading-relaxed text-[#142028]">{activeCard.parts}</p>
        </div>

        {/* Memory trick (not history) */}
        <div className="mt-4 border-t border-[#efece5] pt-4">
          <p className="text-xs font-semibold text-[#a14908]">Memory trick (not history)</p>
          <p className="mt-1 text-sm leading-relaxed text-[#3d4b54]">{activeCard.memoryTrick}</p>
        </div>

        {/* Common words (tap to hear) */}
        {activeCard.commonWords.length > 0 && (
          <div className="mt-4 border-t border-[#efece5] pt-4">
            <p className="mb-2 text-xs font-semibold text-[#52606a]">Common words (tap to hear)</p>
            <div className="space-y-2">
              {activeCard.commonWords.map((w, idx) => (
                <button
                  key={`${w.zh}-${idx}`}
                  type="button"
                  onClick={() => onSpeak(w.zh)}
                  className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border border-[#efece5] bg-[#fbfaf7] px-4 py-3 text-left transition-colors hover:border-[#0f5c5c]/40 hover:bg-[#f1f7f7]"
                >
                  <div>
                    <p className="font-zh text-xl font-semibold text-[#142028]">{w.zh}</p>
                    <p className="mt-0.5 text-xs text-[#52606a]">
                      <span className="font-medium text-[#a14908]">{w.pinyin}</span>
                      {w.en ? ` · ${w.en}` : ''}
                    </p>
                  </div>
                  <Volume2 className="h-4 w-4 shrink-0 text-[#52606a]" aria-hidden="true" />
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Short example with Hide help & Save */}
        {activeCard.exampleZh && (
          <div className="mt-5 border-t border-[#efece5] pt-4">
            <div className="mb-2 flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-[#52606a]">Short example</p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setHideHelp((v) => !v)}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-[#52606a] hover:bg-[#f6f5f0] hover:text-[#142028]"
                >
                  {hideHelp ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                  <span>{hideHelp ? 'Show help' : 'Hide help'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onToggleSaveCard(activeCard.char)}
                  className={`inline-flex cursor-pointer items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-semibold transition-colors ${
                    activeCard.saved
                      ? 'border-[#0f5c5c]/40 bg-[#e6f1f1] text-[#0f5c5c]'
                      : 'border-[#e2dfd7] bg-white text-[#142028] hover:bg-[#f6f5f0]'
                  }`}
                >
                  {activeCard.saved ? (
                    <BookmarkCheck className="h-3.5 w-3.5" />
                  ) : (
                    <Bookmark className="h-3.5 w-3.5" />
                  )}
                  <span>{activeCard.saved ? 'Saved' : 'Save'}</span>
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onSpeak(activeCard.exampleZh)}
              className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border border-[#e2dfd7] bg-[#fbfaf7] px-4 py-3 text-left hover:border-[#0f5c5c]/40"
            >
              <span className="font-zh text-xl font-medium text-[#142028]">
                {activeCard.exampleZh}
              </span>
              <Volume2 className="h-4 w-4 shrink-0 text-[#52606a]" aria-hidden="true" />
            </button>

            {!hideHelp && (activeCard.examplePinyin || activeCard.exampleEn) && (
              <div className="mt-2 space-y-0.5 px-1">
                {activeCard.examplePinyin && (
                  <p className="text-sm font-medium text-[#a14908]">{activeCard.examplePinyin}</p>
                )}
                {activeCard.exampleEn && (
                  <p className="text-sm text-[#52606a]">{activeCard.exampleEn}</p>
                )}
              </div>
            )}
          </div>
        )}
      </article>

      {/* Bottom Navigation: <- Listen | Next -> */}
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={onGoToListen}
          className="inline-flex min-h-[46px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#e2dfd7] bg-white px-4 py-2.5 text-sm font-semibold text-[#142028] hover:bg-[#f6f5f0]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Listen</span>
        </button>
        <button
          type="button"
          onClick={() => setIndex((i) => (i + 1) % cards.length)}
          className="inline-flex min-h-[46px] cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#0f5c5c] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0b4747]"
        >
          <span>Next</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {(editing || adding) && renderCardModal()}
    </main>
  );
}

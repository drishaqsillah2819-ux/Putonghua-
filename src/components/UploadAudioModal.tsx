import { useState, type FormEvent } from 'react';
import { FileAudio, FileText, Upload, X } from 'lucide-react';
import type { BookShelf, Lesson, ShelfId, Track, Unit } from '../types/studio';
import { alignTimestampsToSegments, parseTranscriptText } from '../utils/studioMath';
import { analyzeAudioReadOnly, saveMediaBlob } from '../utils/mediaStore';
import { containsTraditional, convertTextToSimplified } from '../utils/t2s';

interface UploadAudioModalProps {
  isOpen: boolean;
  onClose: () => void;
  shelves: BookShelf[];
  units: Unit[];
  lessons: Lesson[];
  defaultBookId: ShelfId;
  defaultLessonId: string;
  onCreateUploadedTrack: (payload: {
    track: Track;
    newUnit?: Unit;
    newLesson?: Lesson;
    convertedCount: number;
  }) => void;
}

export function UploadAudioModal({
  isOpen,
  onClose,
  shelves,
  units,
  lessons,
  defaultBookId,
  defaultLessonId,
  onCreateUploadedTrack,
}: UploadAudioModalProps) {
  const [bookId, setBookId] = useState<ShelfId>(defaultBookId);
  const [lessonChoice, setLessonChoice] = useState<string>(defaultLessonId || '__new__');
  const [newLessonTitle, setNewLessonTitle] = useState('');
  const [trackTitle, setTrackTitle] = useState('');
  const [zhFile, setZhFile] = useState<File | null>(null);
  const [enFile, setEnFile] = useState<File | null>(null);
  const [transcriptFile, setTranscriptFile] = useState<File | null>(null);
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [pastedTranscript, setPastedTranscript] = useState('');
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  if (!isOpen) return null;

  const bookLessons = lessons.filter((l) => l.bookId === bookId);
  const pasteHasTraditional = containsTraditional(pastedTranscript);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (!zhFile) {
      setError('Please select a target Mandarin audio file (MP3 or WAV).');
      return;
    }
    if (!trackTitle.trim()) {
      setError('Please enter a track title.');
      return;
    }
    if (lessonChoice === '__new__' && !newLessonTitle.trim() && bookLessons.length === 0) {
      // Allow blank new lesson title to fall back to trackTitle + " Lesson"
    }

    setIsSaving(true);
    try {
      const nowIso = new Date().toISOString();
      const stamp = Date.now();
      const trackId = `trk-u-${stamp}`;
      const zhMediaId = `media-zh-${stamp}`;

      const cleanTrackTitle = convertTextToSimplified(trackTitle.trim());
      const cleanNewLessonTitle = convertTextToSimplified(newLessonTitle.trim());
      let totalConverted = cleanTrackTitle.convertedCount + cleanNewLessonTitle.convertedCount;

      // Store original Mandarin Blob verbatim (never trim or re-encode)
      await saveMediaBlob(zhMediaId, zhFile);
      const zhAnalysis = await analyzeAudioReadOnly(zhFile);

      let enMediaMeta: Track['enMedia'];
      let enDurationSec = zhAnalysis.durationSec;
      if (enFile) {
        const enMediaId = `media-en-${stamp}`;
        await saveMediaBlob(enMediaId, enFile);
        const enAnalysis = await analyzeAudioReadOnly(enFile);
        enDurationSec = enAnalysis.durationSec;
        enMediaMeta = {
          id: enMediaId,
          fileName: enFile.name,
          mimeType: enFile.type || 'audio/mpeg',
          sizeBytes: enFile.size,
          durationSec: enAnalysis.durationSec,
          uploadedAt: nowIso,
        };
      }

      let pdfMeta: Track['pdfFile'];
      if (pdfFile) {
        const pdfId = `media-pdf-${stamp}`;
        await saveMediaBlob(pdfId, pdfFile);
        pdfMeta = {
          id: pdfId,
          fileName: pdfFile.name,
          mimeType: pdfFile.type || 'application/pdf',
          sizeBytes: pdfFile.size,
          durationSec: 0,
          uploadedAt: nowIso,
        };
      }

      let rawTranscriptText = pastedTranscript.trim();
      let transcriptMeta: Track['transcriptFile'];
      if (transcriptFile) {
        rawTranscriptText = await transcriptFile.text();
        transcriptMeta = {
          fileName: transcriptFile.name,
          mimeType: transcriptFile.type || 'text/plain',
          sizeBytes: transcriptFile.size,
          uploadedAt: nowIso,
        };
      }

      const convertedTranscript = convertTextToSimplified(rawTranscriptText);
      totalConverted += convertedTranscript.convertedCount;
      const transcriptText = convertedTranscript.text;

      let lines = parseTranscriptText(transcriptText, zhAnalysis.durationSec);
      if (lines.length === 0) {
        const segs =
          zhAnalysis.segments.length > 0
            ? zhAnalysis.segments.slice(0, 12)
            : alignTimestampsToSegments(3, zhAnalysis.durationSec, []);
        lines = segs.map((seg, i) => ({
          id: `${trackId}-l${i + 1}`,
          order: i + 1,
          simplified: `第 ${i + 1} 句（点击编辑或导入字幕）`,
          pinyin: `Dì ${i + 1} jù`,
          english: `Segment ${i + 1} · auto-aligned via silence detection`,
          zhStart: seg.start,
          zhEnd: seg.end,
          enStart: Math.min(enDurationSec - 0.1, seg.start),
          enEnd: Math.min(enDurationSec, Math.max(seg.start + 0.1, seg.end)),
          tokens: [],
        }));
      } else if (zhAnalysis.segments.length === lines.length && !transcriptText.includes('-->')) {
        lines = lines.map((line, i) => ({
          ...line,
          zhStart: zhAnalysis.segments[i].start,
          zhEnd: zhAnalysis.segments[i].end,
        }));
      }

      let targetLessonId = lessonChoice;
      let newUnit: Unit | undefined;
      let newLesson: Lesson | undefined;

      if (lessonChoice === '__new__' || !bookLessons.some((l) => l.id === lessonChoice)) {
        const existingUnit = units.find((u) => u.bookId === bookId);
        const unitId = existingUnit?.id ?? `u-u-${bookId}-${stamp}`;
        if (!existingUnit) {
          newUnit = {
            id: unitId,
            bookId,
            title: 'Uploaded Unit',
            lessonIds: [],
          };
        }
        targetLessonId = `les-u-${stamp}`;
        newLesson = {
          id: targetLessonId,
          bookId,
          unitId,
          title: cleanNewLessonTitle.text || `${cleanTrackTitle.text} Lesson`,
          titleZh: '上传课程',
          levelLabel: 'Custom',
          trackIds: [trackId],
          summary: `Uploaded audio stored verbatim in IndexedDB (${zhFile.name}).`,
        };
      }

      const track: Track = {
        id: trackId,
        lessonId: targetLessonId,
        bookId,
        title: cleanTrackTitle.text,
        subtitle: `${zhFile.name}${enFile ? ` + ${enFile.name}` : ''} · Stored verbatim locally`,
        durationSec: zhAnalysis.durationSec,
        enDurationSec,
        waveform: zhAnalysis.waveform,
        markers: lines.slice(0, 6).map((l, i) => ({
          id: `mk-${trackId}-${i}`,
          label: `Part ${i + 1}`,
          timeSec: l.zhStart,
        })),
        lines,
        zhMedia: {
          id: zhMediaId,
          fileName: zhFile.name,
          mimeType: zhFile.type || 'audio/mpeg',
          sizeBytes: zhFile.size,
          durationSec: zhAnalysis.durationSec,
          uploadedAt: nowIso,
        },
        enMedia: enMediaMeta,
        transcriptFile: transcriptMeta,
        pdfFile: pdfMeta,
        isBuiltIn: false,
      };

      onCreateUploadedTrack({ track, newUnit, newLesson, convertedCount: totalConverted });
      setTrackTitle('');
      setNewLessonTitle('');
      setZhFile(null);
      setEnFile(null);
      setTranscriptFile(null);
      setPdfFile(null);
      setPastedTranscript('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save uploaded audio.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="upload-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#142028]/50 p-4"
    >
      <div className="studio-scroll max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-xl border border-[#e2dfd7] bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-[#efece5] pb-4">
          <div>
            <h2 id="upload-modal-title" className="text-lg font-semibold text-[#142028]">
              Upload Audio &amp; Transcript
            </h2>
            <p className="mt-0.5 text-xs text-[#52606a]">
              Audio stays verbatim in local IndexedDB. Any Traditional characters are auto-converted to modern Simplified Chinese.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close upload dialog"
            className="cursor-pointer rounded-md p-1.5 text-[#52606a] hover:bg-[#f6f5f0] hover:text-[#142028]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="upload-book" className="mb-1 block text-xs font-semibold text-[#142028]">
                Book / Series Shelf
              </label>
              <select
                id="upload-book"
                value={bookId}
                onChange={(e) => {
                  const next = e.target.value as ShelfId;
                  setBookId(next);
                  const first = lessons.find((l) => l.bookId === next);
                  setLessonChoice(first ? first.id : '__new__');
                }}
                className="w-full rounded-lg border border-[#e2dfd7] bg-[#fbfaf7] px-3 py-2 text-sm text-[#142028]"
              >
                {shelves.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="upload-lesson" className="mb-1 block text-xs font-semibold text-[#142028]">
                Lesson
              </label>
              <select
                id="upload-lesson"
                value={lessonChoice}
                onChange={(e) => setLessonChoice(e.target.value)}
                className="w-full rounded-lg border border-[#e2dfd7] bg-[#fbfaf7] px-3 py-2 text-sm text-[#142028]"
              >
                {bookLessons.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.title}
                  </option>
                ))}
                <option value="__new__">+ Create new lesson</option>
              </select>
            </div>
          </div>

          {lessonChoice === '__new__' && (
            <div>
              <label htmlFor="upload-new-lesson" className="mb-1 block text-xs font-semibold text-[#142028]">
                New Lesson Title
              </label>
              <input
                id="upload-new-lesson"
                type="text"
                value={newLessonTitle}
                onChange={(e) => setNewLessonTitle(e.target.value)}
                placeholder="e.g., Lesson 1 · Greetings"
                className="w-full rounded-lg border border-[#e2dfd7] bg-white px-3 py-2 text-sm text-[#142028]"
              />
            </div>
          )}

          <div>
            <label htmlFor="upload-track-title" className="mb-1 block text-xs font-semibold text-[#142028]">
              Track Title
            </label>
            <input
              id="upload-track-title"
              type="text"
              value={trackTitle}
              onChange={(e) => setTrackTitle(e.target.value)}
              placeholder="e.g., Dialogue 1 · Meeting a Friend"
              className="w-full rounded-lg border border-[#e2dfd7] bg-white px-3 py-2 text-sm text-[#142028]"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex cursor-pointer flex-col gap-1 rounded-lg border border-dashed border-[#0f5c5c]/40 bg-[#f6f5f0] p-3 hover:bg-[#efece5]">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-[#0f5c5c]">
                <FileAudio className="h-3.5 w-3.5" aria-hidden="true" />
                Target Mandarin MP3/WAV *
              </span>
              <span className="truncate text-xs text-[#52606a]">
                {zhFile ? zhFile.name : 'Choose Mandarin audio file'}
              </span>
              <input
                type="file"
                accept="audio/mpeg,audio/wav,audio/mp4,audio/ogg,audio/*"
                className="sr-only"
                onChange={(e) => setZhFile(e.target.files?.[0] ?? null)}
              />
            </label>

            <label className="flex cursor-pointer flex-col gap-1 rounded-lg border border-dashed border-[#e2dfd7] bg-[#fbfaf7] p-3 hover:bg-[#efece5]">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-[#142028]">
                <FileAudio className="h-3.5 w-3.5 text-[#52606a]" aria-hidden="true" />
                Matching English MP3/WAV
              </span>
              <span className="truncate text-xs text-[#52606a]">
                {enFile ? enFile.name : 'Optional dual-audio file'}
              </span>
              <input
                type="file"
                accept="audio/mpeg,audio/wav,audio/mp4,audio/ogg,audio/*"
                className="sr-only"
                onChange={(e) => setEnFile(e.target.files?.[0] ?? null)}
              />
            </label>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex cursor-pointer flex-col gap-1 rounded-lg border border-dashed border-[#e2dfd7] bg-[#fbfaf7] p-3 hover:bg-[#efece5]">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-[#142028]">
                <FileText className="h-3.5 w-3.5 text-[#52606a]" aria-hidden="true" />
                Transcript (.srt / .vtt / .txt)
              </span>
              <span className="truncate text-xs text-[#52606a]">
                {transcriptFile ? transcriptFile.name : 'Optional bilingual subtitles'}
              </span>
              <input
                type="file"
                accept=".srt,.vtt,.txt,.lrc"
                className="sr-only"
                onChange={(e) => setTranscriptFile(e.target.files?.[0] ?? null)}
              />
            </label>

            <label className="flex cursor-pointer flex-col gap-1 rounded-lg border border-dashed border-[#e2dfd7] bg-[#fbfaf7] p-3 hover:bg-[#efece5]">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-[#142028]">
                <FileText className="h-3.5 w-3.5 text-[#52606a]" aria-hidden="true" />
                Reference PDF
              </span>
              <span className="truncate text-xs text-[#52606a]">
                {pdfFile ? pdfFile.name : 'Optional textbook PDF'}
              </span>
              <input
                type="file"
                accept="application/pdf"
                className="sr-only"
                onChange={(e) => setPdfFile(e.target.files?.[0] ?? null)}
              />
            </label>
          </div>

          <div>
            <label htmlFor="upload-paste" className="mb-1 block text-xs font-semibold text-[#142028]">
              Or paste bilingual lines (optional)
            </label>
            <textarea
              id="upload-paste"
              rows={3}
              value={pastedTranscript}
              onChange={(e) => setPastedTranscript(e.target.value)}
              placeholder={'你好 | Nǐ hǎo | Hello\n谢谢 | Xièxie | Thank you'}
              className="w-full rounded-lg border border-[#e2dfd7] bg-white px-3 py-2 font-zh text-xs text-[#142028]"
            />
            {pasteHasTraditional && (
              <p className="mt-1 text-xs font-medium text-[#0f5c5c]">
                Traditional characters detected — they will be converted to Simplified Chinese automatically on save.
              </p>
            )}
          </div>

          {error && (
            <p role="alert" className="rounded-lg border border-[#9f1d1d]/30 bg-[#fceeee] px-3 py-2 text-xs font-medium text-[#9f1d1d]">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 border-t border-[#efece5] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-lg border border-[#e2dfd7] px-4 py-2 text-sm font-medium text-[#142028] hover:bg-[#f6f5f0]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#0f5c5c] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0b4747] disabled:opacity-60"
            >
              <Upload className="h-4 w-4" aria-hidden="true" />
              <span>{isSaving ? 'Analyzing…' : 'Save to Library'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

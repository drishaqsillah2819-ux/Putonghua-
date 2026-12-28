import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  buildVocabFromTracks,
  SEED_LESSONS,
  SEED_TRACKS,
  SEED_UNITS,
  SHELVES,
} from './data/seedLibrary';
import type {
  BookmarkKey,
  CharacterCard,
  Lesson,
  MainView,
  MasteryStatus,
  PersistedStudioState,
  QuizKind,
  ShelfId,
  StudioPreferences,
  Track,
  TranscriptLine,
  Unit,
  WordToken,
} from './types/studio';
import {
  computeNextSrsState,
  findLineAtTime,
  makeBookmarkKey,
} from './utils/studioMath';
import {
  exportStateAsJson,
  getMediaBlob,
  importStateFromJson,
  INITIAL_STATE,
  loadStudioState,
  saveStudioState,
} from './utils/mediaStore';
import { buildCharacterCard } from './utils/charDictionary';
import { extractUniqueHanzi, toSimplified } from './utils/t2s';
import { fadeAudioVolume, playButtonCue, speakText, stopSpeech } from './utils/audioCue';
import { StudioHeader } from './components/StudioHeader';
import { LibraryDrawer } from './components/LibraryDrawer';
import { UploadAudioModal } from './components/UploadAudioModal';
import { ListenView } from './components/ListenView';
import { CardsView } from './components/CardsView';
import { StrokesView } from './components/StrokesView';
import { TestView } from './components/TestView';
import { SavedView } from './components/SavedView';
import { useOnlineStatus } from './hooks/usePWAInstall';

export default function App() {
  const [studio, setStudio] = useState<PersistedStudioState>(() => loadStudioState());
  const [activeView, setActiveView] = useState<MainView>('listen');
  const [uploadOpen, setUploadOpen] = useState(false);
  const [selectedToken, setSelectedToken] = useState<WordToken | null>(null);
  const [strokeTargetChar, setStrokeTargetChar] = useState<string | null>(null);
  const [statusToast, setStatusToast] = useState<string | null>(null);

  // Audio playback runtime state
  const [currentTimeSec, setCurrentTimeSec] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoopingLine, setIsLoopingLine] = useState(false);
  const [echoPhase, setEchoPhase] = useState<'idle' | 'mandarin' | 'pause' | 'english'>('idle');
  const [zhAudioUrl, setZhAudioUrl] = useState<string | null>(null);
  const [enAudioUrl, setEnAudioUrl] = useState<string | null>(null);
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);

  const isOnline = useOnlineStatus();

  // Dual <audio preload="metadata"> refs for zero-modification verbatim sync
  const zhAudioRef = useRef<HTMLAudioElement | null>(null);
  const enAudioRef = useRef<HTMLAudioElement | null>(null);
  const fadeCancelRef = useRef<(() => void) | null>(null);
  const echoTimerRef = useRef<number | null>(null);
  const synthTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const activeLineIdRef = useRef(studio.activeLineId);
  const isLoopingRef = useRef(isLoopingLine);
  const isPlayingRef = useRef(isPlaying);
  const prefsRef = useRef(studio.preferences);

  const showToast = useCallback((message: string) => {
    setStatusToast(message);
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setStatusToast(null);
      toastTimerRef.current = null;
    }, 3600);
  }, []);

  useEffect(() => {
    activeLineIdRef.current = studio.activeLineId;
  }, [studio.activeLineId]);
  useEffect(() => {
    isLoopingRef.current = isLoopingLine;
  }, [isLoopingLine]);
  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);
  useEffect(() => {
    prefsRef.current = studio.preferences;
  }, [studio.preferences]);

  // Persist user progress, bookmarks, vocab, cards, mastery, SRS, and preferences locally
  useEffect(() => {
    saveStudioState(studio);
  }, [studio]);

  // Merge empty seed shelves with user-uploaded units, lessons, and tracks
  const allUnits = useMemo(
    () => [...SEED_UNITS, ...studio.userLibrary.units],
    [studio.userLibrary.units]
  );
  const allLessons = useMemo(
    () => [...SEED_LESSONS, ...studio.userLibrary.lessons],
    [studio.userLibrary.lessons]
  );
  const allTracks = useMemo(
    () => [...SEED_TRACKS, ...studio.userLibrary.tracks],
    [studio.userLibrary.tracks]
  );
  const allVocab = useMemo(
    () => [...buildVocabFromTracks(allTracks), ...studio.customVocab],
    [allTracks, studio.customVocab]
  );
  const savedVocabSet = useMemo(() => new Set(studio.savedVocabIds), [studio.savedVocabIds]);

  const activeTrack = useMemo(
    () => allTracks.find((t) => t.id === studio.activeTrackId) ?? allTracks[0] ?? null,
    [allTracks, studio.activeTrackId]
  );

  // Initialize default inspector token when switching tracks
  useEffect(() => {
    if (!activeTrack) {
      setSelectedToken(null);
      setCurrentTimeSec(0);
      return;
    }
    const firstToken = activeTrack.lines
      .flatMap((l) => l.tokens)
      .find((tok) => !tok.isPunctuation);
    setSelectedToken(firstToken ?? null);
    setCurrentTimeSec(activeTrack.lines[0]?.zhStart ?? 0);
  }, [activeTrack?.id]);

  // Lazily load verbatim audio & PDF object URLs from IndexedDB when activeTrack changes
  useEffect(() => {
    if (!activeTrack) {
      setZhAudioUrl(null);
      setEnAudioUrl(null);
      setPdfUrl(null);
      return;
    }

    let cancelled = false;
    const urlsToRevoke: string[] = [];

    const loadAssets = async () => {
      if (activeTrack.zhMedia?.id) {
        const blob = await getMediaBlob(activeTrack.zhMedia.id);
        if (!cancelled && blob) {
          const url = URL.createObjectURL(blob);
          urlsToRevoke.push(url);
          setZhAudioUrl(url);
        } else if (!cancelled) {
          setZhAudioUrl(activeTrack.zhAudioUrl ?? null);
        }
      } else if (!cancelled) {
        setZhAudioUrl(activeTrack.zhAudioUrl ?? null);
      }

      if (activeTrack.enMedia?.id) {
        const blob = await getMediaBlob(activeTrack.enMedia.id);
        if (!cancelled && blob) {
          const url = URL.createObjectURL(blob);
          urlsToRevoke.push(url);
          setEnAudioUrl(url);
        } else if (!cancelled) {
          setEnAudioUrl(activeTrack.enAudioUrl ?? null);
        }
      } else if (!cancelled) {
        setEnAudioUrl(activeTrack.enAudioUrl ?? null);
      }

      if (activeTrack.pdfFile?.id) {
        const blob = await getMediaBlob(activeTrack.pdfFile.id);
        if (!cancelled && blob) {
          const url = URL.createObjectURL(blob);
          urlsToRevoke.push(url);
          setPdfUrl(url);
        } else if (!cancelled) {
          setPdfUrl(null);
        }
      } else if (!cancelled) {
        setPdfUrl(null);
      }
    };

    loadAssets();

    return () => {
      cancelled = true;
      for (const u of urlsToRevoke) URL.revokeObjectURL(u);
    };
  }, [
    activeTrack?.id,
    activeTrack?.zhMedia?.id,
    activeTrack?.enMedia?.id,
    activeTrack?.zhAudioUrl,
    activeTrack?.enAudioUrl,
    activeTrack?.pdfFile?.id,
  ]);

  // Keep pitch preservation & playback rate synced on both <audio> elements
  useEffect(() => {
    const rate = studio.preferences.playbackSpeed;
    const vol = studio.preferences.muted ? 0 : studio.preferences.volume;
    for (const el of [zhAudioRef.current, enAudioRef.current]) {
      if (!el) continue;
      el.playbackRate = rate;
      el.volume = vol;
      (el as HTMLAudioElement & { preservesPitch?: boolean; webkitPreservesPitch?: boolean }).preservesPitch = true;
      (el as HTMLAudioElement & { webkitPreservesPitch?: boolean }).webkitPreservesPitch = true;
    }
  }, [studio.preferences.playbackSpeed, studio.preferences.volume, studio.preferences.muted, zhAudioUrl, enAudioUrl]);

  const clearTimers = useCallback(() => {
    if (echoTimerRef.current !== null) {
      window.clearTimeout(echoTimerRef.current);
      echoTimerRef.current = null;
    }
    if (synthTimerRef.current !== null) {
      window.clearInterval(synthTimerRef.current);
      synthTimerRef.current = null;
    }
    if (fadeCancelRef.current) {
      fadeCancelRef.current();
      fadeCancelRef.current = null;
    }
  }, []);

  const stopPlayback = useCallback(
    (resetToLine?: TranscriptLine) => {
      clearTimers();
      stopSpeech();
      setEchoPhase('idle');
      setIsPlaying(false);

      const zhEl = zhAudioRef.current;
      const enEl = enAudioRef.current;
      const targetVol = prefsRef.current.muted ? 0 : prefsRef.current.volume;

      if (zhEl && !zhEl.paused) {
        fadeCancelRef.current = fadeAudioVolume(zhEl, zhEl.volume, 0, 95, () => {
          zhEl.pause();
          if (resetToLine) zhEl.currentTime = resetToLine.zhStart;
          zhEl.volume = targetVol;
        });
      } else if (zhEl && resetToLine) {
        zhEl.currentTime = resetToLine.zhStart;
      }

      if (enEl && !enEl.paused) {
        enEl.pause();
        if (resetToLine) enEl.currentTime = resetToLine.enStart;
        enEl.volume = targetVol;
      }

      if (resetToLine) {
        setCurrentTimeSec(resetToLine.zhStart);
        setStudio((prev) => ({ ...prev, activeLineId: resetToLine.id }));
      }
    },
    [clearTimers]
  );

  // Stop cleanly on unmount
  useEffect(() => {
    return () => {
      clearTimers();
      stopSpeech();
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    };
  }, [clearTimers]);

  const playLineSequence = useCallback(
    (track: Track, line: TranscriptLine, continueSequence: boolean) => {
      clearTimers();
      stopSpeech();

      setStudio((prev) => ({ ...prev, activeLineId: line.id }));
      setCurrentTimeSec(line.zhStart);
      setIsPlaying(true);

      const prefs = prefsRef.current;
      const targetVol = prefs.muted ? 0 : prefs.volume;
      const zhEl = zhAudioRef.current;
      const enEl = enAudioRef.current;

      const advanceAfterLine = () => {
        if (!isPlayingRef.current) return;
        if (isLoopingRef.current) {
          playLineSequence(track, line, continueSequence);
          return;
        }
        if (!continueSequence) {
          setIsPlaying(false);
          setEchoPhase('idle');
          return;
        }
        const idx = track.lines.findIndex((l) => l.id === line.id);
        const nextLine = track.lines[idx + 1];
        if (nextLine) {
          playLineSequence(track, nextLine, true);
        } else {
          setIsPlaying(false);
          setEchoPhase('idle');
        }
      };

      const runEnglishThenAdvance = () => {
        if (!isPlayingRef.current) return;
        setEchoPhase('english');
        if (enEl && enAudioUrl && (track.enMedia || track.enAudioUrl)) {
          enEl.currentTime = line.enStart;
          enEl.playbackRate = prefs.playbackSpeed;
          enEl.volume = 0;
          enEl.play().catch(() => {
            speakText(line.english, 'en-US', prefs.playbackSpeed, targetVol, advanceAfterLine);
          });
          fadeAudioVolume(enEl, 0, targetVol, 90);
          synthTimerRef.current = window.setInterval(() => {
            if (enEl.currentTime >= line.enEnd || enEl.ended) {
              clearTimers();
              fadeAudioVolume(enEl, enEl.volume, 0, 80, () => {
                enEl.pause();
                enEl.volume = targetVol;
                advanceAfterLine();
              });
            }
          }, 80);
        } else {
          speakText(line.english, 'en-US', prefs.playbackSpeed, targetVol, advanceAfterLine);
        }
      };

      const afterMandarin = () => {
        if (!isPlayingRef.current) return;
        if (prefsRef.current.syncMode === 'echo') {
          setEchoPhase('pause');
          echoTimerRef.current = window.setTimeout(() => {
            runEnglishThenAdvance();
          }, prefsRef.current.echoPauseSeconds * 1000);
        } else {
          advanceAfterLine();
        }
      };

      setEchoPhase(prefs.syncMode === 'echo' ? 'mandarin' : 'idle');

      // Real <audio> element playback for verbatim bundled or uploaded MP3/WAV
      if (zhEl && zhAudioUrl && (track.zhMedia || track.zhAudioUrl)) {
        zhEl.currentTime = line.zhStart;
        zhEl.playbackRate = prefs.playbackSpeed;
        zhEl.volume = 0;
        zhEl.play().catch(() => {
          setIsPlaying(false);
        });
        fadeAudioVolume(zhEl, 0, targetVol, 95);

        synthTimerRef.current = window.setInterval(() => {
          if (!zhEl) return;
          setCurrentTimeSec(zhEl.currentTime);
          if (zhEl.currentTime >= line.zhEnd || zhEl.ended) {
            clearTimers();
            fadeAudioVolume(zhEl, zhEl.volume, 0, 85, () => {
              zhEl.pause();
              zhEl.volume = targetVol;
              afterMandarin();
            });
          }
        }, 70);
        return;
      }

      // Fallback playhead clock + Web Speech API zh-CN
      const lineDuration = Math.max(0.8, (line.zhEnd - line.zhStart) / prefs.playbackSpeed);
      const startedAt = performance.now();
      let speechDone = false;
      let timerDone = false;

      const maybeFinish = () => {
        if (speechDone && timerDone) {
          clearTimers();
          setCurrentTimeSec(line.zhEnd);
          afterMandarin();
        }
      };

      synthTimerRef.current = window.setInterval(() => {
        const elapsed = (performance.now() - startedAt) / 1000;
        const pct = Math.min(1, elapsed / lineDuration);
        setCurrentTimeSec(Number((line.zhStart + (line.zhEnd - line.zhStart) * pct).toFixed(2)));
        if (pct >= 1) {
          timerDone = true;
          maybeFinish();
        }
      }, 60);

      speakText(toSimplified(line.simplified), 'zh-CN', prefs.playbackSpeed, targetVol, () => {
        speechDone = true;
        timerDone = true;
        maybeFinish();
      });
    },
    [clearTimers, enAudioUrl, zhAudioUrl]
  );

  const handleTogglePlay = useCallback(() => {
    if (!activeTrack) {
      setUploadOpen(true);
      return;
    }
    playButtonCue(isPlaying ? 'stop' : 'play', studio.preferences.buttonCues);
    if (isPlaying) {
      stopPlayback();
    } else {
      const line =
        activeTrack.lines.find((l) => l.id === studio.activeLineId) ?? activeTrack.lines[0];
      if (line) playLineSequence(activeTrack, line, true);
    }
  }, [activeTrack, isPlaying, playLineSequence, stopPlayback, studio.activeLineId, studio.preferences.buttonCues]);

  const handleStop = useCallback(() => {
    if (!activeTrack) return;
    playButtonCue('stop', studio.preferences.buttonCues);
    const line = activeTrack.lines.find((l) => l.id === studio.activeLineId);
    stopPlayback(line);
  }, [activeTrack, stopPlayback, studio.activeLineId, studio.preferences.buttonCues]);

  const handleSeek = useCallback(
    (timeSec: number) => {
      if (!activeTrack) return;
      const clamped = Math.max(0, Math.min(activeTrack.durationSec, timeSec));
      setCurrentTimeSec(clamped);
      const matched = findLineAtTime(activeTrack.lines, clamped);
      if (matched) {
        setStudio((prev) => ({ ...prev, activeLineId: matched.id }));
      }
      if (zhAudioRef.current && zhAudioUrl) {
        zhAudioRef.current.currentTime = clamped;
      }
      if (isPlaying && matched) {
        playLineSequence(activeTrack, matched, true);
      }
    },
    [activeTrack, isPlaying, playLineSequence, zhAudioUrl]
  );

  const handleStepLine = useCallback(
    (delta: -1 | 1) => {
      if (!activeTrack) return;
      playButtonCue('step', studio.preferences.buttonCues);
      const idx = activeTrack.lines.findIndex((l) => l.id === studio.activeLineId);
      const nextIdx = Math.max(0, Math.min(activeTrack.lines.length - 1, idx + delta));
      const nextLine = activeTrack.lines[nextIdx];
      if (!nextLine) return;
      setStudio((prev) => ({ ...prev, activeLineId: nextLine.id }));
      setCurrentTimeSec(nextLine.zhStart);
      if (isPlaying) playLineSequence(activeTrack, nextLine, true);
    },
    [activeTrack, isPlaying, playLineSequence, studio.activeLineId, studio.preferences.buttonCues]
  );

  const handleReplayLine = useCallback(() => {
    if (!activeTrack) return;
    playButtonCue('play', studio.preferences.buttonCues);
    const line =
      activeTrack.lines.find((l) => l.id === studio.activeLineId) ?? activeTrack.lines[0];
    if (line) playLineSequence(activeTrack, line, false);
  }, [activeTrack, playLineSequence, studio.activeLineId, studio.preferences.buttonCues]);

  const handleToggleLoop = useCallback(() => {
    playButtonCue('step', studio.preferences.buttonCues);
    setIsLoopingLine((v) => !v);
  }, [studio.preferences.buttonCues]);

  const handleToggleBookmark = useCallback(
    (lineId: string) => {
      if (!activeTrack) return;
      playButtonCue('bookmark', studio.preferences.buttonCues);
      const key: BookmarkKey = makeBookmarkKey(activeTrack.id, lineId);
      setStudio((prev) => ({
        ...prev,
        bookmarks: prev.bookmarks.includes(key)
          ? prev.bookmarks.filter((b) => b !== key)
          : [...prev.bookmarks, key],
      }));
    },
    [activeTrack, studio.preferences.buttonCues]
  );

  const handleSelectToken = useCallback(
    (token: WordToken, line: TranscriptLine, fromTapToGloss?: boolean) => {
      if (!activeTrack) return;
      setSelectedToken(token);
      setStudio((prev) => ({ ...prev, activeLineId: line.id }));

      if (fromTapToGloss) {
        const wasPlaying = isPlayingRef.current;
        const prefs = prefsRef.current;
        const targetVol = prefs.muted ? 0 : prefs.volume;
        const enEl = enAudioRef.current;

        clearTimers();
        stopSpeech();
        if (zhAudioRef.current && !zhAudioRef.current.paused) {
          fadeAudioVolume(zhAudioRef.current, zhAudioRef.current.volume, 0, 80, () => {
            zhAudioRef.current?.pause();
          });
        }

        const resumeAfter = () => {
          if (wasPlaying) {
            playLineSequence(activeTrack, line, true);
          }
        };

        if (
          enEl &&
          enAudioUrl &&
          (activeTrack.enMedia || activeTrack.enAudioUrl) &&
          token.simplified === line.simplified
        ) {
          enEl.currentTime = line.enStart;
          enEl.play().catch(() => {
            speakText(token.english, 'en-US', prefs.playbackSpeed, targetVol, resumeAfter);
          });
          synthTimerRef.current = window.setInterval(() => {
            if (enEl.currentTime >= line.enEnd || enEl.ended) {
              clearTimers();
              enEl.pause();
              resumeAfter();
            }
          }, 80);
        } else {
          speakText(token.english, 'en-US', prefs.playbackSpeed, targetVol, resumeAfter);
        }
      }
    },
    [activeTrack, clearTimers, enAudioUrl, playLineSequence]
  );

  const handleUpdatePreferences = useCallback((patch: Partial<StudioPreferences>) => {
    setStudio((prev) => ({
      ...prev,
      preferences: { ...prev.preferences, ...patch },
    }));
  }, []);

  const handleSelectTrack = useCallback(
    (bookId: ShelfId, lessonId: string, trackId: string) => {
      stopPlayback();
      const targetTrack = allTracks.find((t) => t.id === trackId);
      setStudio((prev) => ({
        ...prev,
        activeBookId: bookId,
        activeLessonId: lessonId,
        activeTrackId: trackId,
        activeLineId: targetTrack?.lines[0]?.id ?? '',
        preferences: { ...prev.preferences, libraryOpen: false },
      }));
      setActiveView('listen');
    },
    [allTracks, stopPlayback]
  );

  const handleCreateUploadedTrack = useCallback(
    ({
      track,
      newUnit,
      newLesson,
      convertedCount,
    }: {
      track: Track;
      newUnit?: Unit;
      newLesson?: Lesson;
      convertedCount: number;
    }) => {
      stopPlayback();
      setStudio((prev) => {
        const existingChars = new Set(prev.characterCards.map((c) => c.char));
        const addedCards: CharacterCard[] = [];

        for (const line of track.lines) {
          // Skip auto-generated placeholder lines
          if (line.simplified.includes('点击编辑或导入字幕')) continue;
          const uniqueChars = extractUniqueHanzi(line.simplified);
          for (const ch of uniqueChars) {
            if (existingChars.has(ch)) continue;
            existingChars.add(ch);
            addedCards.push(
              buildCharacterCard(ch, {
                bookId: track.bookId,
                lessonId: track.lessonId,
                trackId: track.id,
                lineId: line.id,
                zhStart: line.zhStart,
                zhEnd: line.zhEnd,
                exampleZh: line.simplified,
                examplePinyin: line.pinyin,
                exampleEn: line.english,
              })
            );
          }
        }

        return {
          ...prev,
          activeBookId: track.bookId,
          activeLessonId: track.lessonId,
          activeTrackId: track.id,
          activeLineId: track.lines[0]?.id ?? '',
          userLibrary: {
            units: newUnit ? [...prev.userLibrary.units, newUnit] : prev.userLibrary.units,
            lessons: newLesson ? [...prev.userLibrary.lessons, newLesson] : prev.userLibrary.lessons,
            tracks: [...prev.userLibrary.tracks, track],
          },
          characterCards: [...prev.characterCards, ...addedCards],
          preferences: { ...prev.preferences, libraryOpen: false },
        };
      });
      setActiveView('listen');
      if (convertedCount > 0) {
        showToast(
          `Saved "${track.title}" · Converted ${convertedCount} Traditional character${convertedCount === 1 ? '' : 's'} to Simplified.`
        );
      } else {
        showToast(`Saved "${track.title}" to your local library.`);
      }
    },
    [showToast, stopPlayback]
  );

  const handleJumpToLine = useCallback(
    (trackId: string, lineId: string, _zhStart: number) => {
      const track = allTracks.find((t) => t.id === trackId);
      const line = track?.lines.find((l) => l.id === lineId);
      if (!track || !line) return;
      setStudio((prev) => ({
        ...prev,
        activeBookId: track.bookId,
        activeLessonId: track.lessonId,
        activeTrackId: track.id,
        activeLineId: line.id,
      }));
      setActiveView('listen');
      window.setTimeout(() => {
        playLineSequence(track, line, false);
      }, 60);
    },
    [allTracks, playLineSequence]
  );

  const handleToggleSaveVocab = useCallback(
    (vocabId: string) => {
      playButtonCue('bookmark', studio.preferences.buttonCues);
      setStudio((prev) => ({
        ...prev,
        savedVocabIds: prev.savedVocabIds.includes(vocabId)
          ? prev.savedVocabIds.filter((id) => id !== vocabId)
          : [...prev.savedVocabIds, vocabId],
      }));
    },
    [studio.preferences.buttonCues]
  );

  const handleUpdateCard = useCallback((char: string, updated: CharacterCard) => {
    setStudio((prev) => ({
      ...prev,
      characterCards: prev.characterCards.map((c) => (c.char === char ? updated : c)),
    }));
  }, []);

  const handleAddCard = useCallback(
    (card: CharacterCard) => {
      const cleanChar = toSimplified(card.char).slice(0, 1);
      if (!cleanChar) return;
      const normalizedCard: CharacterCard = { ...card, char: cleanChar };
      setStudio((prev) => {
        const exists = prev.characterCards.some((c) => c.char === cleanChar);
        return {
          ...prev,
          characterCards: exists
            ? prev.characterCards.map((c) => (c.char === cleanChar ? normalizedCard : c))
            : [...prev.characterCards, normalizedCard],
        };
      });
      showToast(`Added character card “${cleanChar}” (Simplified Chinese).`);
    },
    [showToast]
  );

  const handleToggleSaveCard = useCallback(
    (char: string) => {
      playButtonCue('bookmark', studio.preferences.buttonCues);
      setStudio((prev) => ({
        ...prev,
        characterCards: prev.characterCards.map((c) =>
          c.char === char ? { ...c, saved: !c.saved } : c
        ),
      }));
    },
    [studio.preferences.buttonCues]
  );

  const handleRateCharacter = useCallback((char: string, outcome: Exclude<MasteryStatus, 'new'>) => {
    setStudio((prev) => {
      const existing = prev.characterMastery[char] ?? {
        char,
        status: 'new' as MasteryStatus,
        attempts: 0,
        correct: 0,
        lastReviewedAt: new Date().toISOString(),
        nextReviewAt: new Date().toISOString(),
      };
      const now = new Date();
      const daysAhead = outcome === 'mastered' ? 7 : outcome === 'due' ? 1 : 0;
      const nextDate = new Date(now.getTime() + daysAhead * 24 * 60 * 60 * 1000);
      return {
        ...prev,
        characterMastery: {
          ...prev.characterMastery,
          [char]: {
            char,
            status: outcome,
            attempts: existing.attempts + 1,
            correct: existing.correct + (outcome === 'mastered' ? 1 : 0),
            lastReviewedAt: now.toISOString(),
            nextReviewAt: nextDate.toISOString(),
          },
        },
        practiceStats: {
          ...prev.practiceStats,
          recallTried: prev.practiceStats.recallTried + 1,
          recallMastered: prev.practiceStats.recallMastered + (outcome === 'mastered' ? 1 : 0),
        },
      };
    });
  }, []);

  const handleGoToStrokes = useCallback((char: string) => {
    setStrokeTargetChar(toSimplified(char).slice(0, 1));
    setActiveView('strokes');
  }, []);

  const handleSpeak = useCallback(
    (text: string) => {
      speakText(
        toSimplified(text),
        'zh-CN',
        studio.preferences.playbackSpeed,
        studio.preferences.muted ? 0 : studio.preferences.volume
      );
    },
    [studio.preferences.muted, studio.preferences.playbackSpeed, studio.preferences.volume]
  );

  const handleRateSrs = useCallback((cardKey: string, rating: 'again' | 'good' | 'easy') => {
    setStudio((prev) => ({
      ...prev,
      srs: {
        ...prev.srs,
        [cardKey]: computeNextSrsState(prev.srs[cardKey], rating),
      },
    }));
  }, []);

  const handleRecordAnswer = useCallback((kind: QuizKind, correct: boolean) => {
    setStudio((prev) => ({
      ...prev,
      practiceStats: {
        ...prev.practiceStats,
        listeningAnswered:
          prev.practiceStats.listeningAnswered + (kind === 'listening' ? 1 : 0),
        listeningCorrect:
          prev.practiceStats.listeningCorrect + (kind === 'listening' && correct ? 1 : 0),
        readingAnswered:
          prev.practiceStats.readingAnswered + (kind === 'reading' ? 1 : 0),
        readingCorrect:
          prev.practiceStats.readingCorrect + (kind === 'reading' && correct ? 1 : 0),
      },
    }));
  }, []);

  const handleExportJson = useCallback(() => {
    const json = exportStateAsJson(studio);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `putonghua-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [studio]);

  const handleImportJson = useCallback(async (file: File) => {
    const text = await file.text();
    const imported = importStateFromJson(text);
    setStudio(imported);
    showToast('Backup restored and normalized to Simplified Chinese.');
  }, [showToast]);

  // Keyboard shortcuts: Space, S, Left/Right, R, L, B
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || target?.isContentEditable) {
        return;
      }
      if (uploadOpen || activeView !== 'listen' || !activeTrack) return;

      if (e.code === 'Space') {
        e.preventDefault();
        handleTogglePlay();
      } else if (e.key.toLowerCase() === 's') {
        e.preventDefault();
        handleStop();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handleStepLine(-1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleStepLine(1);
      } else if (e.key.toLowerCase() === 'r') {
        e.preventDefault();
        handleReplayLine();
      } else if (e.key.toLowerCase() === 'l') {
        e.preventDefault();
        handleToggleLoop();
      } else if (e.key.toLowerCase() === 'b') {
        e.preventDefault();
        handleToggleBookmark(studio.activeLineId);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeTrack,
    activeView,
    handleReplayLine,
    handleStepLine,
    handleStop,
    handleToggleBookmark,
    handleToggleLoop,
    handleTogglePlay,
    studio.activeLineId,
    uploadOpen,
  ]);

  const savedVocabItems = useMemo(
    () => allVocab.filter((v) => savedVocabSet.has(v.id)),
    [allVocab, savedVocabSet]
  );

  const savedCount =
    studio.characterCards.length + studio.bookmarks.length + savedVocabItems.length;

  return (
    <div className="min-h-screen bg-[#f6f5f0] text-[#142028]">
      {/* Hidden dual <audio preload="metadata"> sync elements for verbatim uploaded audio */}
      <audio ref={zhAudioRef} src={zhAudioUrl ?? undefined} preload="metadata" className="hidden" />
      <audio ref={enAudioRef} src={enAudioUrl ?? undefined} preload="metadata" className="hidden" />

      <StudioHeader
        activeView={activeView}
        onSelectView={setActiveView}
        savedCount={savedCount}
        hasActiveTrack={Boolean(activeTrack)}
        isPlaying={isPlaying}
        onTogglePrimaryAction={() => {
          if (!activeTrack) {
            setUploadOpen(true);
            return;
          }
          if (activeView !== 'listen') setActiveView('listen');
          handleTogglePlay();
        }}
      />

      <LibraryDrawer
        isOpen={studio.preferences.libraryOpen}
        onToggleOpen={() =>
          handleUpdatePreferences({ libraryOpen: !studio.preferences.libraryOpen })
        }
        shelves={SHELVES}
        units={allUnits}
        lessons={allLessons}
        tracks={allTracks}
        activeBookId={studio.activeBookId}
        activeLessonId={studio.activeLessonId}
        activeTrackId={studio.activeTrackId}
        onSelectTrack={handleSelectTrack}
        onOpenUpload={() => setUploadOpen(true)}
      />

      {activeView === 'listen' && (
        <ListenView
          track={activeTrack}
          activeLineId={studio.activeLineId}
          selectedToken={selectedToken}
          currentTimeSec={currentTimeSec}
          isPlaying={isPlaying}
          isLoopingLine={isLoopingLine}
          echoPhase={echoPhase}
          bookmarks={studio.bookmarks}
          savedVocabSet={savedVocabSet}
          preferences={studio.preferences}
          pdfUrl={pdfUrl}
          onUpdatePreferences={handleUpdatePreferences}
          onSeek={handleSeek}
          onTogglePlay={handleTogglePlay}
          onStop={handleStop}
          onPrevLine={() => handleStepLine(-1)}
          onNextLine={() => handleStepLine(1)}
          onReplayLine={handleReplayLine}
          onToggleLoopLine={handleToggleLoop}
          onPlayLine={(line) => {
            if (!activeTrack) return;
            playButtonCue('play', studio.preferences.buttonCues);
            playLineSequence(activeTrack, line, false);
          }}
          onStopLine={(line) => {
            playButtonCue('stop', studio.preferences.buttonCues);
            stopPlayback(line);
          }}
          onLoopLine={(line) => {
            if (!activeTrack) return;
            const same = studio.activeLineId === line.id && isLoopingLine;
            setStudio((prev) => ({ ...prev, activeLineId: line.id }));
            setIsLoopingLine(!same);
            if (!same) playLineSequence(activeTrack, line, false);
          }}
          onToggleBookmark={handleToggleBookmark}
          onSelectToken={handleSelectToken}
          onSelectLine={(line) => {
            setStudio((prev) => ({ ...prev, activeLineId: line.id }));
            setCurrentTimeSec(line.zhStart);
          }}
          onHearInspectorAudio={() => {
            if (!activeTrack) return;
            const line =
              activeTrack.lines.find((l) => l.id === studio.activeLineId) ?? activeTrack.lines[0];
            if (line) playLineSequence(activeTrack, line, false);
          }}
          onSpeakText={handleSpeak}
          onToggleSaveInspectorToken={() => {
            if (!activeTrack || !selectedToken) return;
            handleToggleSaveVocab(`v-${activeTrack.id}-${selectedToken.id}`);
          }}
          onOpenUpload={() => setUploadOpen(true)}
          onGoToCards={() => setActiveView('cards')}
        />
      )}

      {activeView === 'cards' && (
        <CardsView
          cards={studio.characterCards}
          onUpdateCard={handleUpdateCard}
          onAddCard={handleAddCard}
          onToggleSaveCard={handleToggleSaveCard}
          onSpeak={handleSpeak}
          onGoToListen={() => setActiveView('listen')}
          onGoToStrokes={handleGoToStrokes}
          onOpenUpload={() => setUploadOpen(true)}
        />
      )}

      {activeView === 'strokes' && (
        <StrokesView
          cards={studio.characterCards}
          initialChar={strokeTargetChar}
          onSpeak={handleSpeak}
          onOpenUpload={() => setUploadOpen(true)}
        />
      )}

      {activeView === 'test' && (
        <TestView
          cards={studio.characterCards}
          mastery={studio.characterMastery}
          tracks={allTracks}
          activeBookId={studio.activeBookId}
          activeLessonId={studio.activeLessonId}
          echoPauseSeconds={studio.preferences.echoPauseSeconds}
          practiceStats={studio.practiceStats}
          onRateCharacter={handleRateCharacter}
          onPlaySnippet={(trackId, line) => {
            const track = allTracks.find((t) => t.id === trackId);
            if (track) playLineSequence(track, line, false);
          }}
          onSpeak={handleSpeak}
          onRecordAnswer={handleRecordAnswer}
          onCompleteShadowCard={() =>
            setStudio((prev) => ({
              ...prev,
              practiceStats: {
                ...prev.practiceStats,
                shadowingCompleted: prev.practiceStats.shadowingCompleted + 1,
              },
            }))
          }
          onOpenUpload={() => setUploadOpen(true)}
        />
      )}

      {activeView === 'saved' && (
        <SavedView
          characterCards={studio.characterCards}
          characterMastery={studio.characterMastery}
          bookmarks={studio.bookmarks}
          savedVocabItems={savedVocabItems}
          tracks={allTracks}
          srs={studio.srs}
          onJumpToLine={handleJumpToLine}
          onGoToStrokes={handleGoToStrokes}
          onRemoveBookmark={(key) =>
            setStudio((prev) => ({
              ...prev,
              bookmarks: prev.bookmarks.filter((b) => b !== key),
            }))
          }
          onRemoveSavedVocab={handleToggleSaveVocab}
          onRateSrs={handleRateSrs}
          onSpeak={handleSpeak}
          onExportJson={handleExportJson}
          onImportJson={handleImportJson}
          onClearAll={() => {
            stopPlayback();
            setStudio({
              ...INITIAL_STATE,
              bookmarks: [],
              savedVocabIds: [],
              customVocab: [],
              characterCards: [],
              characterMastery: {},
              srs: {},
            });
            showToast('Cleared all local lessons, cards, and progress.');
          }}
          onOpenUpload={() => setUploadOpen(true)}
        />
      )}

      <UploadAudioModal
        isOpen={uploadOpen}
        onClose={() => setUploadOpen(false)}
        shelves={SHELVES}
        units={allUnits}
        lessons={allLessons}
        defaultBookId={studio.activeBookId}
        defaultLessonId={studio.activeLessonId}
        onCreateUploadedTrack={handleCreateUploadedTrack}
      />

      {statusToast && (
        <div
          role="status"
          className="fixed bottom-4 left-1/2 z-50 -translate-x-1/2 rounded-lg border border-[#0f5c5c]/30 bg-[#142028] px-4 py-2.5 text-xs font-medium text-white shadow-lg"
        >
          {statusToast}
        </div>
      )}

      {!isOnline && (
        <div
          role="status"
          className="fixed right-4 bottom-4 z-40 rounded-lg border border-[#a14908]/40 bg-[#fcf3e8] px-3.5 py-2 text-xs font-semibold text-[#853b05] shadow-md"
        >
          Offline mode — local library and saved audio remain ready.
        </div>
      )}
    </div>
  );
}

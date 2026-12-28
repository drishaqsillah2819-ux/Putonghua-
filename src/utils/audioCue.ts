/**
 * Lightweight optional Web Audio tactile cues and Web Speech API helper (100% free, zero API keys).
 */

let sharedCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!sharedCtx) sharedCtx = new AudioCtx();
    if (sharedCtx.state === 'suspended') {
      sharedCtx.resume().catch(() => {});
    }
    return sharedCtx;
  } catch {
    return null;
  }
}

export function playButtonCue(
  kind: 'play' | 'stop' | 'bookmark' | 'step' | 'complete',
  enabled: boolean
): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  const freqMap: Record<typeof kind, number> = {
    play: 520,
    stop: 310,
    bookmark: 660,
    step: 420,
    complete: 587,
  };

  osc.type = 'sine';
  osc.frequency.setValueAtTime(freqMap[kind], now);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.045, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.095);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.11);
}

/**
 * Speaks Mandarin (`zh-CN`) or English (`en-US`) using browser Web Speech API as a zero-cost fallback.
 */
export function speakText(
  text: string,
  lang: 'zh-CN' | 'en-US',
  rate: number = 1.0,
  volume: number = 0.9,
  onEnd?: () => void
): () => void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window) || !text.trim()) {
    onEnd?.();
    return () => {};
  }

  let cancelled = false;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    utterance.rate = Math.max(0.6, Math.min(1.4, rate));
    utterance.volume = Math.max(0, Math.min(1, volume));

    const voices = window.speechSynthesis.getVoices();
    const preferred = voices.find((v) => v.lang.toLowerCase().startsWith(lang.toLowerCase().slice(0, 2)));
    if (preferred) utterance.voice = preferred;

    utterance.onend = () => {
      if (!cancelled) onEnd?.();
    };
    utterance.onerror = () => {
      if (!cancelled) onEnd?.();
    };

    window.speechSynthesis.speak(utterance);
  } catch {
    onEnd?.();
  }

  return () => {
    cancelled = true;
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore cancel errors
    }
  };
}

export function stopSpeech(): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore
  }
}

/**
 * Smoothly ramps an HTMLAudioElement's volume over `durationMs` to avoid clicks/pops.
 */
export function fadeAudioVolume(
  el: HTMLAudioElement | null,
  from: number,
  to: number,
  durationMs: number = 110,
  onComplete?: () => void
): () => void {
  if (!el) {
    onComplete?.();
    return () => {};
  }
  const safeFrom = Math.max(0, Math.min(1, from));
  const safeTo = Math.max(0, Math.min(1, to));
  let rafId = 0;
  let cancelled = false;
  const start = performance.now();

  el.volume = safeFrom;

  const tick = (now: number) => {
    if (cancelled) return;
    const progress = Math.min(1, (now - start) / Math.max(16, durationMs));
    const eased = progress * (2 - progress);
    el.volume = Math.max(0, Math.min(1, safeFrom + (safeTo - safeFrom) * eased));
    if (progress < 1) {
      rafId = requestAnimationFrame(tick);
    } else {
      onComplete?.();
    }
  };

  rafId = requestAnimationFrame(tick);

  return () => {
    cancelled = true;
    cancelAnimationFrame(rafId);
  };
}

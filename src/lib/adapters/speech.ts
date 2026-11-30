import type { LanguageCode, VoiceOrbState, VoicePackId, VoicePreset } from '../../types';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onaudiostart: (() => void) | null;
  onspeechstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

export interface EnhancedConfig {
  sarvamKey: string;
  llmKey: string;
  llmBaseUrl: string;
  llmModel: string;
  smsKey: string;
}

export function getEnhancedConfig(): EnhancedConfig {
  const env: Record<string, string | undefined> =
    (typeof import.meta !== 'undefined' &&
      (import.meta as unknown as { env?: Record<string, string | undefined> }).env) ||
    {};
  return {
    sarvamKey: String(env.VITE_SARVAM_API_KEY || '').trim(),
    llmKey: String(env.VITE_LLM_API_KEY || '').trim(),
    llmBaseUrl: String(env.VITE_LLM_BASE_URL || 'https://api.openai.com/v1').trim(),
    llmModel: String(env.VITE_LLM_MODEL || 'gpt-4o-mini').trim(),
    smsKey: String(env.VITE_SMS_API_KEY || '').trim()
  };
}

export function getKeyModeStatus(): {
  hasSarvam: boolean;
  hasLLM: boolean;
  hasSMS: boolean;
  label: string;
} {
  const cfg = getEnhancedConfig();
  const hasSarvam = Boolean(cfg.sarvamKey);
  const hasLLM = Boolean(cfg.llmKey);
  const hasSMS = Boolean(cfg.smsKey);
  if (hasSarvam || hasLLM || hasSMS) {
    return { hasSarvam, hasLLM, hasSMS, label: 'Enhanced mode (optional API key configured)' };
  }
  return { hasSarvam, hasLLM, hasSMS, label: 'Local mode (no API keys required)' };
}

export function getSpeechRecognitionCtor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

export function hasSpeechRecognitionSupport(): boolean {
  return getSpeechRecognitionCtor() !== null;
}

export interface DeviceVoiceOption {
  name: string;
  lang: string;
  provider: 'device' | 'sarvam';
}

export function getVoicesForLanguage(lang: LanguageCode): DeviceVoiceOption[] {
  const options: DeviceVoiceOption[] = [];
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    const prefix = lang.split('-')[0].toLowerCase();
    const voices = window.speechSynthesis.getVoices();
    for (const v of voices) {
      if (v.lang.toLowerCase().startsWith(prefix)) {
        options.push({ name: v.name, lang: v.lang, provider: 'device' });
      }
    }
  }
  const { sarvamKey } = getEnhancedConfig();
  if (sarvamKey) {
    options.push(
      { name: 'Sarvam Anushka (Enhanced)', lang, provider: 'sarvam' },
      { name: 'Sarvam Meera (Enhanced)', lang, provider: 'sarvam' }
    );
  }
  return options;
}

const PRESET_PROSODY: Record<VoicePreset, { rate: number; pitch: number }> = {
  slow: { rate: 0.82, pitch: 1.0 },
  normal: { rate: 0.94, pitch: 1.0 },
  friendly: { rate: 0.96, pitch: 1.08 }
};

export interface VoicePackConfig {
  id: VoicePackId;
  label: string;
  regionTag: string;
  description: string;
  preferredLangs: string[];
  rateOffset: number;
  pitchOffset: number;
}

export const VOICE_PACKS: VoicePackConfig[] = [
  {
    id: 'saathi_warm',
    label: 'Saathi Warm',
    regionTag: 'National',
    description: 'Balanced calm voice across Hindi, Kannada & English',
    preferredLangs: ['en-in', 'hi-in', 'kn-in'],
    rateOffset: 0,
    pitchOffset: 0
  },
  {
    id: 'asha_didi',
    label: 'ASHA Didi',
    regionTag: 'Elder-friendly',
    description: 'Slower, warmer delivery for elders & noisy rooms',
    preferredLangs: ['hi-in', 'kn-in', 'en-in'],
    rateOffset: -0.1,
    pitchOffset: 0.06
  },
  {
    id: 'ka_south',
    label: 'Karnataka (KA)',
    regionTag: 'KA',
    description: 'Prefers Kannada / South Indian voice cadence',
    preferredLangs: ['kn-in', 'kn', 'en-in'],
    rateOffset: -0.02,
    pitchOffset: 0.03
  },
  {
    id: 'mh_west',
    label: 'Maharashtra (MH)',
    regionTag: 'MH',
    description: 'Prefers Marathi / Western Hindi cadence',
    preferredLangs: ['mr-in', 'mr', 'hi-in', 'en-in'],
    rateOffset: 0.02,
    pitchOffset: -0.02
  },
  {
    id: 'tn_clear',
    label: 'Tamil Nadu (TN)',
    regionTag: 'TN',
    description: 'Prefers Tamil / Crisp South articulation',
    preferredLangs: ['ta-in', 'ta', 'en-in'],
    rateOffset: -0.04,
    pitchOffset: 0.05
  },
  {
    id: 'mp_heartland',
    label: 'Madhya Pradesh (MP)',
    regionTag: 'MP',
    description: 'Prefers steady central Hindi voice cadence',
    preferredLangs: ['hi-in', 'hi', 'en-in'],
    rateOffset: -0.04,
    pitchOffset: -0.04
  }
];

/**
 * Tap-to-start recognition that automatically stops after a natural pause (~2.2s of silence),
 * emitting SpeechRecognition lifecycle states for the animated Voice Orb.
 */
export function startTapRecognition(opts: {
  language: LanguageCode;
  pauseMs?: number;
  maxMs?: number;
  onStateChange?: (state: VoiceOrbState) => void;
  onInterim: (text: string) => void;
  onFinal: (text: string, confidence: number) => void;
  onError: (code: string) => void;
  onEnd: () => void;
}): () => void {
  const Ctor = getSpeechRecognitionCtor();
  if (!Ctor) {
    opts.onError('unsupported');
    return () => {};
  }

  const recognition = new Ctor();
  recognition.lang = opts.language;
  recognition.continuous = true;
  recognition.interimResults = true;
  recognition.maxAlternatives = 1;

  let latestTranscript = '';
  let finalConfidence = 0.85;
  let emittedFinal = false;
  let silenceTimer: ReturnType<typeof setTimeout> | null = null;
  let maxTimer: ReturnType<typeof setTimeout> | null = null;

  const clearTimers = () => {
    if (silenceTimer) {
      clearTimeout(silenceTimer);
      silenceTimer = null;
    }
    if (maxTimer) {
      clearTimeout(maxTimer);
      maxTimer = null;
    }
  };

  const stopNow = () => {
    clearTimers();
    opts.onStateChange?.('thinking');
    try {
      recognition.stop();
    } catch {
      // Ignore if already stopped
    }
  };

  const bumpSilenceTimer = () => {
    if (silenceTimer) clearTimeout(silenceTimer);
    silenceTimer = setTimeout(() => {
      stopNow();
    }, opts.pauseMs ?? 2200);
  };

  recognition.onaudiostart = () => opts.onStateChange?.('listening');
  recognition.onspeechstart = () => opts.onStateChange?.('listening');

  recognition.onresult = (event: SpeechRecognitionEventLike) => {
    let combined = '';
    for (let i = 0; i < event.results.length; i += 1) {
      const result = event.results[i];
      const text = result[0]?.transcript || '';
      combined += `${text} `;
      if (result.isFinal && typeof result[0]?.confidence === 'number' && result[0].confidence > 0) {
        finalConfidence = result[0].confidence;
      }
    }
    latestTranscript = combined.trim();
    if (latestTranscript) {
      opts.onInterim(latestTranscript);
      bumpSilenceTimer();
    }
  };

  recognition.onerror = (event: SpeechRecognitionErrorEventLike) => {
    clearTimers();
    opts.onStateChange?.('idle');
    opts.onError(event.error || 'unknown');
  };

  recognition.onend = () => {
    clearTimers();
    if (!emittedFinal && latestTranscript) {
      emittedFinal = true;
      opts.onFinal(latestTranscript, finalConfidence);
    }
    opts.onStateChange?.('idle');
    opts.onEnd();
  };

  try {
    opts.onStateChange?.('listening');
    recognition.start();
    silenceTimer = setTimeout(() => stopNow(), 6000);
    maxTimer = setTimeout(() => stopNow(), opts.maxMs ?? 15000);
  } catch {
    clearTimers();
    opts.onStateChange?.('idle');
    opts.onError('start-failed');
  }

  return stopNow;
}

let activeWordTimer: ReturnType<typeof setInterval> | null = null;

export function stopSpeaking(): void {
  if (activeWordTimer) {
    clearInterval(activeWordTimer);
    activeWordTimer = null;
  }
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore cancellation errors
  }
}

export function speakText(opts: {
  text: string;
  language: LanguageCode;
  muted: boolean;
  voiceName?: string;
  preset?: VoicePreset;
  voicePack?: VoicePackId;
  onStart?: () => void;
  onWordIndex?: (wordIndex: number) => void;
  onEnd?: () => void;
  onMissingVoice?: () => void;
}): void {
  if (opts.muted || !opts.text.trim()) {
    opts.onWordIndex?.(-1);
    opts.onEnd?.();
    return;
  }
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    opts.onMissingVoice?.();
    opts.onWordIndex?.(-1);
    opts.onEnd?.();
    return;
  }

  const synth = window.speechSynthesis;
  const voices = synth.getVoices();
  const prefix = opts.language.split('-')[0].toLowerCase();
  const pack = VOICE_PACKS.find((p) => p.id === opts.voicePack) || VOICE_PACKS[0];
  const packVoice = pack.preferredLangs
    .map((lp) => voices.find((v) => v.lang.toLowerCase().startsWith(lp)))
    .find(Boolean);

  const matchingVoice =
    (opts.voiceName ? voices.find((v) => v.name === opts.voiceName) : undefined) ||
    voices.find((v) => v.lang.toLowerCase() === opts.language.toLowerCase()) ||
    voices.find((v) => v.lang.toLowerCase().startsWith(prefix)) ||
    packVoice;

  if (voices.length > 0 && !matchingVoice) {
    opts.onMissingVoice?.();
  }

  stopSpeaking();

  const words = opts.text.trim().split(/\s+/);
  let boundaryReceived = false;

  try {
    const utterance = new SpeechSynthesisUtterance(opts.text);
    utterance.lang = opts.language;
    if (matchingVoice) utterance.voice = matchingVoice;
    const prosody = PRESET_PROSODY[opts.preset || 'normal'];
    utterance.rate = Math.max(0.68, Math.min(1.25, prosody.rate + pack.rateOffset));
    utterance.pitch = Math.max(0.75, Math.min(1.25, prosody.pitch + pack.pitchOffset));

    utterance.onstart = () => {
      opts.onStart?.();
      opts.onWordIndex?.(0);
      // Timed fallback word highlighter when browser/voice does not fire onboundary
      let idx = 0;
      const intervalMs = Math.round(320 / prosody.rate);
      activeWordTimer = setInterval(() => {
        if (boundaryReceived) return;
        idx += 1;
        if (idx < words.length) {
          opts.onWordIndex?.(idx);
        }
      }, intervalMs);
    };

    utterance.onboundary = (ev) => {
      if (typeof ev.charIndex === 'number') {
        boundaryReceived = true;
        const prefixText = opts.text.slice(0, ev.charIndex + 1).trim();
        const wordIdx = Math.max(0, prefixText ? prefixText.split(/\s+/).length - 1 : 0);
        opts.onWordIndex?.(wordIdx);
      }
    };

    const finish = () => {
      if (activeWordTimer) {
        clearInterval(activeWordTimer);
        activeWordTimer = null;
      }
      opts.onWordIndex?.(-1);
      opts.onEnd?.();
    };

    utterance.onend = finish;
    utterance.onerror = finish;
    synth.speak(utterance);
  } catch {
    opts.onWordIndex?.(-1);
    opts.onEnd?.();
  }
}

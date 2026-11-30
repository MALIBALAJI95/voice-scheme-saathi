import { AnimatePresence, motion } from 'framer-motion';
import { Keyboard, Mic, Send, Sparkles } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { UI_STRINGS, t } from '../i18n/strings';
import {
  hasSpeechRecognitionSupport,
  speakText,
  startTapRecognition,
  stopSpeaking
} from '../lib/adapters/speech';
import { playSoftCue } from '../lib/soundCues';
import { useAppStore } from '../state/store';

interface TapToSpeakOrbProps {
  onResult: (text: string, confidence: number) => void | Promise<void>;
  onInterim?: (text: string) => void;
  sampleText?: string;
  forceShowKeyboard?: boolean;
  inputPlaceholder?: string;
}

export default function TapToSpeakOrb({
  onResult,
  onInterim,
  sampleText,
  forceShowKeyboard = true,
  inputPlaceholder
}: TapToSpeakOrbProps) {
  const { state, dispatch } = useAppStore();
  const [showKeyboard, setShowKeyboard] = useState(true);
  const [draft, setDraft] = useState('');
  const stopRef = useRef<(() => void) | null>(null);
  const speechSupported = hasSpeechRecognitionSupport();

  const isListening = state.orbState === 'listening';
  const isThinking = state.orbState === 'thinking';

  useEffect(() => {
    if (forceShowKeyboard || state.micUnavailable || !speechSupported) {
      setShowKeyboard(true);
    }
  }, [forceShowKeyboard, state.micUnavailable, speechSupported]);

  function handleOrbClick() {
    if (isListening) {
      stopRef.current?.();
      return;
    }
    if (!speechSupported) {
      dispatch({ type: 'SET_MIC_UNAVAILABLE', unavailable: true });
      setShowKeyboard(true);
      return;
    }

    stopSpeaking();
    playSoftCue('listen', state.soundCues);
    let captured = '';
    let capturedConf = 0.85;

    stopRef.current = startTapRecognition({
      language: state.language,
      onStateChange: (nextState) => dispatch({ type: 'SET_ORB_STATE', orbState: nextState }),
      onInterim: (txt) => {
        captured = txt;
        onInterim?.(txt);
      },
      onFinal: (txt, conf) => {
        captured = txt;
        capturedConf = conf;
      },
      onError: (errCode) => {
        dispatch({ type: 'SET_ORB_STATE', orbState: 'idle' });
        if (
          errCode === 'not-allowed' ||
          errCode === 'service-not-allowed' ||
          errCode === 'unsupported'
        ) {
          dispatch({ type: 'SET_MIC_UNAVAILABLE', unavailable: true });
          setShowKeyboard(true);
        } else {
          const msg = t(UI_STRINGS.couldNotHear, state.language);
          dispatch({ type: 'SET_SAATHI_MESSAGE', message: msg });
          speakText({
            text: msg,
            language: state.language,
            muted: state.muted,
            voiceName: state.voiceName,
            preset: state.voicePreset
          });
          dispatch({ type: 'RECORD_SPEECH_FAILURE' });
        }
      },
      onEnd: () => {
        dispatch({ type: 'SET_ORB_STATE', orbState: 'idle' });
        if (captured.trim()) {
          void onResult(captured.trim(), capturedConf);
        }
      }
    });
  }

  function submitTyped(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) return;
    setDraft('');
    void onResult(trimmed, 0.95);
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-center gap-3">
        <button
          type="button"
          onClick={handleOrbClick}
          className={`relative min-h-[76px] flex-1 rounded-full px-6 py-4 font-extrabold text-xl flex items-center justify-center gap-3 shadow-md transition ${
            isListening
              ? 'bg-[var(--danger)] text-white orb-listening'
              : isThinking
                ? 'bg-[var(--civic)] text-white'
                : 'bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-text)]'
          }`}
        >
          <Mic className="w-7 h-7 shrink-0" aria-hidden="true" />
          <span>
            {isListening
              ? t(UI_STRINGS.listeningAutoStop, state.language)
              : isThinking
                ? '...'
                : t(UI_STRINGS.tapAndSpeak, state.language)}
          </span>

          {isListening && (
            <span className="inline-flex items-center gap-1 h-6 ml-1" aria-hidden="true">
              {[0, 1, 2, 3, 4].map((bar) => (
                <span
                  key={bar}
                  className="soundwave-bar w-1 h-5 rounded-full bg-white/95 inline-block"
                />
              ))}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setShowKeyboard((v) => !v)}
          aria-label={t(UI_STRINGS.typeInstead, state.language)}
          aria-expanded={showKeyboard}
          className={`w-[60px] h-[60px] rounded-full border-2 flex items-center justify-center shrink-0 transition ${
            showKeyboard
              ? 'bg-[var(--civic)] border-[var(--civic)] text-white'
              : 'bg-[var(--surface)] border-[var(--border-strong)] text-[var(--text)] hover:border-[var(--accent)]'
          }`}
        >
          <Keyboard className="w-6 h-6" aria-hidden="true" />
        </button>
      </div>

      <AnimatePresence initial={false}>
        {showKeyboard && (
          <motion.div
            key="keyboard-drawer"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16 }}
            className="space-y-1.5"
          >
            <form onSubmit={submitTyped} className="flex items-stretch gap-2">
              <input
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder={
                  inputPlaceholder ||
                  (state.language === 'hi-IN'
                    ? 'यहाँ लिखें या Wispr Flow / कीबोर्ड डिक्टेशन इस्तेमाल करें...'
                    : state.language === 'kn-IN'
                      ? 'ಇಲ್ಲಿ ಟೈಪ್ ಮಾಡಿ ಅಥವಾ Wispr Flow / ಕೀಬೋರ್ಡ್ ಧ್ವನಿ ಬಳಸಿ...'
                      : 'Type or use Wispr Flow / system dictation...')
                }
                aria-label={t(UI_STRINGS.typeInstead, state.language)}
                className="flex-1 min-w-0 min-h-[56px] rounded-2xl border-2 border-[var(--border)] bg-[var(--surface)] px-4 text-base sm:text-lg text-[var(--text)] focus:outline-none focus:border-[var(--accent)] shadow-2xs"
              />
              <button
                type="submit"
                disabled={!draft.trim()}
                className="min-h-[56px] rounded-2xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-40 text-[var(--accent-text)] px-5 font-bold text-lg inline-flex items-center gap-2 shrink-0"
              >
                <Send className="w-5 h-5" aria-hidden="true" />
                <span>{t(UI_STRINGS.send, state.language)}</span>
              </button>
            </form>
            <p className="text-xs font-semibold text-[var(--text-muted)] px-1">
              {state.language === 'hi-IN'
                ? 'टाइपिंग या Wispr Flow / कीबोर्ड डिक्टेशन सीधे इस बॉक्स में काम करता है।'
                : state.language === 'kn-IN'
                  ? 'ಟೈಪಿಂಗ್ ಅಥವಾ Wispr Flow / ಕೀಬೋರ್ಡ್ ಧ್ವನಿ ನೇರವಾಗಿ ಈ ಬಾಕ್ಸ್‌ನಲ್ಲಿ ಕೆಲಸ ಮಾಡುತ್ತದೆ.'
                  : 'Works with typing or system/keyboard dictation (such as Wispr Flow) directly into this text box.'}
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {sampleText && (
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => void onResult(sampleText, 0.95)}
            className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--accent-soft)] hover:border-[var(--accent)] text-[var(--accent-soft-text)] px-4 py-2 text-sm sm:text-base font-bold min-h-[48px]"
          >
            <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{t(UI_STRINGS.trySampleSentence, state.language)}</span>
          </button>
        </div>
      )}
    </div>
  );
}

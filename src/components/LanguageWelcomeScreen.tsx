import { motion } from 'framer-motion';
import {
  CheckCircle2,
  FileEdit,
  Languages,
  Lock,
  MessageCircle,
  Play,
  Printer,
  ShieldCheck
} from 'lucide-react';
import { useState } from 'react';
import { NATIVE_LANGUAGE_BUTTONS, UI_STRINGS, t } from '../i18n/strings';
import { speakText } from '../lib/adapters/speech';
import { useAppStore } from '../state/store';
import type { LanguageCode } from '../types';

const ONBOARDING_CARDS = [
  {
    Icon: MessageCircle,
    title: {
      'en-IN': '1. Talk to Saathi',
      'hi-IN': '1. साथी से बात करें',
      'kn-IN': '1. ಸಾಥಿಯೊಂದಿಗೆ ಮಾತನಾಡಿ'
    },
    body: {
      'en-IN': 'Speak about your family in your own language — no reading or typing needed.',
      'hi-IN': 'अपनी भाषा में परिवार के बारे में बोलें — पढ़ने या टाइप करने की ज़रूरत नहीं।',
      'kn-IN': 'ನಿಮ್ಮ ಭಾಷೆಯಲ್ಲಿ ಕುಟುಂಬದ ಬಗ್ಗೆ ಹೇಳಿ — ಓದುವ ಅಥವಾ ಟೈಪ್ ಮಾಡುವ ಅಗತ್ಯವಿಲ್ಲ.'
    }
  },
  {
    Icon: FileEdit,
    title: {
      'en-IN': '2. We fill & check IDs',
      'hi-IN': '2. फ़ॉर्म भरें और कागज़ जाँचें',
      'kn-IN': '2. ಅರ್ಜಿ ತುಂಬಿ, ದಾಖಲೆ ಪರೀಕ್ಷಿಸಿ'
    },
    body: {
      'en-IN': 'Saathi matches schemes, fills every sheet together, and catches paper mismatches.',
      'hi-IN': 'साथी सही योजनाएं खोजता है, फ़ॉर्म भरता है और कागज़ की गलतियाँ पहले ही पकड़ता है।',
      'kn-IN': 'ಸಾಥಿ ಅರ್ಹ ಯೋಜನೆಗಳನ್ನು ಹುಡುಕಿ, ಅರ್ಜಿಗಳನ್ನು ತುಂಬಿ, ದಾಖಲೆ ತಪ್ಪುಗಳನ್ನು ತೋರಿಸುತ್ತದೆ.'
    }
  },
  {
    Icon: Printer,
    title: {
      'en-IN': '3. Take it with you',
      'hi-IN': '3. प्रिंट और सूची साथ ले जाएं',
      'kn-IN': '3. ಪ್ರಿಂಟ್ ಮತ್ತು ಪಟ್ಟಿ ಒಯ್ಯಿರಿ'
    },
    body: {
      'en-IN': 'Saathi prepares applications (it does not submit to the government). Take your sheets free.',
      'hi-IN': 'साथी आवेदन तैयार करता है (सरकार को सीधे जमा नहीं करता)। तैयार कागज़ मुफ़्त में ले जाएं।',
      'kn-IN': 'ಸಾಥಿ ಅರ್ಜಿಗಳನ್ನು ಸಿದ್ಧಪಡಿಸುತ್ತದೆ (ಸರ್ಕಾರಕ್ಕೆ ಸಲ್ಲಿಸುವುದಿಲ್ಲ). ಉಚಿತವಾಗಿ ಕಚೇರಿಗೆ ಒಯ್ಯಿರಿ.'
    }
  }
];

const LANG_SUBTITLES: Record<LanguageCode, string> = {
  'hi-IN': 'बोलकर और पढ़कर फ़ॉर्म भरें · हिंदी आवाज',
  'kn-IN': 'ಮಾತನಾಡಿ ಅರ್ಜಿ ತುಂಬಿ · ಕನ್ನಡ ಧ್ವನಿ',
  'en-IN': 'Voice intake, ID check & A4 print kit'
};

export default function LanguageWelcomeScreen() {
  const { state, dispatch } = useAppStore();
  const [slideIdx, setSlideIdx] = useState(0);

  function selectLanguage(code: LanguageCode, greeting: string) {
    const suggestedTheme = code === 'kn-IN' ? 'harvest' : 'sunrise';
    dispatch({ type: 'UPDATE_SETTINGS', patch: { theme: suggestedTheme } });
    dispatch({
      type: 'CHOOSE_LANGUAGE_AND_START',
      language: code,
      greeting
    });
    speakText({
      text: greeting,
      language: code,
      muted: state.muted,
      voiceName: state.voiceName,
      preset: state.voicePreset,
      onStart: () => dispatch({ type: 'SET_ORB_STATE', orbState: 'speaking' }),
      onWordIndex: (idx) => dispatch({ type: 'SET_SPOKEN_WORD', wordIndex: idx }),
      onEnd: () => {
        dispatch({ type: 'SET_ORB_STATE', orbState: 'idle' });
        dispatch({ type: 'SET_SPOKEN_WORD', wordIndex: -1 });
      },
      onMissingVoice: () => dispatch({ type: 'MARK_VOICE_NOTIFIED', language: code })
    });
  }

  const currentCard = ONBOARDING_CARDS[slideIdx];
  const SlideIcon = currentCard.Icon;

  return (
    <section
      aria-label="Choose your language"
      className="flex-1 flex flex-col justify-center py-2 sm:py-6 relative z-10"
    >
      <div className="grid grid-cols-1 lg:grid-cols-[1.08fr_0.92fr] gap-6 lg:gap-10 items-center">
        {/* Left Zone: Editorial Civic Hero & Process Overview */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          className="space-y-4 sm:space-y-5"
        >
          <div className="flex items-center gap-3.5">
            <div className="w-16 h-16 rounded-2xl bg-[var(--accent-soft)] border border-[var(--border-strong)] flex items-center justify-center shadow-xs shrink-0">
              <svg viewBox="0 0 64 64" className="w-12 h-12" aria-hidden="true">
                <circle cx="32" cy="32" r="30" fill="#ffedd5" />
                <path d="M14 58c2-11 9-17 18-17s16 6 18 17" fill="#d9480f" />
                <circle cx="32" cy="27" r="12" fill="#f5c6a5" />
                <path d="M20 26c0-8 5-14 12-14s12 6 12 14c-3-4-8-6-12-6s-9 2-12 6z" fill="#3f271e" />
                <circle cx="32" cy="21" r="1.8" fill="#b91c1c" />
                <circle cx="27.5" cy="27.5" r="1.5" fill="#111318" />
                <circle cx="36.5" cy="27.5" r="1.5" fill="#111318" />
                <path
                  d="M27.5 32.5c1.3 1.8 7.7 1.8 9 0"
                  fill="none"
                  stroke="#7c2d12"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            </div>

            <div className="min-w-0">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--civic-soft)] text-[var(--civic-soft-text)] border border-[var(--border)] px-3 py-0.5 text-xs font-extrabold uppercase tracking-wider">
                <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  {state.language === 'hi-IN'
                    ? 'नागरिक सेवा सहायक'
                    : state.language === 'kn-IN'
                      ? 'ನಾಗರಿಕ ಸೇವಾ ಸಹಾಯಕ'
                      : 'Public Civic Assistant'}
                </span>
              </span>
              <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[var(--text)] mt-1">
                {t(UI_STRINGS.appName, state.language)}
              </h1>
            </div>
          </div>

          <p className="text-lg sm:text-xl font-semibold text-[var(--text-muted)] leading-relaxed max-w-xl">
            {state.language === 'hi-IN'
              ? 'अपनी आवाज़ में बोलें, सही सरकारी योजनाएं जानें, फ़ॉर्म भरें और कागज़ की गलतियाँ पहले ही जाँचें। साथी आवेदन तैयार करता है, सरकार को जमा नहीं करता।'
              : state.language === 'kn-IN'
                ? 'ನಿಮ್ಮ ಧ್ವನಿಯಲ್ಲಿ ಮಾತನಾಡಿ, ಅರ್ಹ ಯೋಜನೆಗಳನ್ನು ತಿಳಿಯಿರಿ, ಅರ್ಜಿ ತುಂಬಿ ಮತ್ತು ದಾಖಲೆ ತಪ್ಪುಗಳನ್ನು ಮೊದಲೇ ತಡೆಯಿರಿ. ಸಾಥಿ ಅರ್ಜಿ ಸಿದ್ಧಪಡಿಸುತ್ತದೆ, ಸರ್ಕಾರಕ್ಕೆ ಸಲ್ಲಿಸುವುದಿಲ್ಲ.'
                : 'Speak in your own language to find welfare schemes your household qualifies for, voice-fill every form, and catch document mismatches before applying.'}
          </p>

          {/* Desktop 3-Step Visual Journey Cards */}
          <div className="hidden sm:grid sm:grid-cols-3 gap-3">
            {ONBOARDING_CARDS.map((card, i) => {
              const CardIcon = card.Icon;
              return (
                <div
                  key={i}
                  className="card-elevated rounded-2xl p-3.5 space-y-2 border-t-2 border-t-[var(--civic)]"
                >
                  <div className="w-9 h-9 rounded-xl bg-[var(--civic-soft)] text-[var(--civic-soft-text)] flex items-center justify-center">
                    <CardIcon className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <p className="text-sm font-extrabold text-[var(--text)] leading-snug">
                    {card.title[state.language]}
                  </p>
                  <p className="text-xs text-[var(--text-muted)] leading-snug">
                    {card.body[state.language]}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Mobile Compact Skippable Onboarding */}
          {!state.onboardingSeen && (
            <div className="sm:hidden card-elevated rounded-3xl p-4 space-y-3">
              <div className="flex items-start gap-3">
                <div className="w-11 h-11 rounded-2xl bg-[var(--accent-soft)] text-[var(--accent-soft-text)] flex items-center justify-center shrink-0">
                  <SlideIcon className="w-6 h-6" aria-hidden="true" />
                </div>
                <div className="flex-1 min-w-0">
                  <h2 className="text-base font-extrabold">{currentCard.title[state.language]}</h2>
                  <p className="text-sm text-[var(--text-muted)]">{currentCard.body[state.language]}</p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2">
                <div className="flex gap-1.5">
                  {ONBOARDING_CARDS.map((_, i) => (
                    <button
                      key={i}
                      type="button"
                      aria-label={`Slide ${i + 1}`}
                      onClick={() => setSlideIdx(i)}
                      className={`min-h-0 h-2.5 rounded-full transition-all ${
                        i === slideIdx ? 'w-7 bg-[var(--accent)]' : 'w-2.5 bg-[var(--border)]'
                      }`}
                    />
                  ))}
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => dispatch({ type: 'DISMISS_ONBOARDING' })}
                    className="min-h-[40px] px-3 text-sm font-bold text-[var(--text-muted)]"
                  >
                    Skip
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      slideIdx < ONBOARDING_CARDS.length - 1
                        ? setSlideIdx((s) => s + 1)
                        : dispatch({ type: 'DISMISS_ONBOARDING' })
                    }
                    className="min-h-[40px] rounded-xl bg-[var(--surface-soft)] px-3.5 text-sm font-bold"
                  >
                    {slideIdx < ONBOARDING_CARDS.length - 1 ? 'Next' : 'Got it'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Civic Trust & Privacy Strip */}
          <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm font-bold text-[var(--text-muted)]">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--surface)] border border-[var(--border)] px-3 py-1.5">
              <Lock className="w-3.5 h-3.5 text-[var(--civic)]" aria-hidden="true" />
              <span>
                {state.language === 'hi-IN'
                  ? 'फ़ोन में सुरक्षित'
                  : state.language === 'kn-IN'
                    ? 'ನಿಮ್ಮ ಫೋನ್‌ನಲ್ಲಿ ಸುರಕ್ಷಿತ'
                    : 'Private on your device'}
              </span>
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--surface)] border border-[var(--border)] px-3 py-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-[var(--success)]" aria-hidden="true" />
              <span>
                {state.language === 'hi-IN'
                  ? 'मुफ़्त आवेदन तैयारी'
                  : state.language === 'kn-IN'
                    ? 'ಉಚಿತ ಅರ್ಜಿ ಸಿದ್ಧತೆ'
                    : 'Prepares only · Free counter sheets'}
              </span>
            </span>
          </div>
        </motion.div>

        {/* Right Zone: Elevated Tactile Language Picker & Instant Demo */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, delay: 0.05, ease: [0.22, 1, 0.36, 1] }}
          className="card-elevated rounded-3xl p-5 sm:p-6 space-y-4 border-2 border-[var(--border)]"
        >
          <div className="flex items-center justify-between gap-2 pb-1 border-b border-[var(--border)]">
            <p className="text-lg font-extrabold flex items-center gap-2 text-[var(--text)]">
              <Languages className="w-5 h-5 text-[var(--accent)]" aria-hidden="true" />
              <span>{t(UI_STRINGS.welcomeSubtitle, state.language)}</span>
            </p>
            <span className="rounded-full bg-[var(--accent-soft)] text-[var(--accent-soft-text)] px-2.5 py-0.5 text-xs font-extrabold tabular-nums">
              {state.language === 'hi-IN'
                ? '3 भाषाएँ'
                : state.language === 'kn-IN'
                  ? '3 ಭಾಷೆಗಳು'
                  : '3 Languages'}
            </span>
          </div>

          {/* Tactile Native Language Buttons */}
          <div className="space-y-3">
            {NATIVE_LANGUAGE_BUTTONS.map((btn) => (
              <button
                key={btn.code}
                type="button"
                onClick={() => selectLanguage(btn.code, btn.greeting)}
                className="interactive-card w-full min-h-[72px] rounded-2xl bg-[var(--surface-elevated)] border-2 border-[var(--border)] hover:border-[var(--accent)] px-5 py-3 flex items-center justify-between gap-3 text-left"
              >
                <div className="min-w-0">
                  <span className="text-2xl font-extrabold block text-[var(--text)] leading-tight">
                    {btn.nativeLabel}
                  </span>
                  <span className="text-xs sm:text-sm font-semibold text-[var(--text-muted)] block mt-0.5">
                    {LANG_SUBTITLES[btn.code]}
                  </span>
                </div>
                <span className="w-11 h-11 rounded-2xl bg-[var(--accent)] text-[var(--accent-text)] flex items-center justify-center text-lg font-extrabold shrink-0 shadow-xs">
                  →
                </span>
              </button>
            ))}
          </div>

          <div className="pt-2 border-t border-[var(--border)] flex flex-col gap-2">
            <button
              type="button"
              onClick={() => dispatch({ type: 'RUN_DEMO', language: state.language })}
              className="w-full min-h-[54px] rounded-2xl bg-[var(--civic)] hover:opacity-95 text-white px-5 py-3 text-base font-extrabold inline-flex items-center justify-center gap-2.5 shadow-sm"
            >
              <Play className="w-4 h-4 fill-current shrink-0" aria-hidden="true" />
              <span>
                {state.language === 'hi-IN'
                  ? 'डेमो चलाएं (लक्ष्मी, 62)'
                  : state.language === 'kn-IN'
                    ? 'ಡೆಮೊ ಚಲಾಯಿಸಿ (ಲಕ್ಷ್ಮಿ, 62)'
                    : 'Run demo (Lakshmi, 62)'}
              </span>
            </button>
            <p className="text-center text-xs font-semibold text-[var(--text-muted)]">
              {state.language === 'hi-IN'
                ? 'ऑफ़लाइन और माइक बंद होने पर भी काम करता है'
                : state.language === 'kn-IN'
                  ? 'ಆಫ್‌ಲೈನ್ ಮತ್ತು ಮೈಕ್ ಇಲ್ಲದಿದ್ದರೂ ಕೆಲಸ ಮಾಡುತ್ತದೆ'
                  : 'Works offline and even with microphone denied'}
            </p>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

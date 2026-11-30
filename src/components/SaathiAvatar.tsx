import { Volume2 } from 'lucide-react';
import { UI_STRINGS, t } from '../i18n/strings';
import { speakText } from '../lib/adapters/speech';
import { useAppStore } from '../state/store';

interface SaathiAvatarProps {
  message: string;
}

/**
 * Illustrated Saathi guide card with word-highlighted speech bubble
 * and animated audio wave indicator while speaking.
 */
export default function SaathiAvatar({ message }: SaathiAvatarProps) {
  const { state, dispatch } = useAppStore();
  const words = message.trim() ? message.trim().split(/\s+/) : [];
  const isSpeaking = state.orbState === 'speaking';

  function handleReplay() {
    speakText({
      text: message,
      language: state.language,
      muted: state.muted,
      voiceName: state.voiceName,
      preset: state.voicePreset,
      voicePack: state.voicePack,
      onStart: () => dispatch({ type: 'SET_ORB_STATE', orbState: 'speaking' }),
      onWordIndex: (idx) => dispatch({ type: 'SET_SPOKEN_WORD', wordIndex: idx }),
      onEnd: () => {
        dispatch({ type: 'SET_ORB_STATE', orbState: 'idle' });
        dispatch({ type: 'SET_SPOKEN_WORD', wordIndex: -1 });
      }
    });
  }

  return (
    <div className="card-elevated rounded-3xl p-4 sm:p-5 flex items-start gap-3.5 sm:gap-4 border-l-4 border-l-[var(--accent)]">
      <div className="relative shrink-0 w-14 h-14 rounded-2xl bg-[var(--accent-soft)] border border-[var(--border)] flex items-center justify-center overflow-hidden">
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

      <div className="flex-1 min-w-0 space-y-3">
        <p aria-live="polite" className="text-lg sm:text-xl font-bold leading-snug text-[var(--text)]">
          {words.map((w, i) => {
            const active = state.spokenWordIndex === i;
            return (
              <span
                key={`${i}-${w}`}
                className={
                  active
                    ? 'bg-[var(--accent-soft)] text-[var(--accent-soft-text)] rounded-md px-1 transition-colors'
                    : undefined
                }
              >
                {w}{' '}
              </span>
            );
          })}
        </p>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleReplay}
            className="inline-flex items-center gap-2 rounded-2xl bg-[var(--civic-soft)] border border-[var(--border)] hover:border-[var(--civic)] text-[var(--civic-soft-text)] px-4 py-2 font-bold text-sm sm:text-base min-h-[48px]"
          >
            <Volume2 className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>{t(UI_STRINGS.replay, state.language)}</span>
          </button>

          {isSpeaking && (
            <div className="flex items-center gap-1 h-6 px-2" aria-hidden="true">
              {[0, 1, 2, 3, 4].map((bar) => (
                <span
                  key={bar}
                  className="soundwave-bar w-1 h-4 rounded-full bg-[var(--accent)] inline-block"
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

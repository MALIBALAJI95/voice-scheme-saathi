import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import {
  ArrowLeft,
  ClipboardCheck,
  FileText,
  Info,
  MessageCircle,
  Printer,
  Settings,
  Volume2,
  VolumeX
} from 'lucide-react';
import { Suspense, lazy, useEffect, type ReactNode } from 'react';
import { UI_STRINGS, t } from '../i18n/strings';
import { stopSpeaking } from '../lib/adapters/speech';
import { useAppStore } from '../state/store';
import type { AppScreen } from '../types';

const BackgroundScene = lazy(() => import('./BackgroundScene'));

interface SaathiShellProps {
  children: ReactNode;
}

const STEP_ICONS: Array<{
  id: 'talk' | 'schemes' | 'forms' | 'take';
  matchScreens: AppScreen[];
  Icon: typeof MessageCircle;
}> = [
  { id: 'talk', matchScreens: ['talk'], Icon: MessageCircle },
  { id: 'schemes', matchScreens: ['schemes'], Icon: FileText },
  { id: 'forms', matchScreens: ['forms', 'check', 'preview'], Icon: ClipboardCheck },
  { id: 'take', matchScreens: ['take', 'applications'], Icon: Printer }
];

export default function SaathiShell({ children }: SaathiShellProps) {
  const { state, dispatch } = useAppStore();
  const activeIdx = STEP_ICONS.findIndex((step) => step.matchScreens.includes(state.screen));

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [state.screen]);

  function handleBack() {
    stopSpeaking();
    if (
      state.screen === 'about' ||
      state.screen === 'settings' ||
      state.screen === 'applications'
    ) {
      dispatch({ type: 'CLOSE_SUBSCREEN' });
      return;
    }
    const backMap: Record<AppScreen, AppScreen> = {
      welcome: 'welcome',
      talk: 'welcome',
      schemes: 'talk',
      forms: 'schemes',
      check: 'forms',
      preview: 'check',
      take: 'preview',
      applications: 'take',
      settings: 'talk',
      about: 'talk'
    };
    dispatch({ type: 'NAVIGATE', screen: backMap[state.screen] });
  }

  return (
    <MotionConfig reducedMotion="user">
      <div
        data-theme={state.theme}
        data-text-size={state.textSize}
        className="civic-canvas min-h-dvh w-full flex flex-col text-[var(--text)] relative overflow-x-hidden"
      >
        <Suspense fallback={null}>
          <BackgroundScene theme={state.theme} />
        </Suspense>

        {state.screen !== 'welcome' && (
          <header className="no-print sticky top-0 z-20 bg-[var(--surface-elevated)]/90 backdrop-blur-md border-b border-[var(--border)] px-2.5 sm:px-6 lg:px-8 py-2 sm:py-3 shadow-2xs transition-all">
            <div className="max-w-5xl mx-auto flex items-center justify-between gap-1.5 sm:gap-4 min-w-0">
              <button
                type="button"
                onClick={handleBack}
                aria-label={t(UI_STRINGS.back, state.language)}
                className="inline-flex items-center justify-center gap-1.5 rounded-2xl bg-[var(--surface)] border border-[var(--border)] hover:border-[var(--accent)] w-[48px] sm:w-auto sm:px-3.5 py-2 text-base font-bold min-h-[48px] shrink-0 shadow-2xs"
              >
                <ArrowLeft className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">{t(UI_STRINGS.back, state.language)}</span>
              </button>

              {activeIdx >= 0 && (
                <div
                  className="flex items-center shrink-0"
                  aria-label={`Step ${activeIdx + 1} of 4`}
                >
                  {STEP_ICONS.map(({ id, Icon }, idx) => {
                    const isCurrent = idx === activeIdx;
                    const isPast = activeIdx > idx;
                    return (
                      <div key={id} className="flex items-center">
                        <div
                          className={`w-[28px] h-[28px] sm:w-[38px] sm:h-[38px] rounded-full flex items-center justify-center border-2 transition-all ${
                            isCurrent
                              ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-text)] shadow-xs scale-105'
                              : isPast
                                ? 'bg-[var(--success-soft)] border-[var(--success)] text-[var(--success-text)]'
                                : 'bg-[var(--surface)] border-[var(--border)] text-[var(--text-muted)]'
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />
                        </div>
                        {idx < STEP_ICONS.length - 1 && (
                          <div
                            className={`h-[2px] w-2 sm:w-5 mx-0.5 sm:mx-1 rounded-full transition-colors ${
                              activeIdx > idx ? 'bg-[var(--success)]' : 'bg-[var(--border)]'
                            }`}
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => dispatch({ type: 'TOGGLE_MUTE' })}
                  aria-label={state.muted ? 'Unmute voice' : 'Mute voice'}
                  className={`w-[48px] h-[48px] rounded-2xl border flex items-center justify-center shrink-0 ${
                    state.muted
                      ? 'bg-[var(--surface-soft)] border-[var(--border)]'
                      : 'bg-[var(--civic-soft)] border-[var(--border)] text-[var(--civic-soft-text)]'
                  }`}
                >
                  {state.muted ? (
                    <VolumeX className="w-5 h-5" aria-hidden="true" />
                  ) : (
                    <Volume2 className="w-5 h-5" aria-hidden="true" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => dispatch({ type: 'OPEN_SUBSCREEN', screen: 'settings' })}
                  aria-label="Settings"
                  className="w-[48px] h-[48px] rounded-2xl bg-[var(--surface)] border border-[var(--border)] hover:border-[var(--accent)] flex items-center justify-center shrink-0"
                >
                  <Settings className="w-5 h-5" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={() => dispatch({ type: 'OPEN_SUBSCREEN', screen: 'about' })}
                  aria-label={t(UI_STRINGS.about, state.language)}
                  className="w-[48px] h-[48px] rounded-2xl bg-[var(--surface)] border border-[var(--border)] hover:border-[var(--accent)] flex items-center justify-center shrink-0"
                >
                  <Info className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </header>
        )}

        <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-7 flex flex-col relative z-10">
          <AnimatePresence mode="wait">
            <motion.div
              key={state.screen}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="flex-1 flex flex-col"
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </MotionConfig>
  );
}

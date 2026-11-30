import { motion } from 'framer-motion';
import {
  FileEdit,
  Flame,
  GraduationCap,
  HeartHandshake,
  HeartPulse,
  Sprout,
  Utensils,
  Volume2
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { UI_STRINGS, t } from '../i18n/strings';
import { speakText } from '../lib/adapters/speech';
import { evaluateSchemes } from '../lib/rules';
import { useAppStore } from '../state/store';
import type { Scheme } from '../types';
import SaathiAvatar from './SaathiAvatar';

const STATE_BADGES: Array<{ code: string; label: string; value?: string }> = [
  { code: 'ALL', label: 'All / Central', value: undefined },
  { code: 'KA', label: 'KA · Karnataka', value: 'Karnataka' },
  { code: 'MH', label: 'MH · Maharashtra', value: 'Maharashtra' },
  { code: 'TN', label: 'TN · Tamil Nadu', value: 'Tamil Nadu' },
  { code: 'MP', label: 'MP · Madhya Pradesh', value: 'Madhya Pradesh' }
];

const SCHEME_ICONS: Record<Scheme['benefit_type'], typeof Sprout> = {
  pension: HeartHandshake,
  farmer_income: Sprout,
  food: Utensils,
  scholarship: GraduationCap,
  health: HeartPulse,
  lpg_energy: Flame
};

export default function SchemesScreen() {
  const { state, dispatch } = useAppStore();
  const evaluation = evaluateSchemes(state.profile, state.language);
  const [displayTotal, setDisplayTotal] = useState(evaluation.confirmedAnnualCashInr);

  useEffect(() => {
    const target = evaluation.confirmedAnnualCashInr;
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced || target <= 0) {
      setDisplayTotal(target);
      return;
    }

    let rafId = 0;
    const start = performance.now();
    const duration = 600;
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      setDisplayTotal(Math.round(target * progress));
      if (progress < 1) rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [evaluation.confirmedAnnualCashInr]);

  const confirmedText =
    evaluation.confirmedMatches.length > 0
      ? state.language === 'hi-IN'
        ? `आप ${evaluation.confirmedMatches.length} पक्की योजनाओं के लिए पात्र हैं, जिनसे लगभग ₹${evaluation.confirmedAnnualCashInr.toLocaleString('en-IN')} सालाना मदद मिल सकती है।`
        : state.language === 'kn-IN'
          ? `ನೀವು ${evaluation.confirmedMatches.length} ಖಚಿತ ಯೋಜನೆಗಳಿಗೆ ಅರ್ಹರಿದ್ದೀರಿ, ವರ್ಷಕ್ಕೆ ಸುಮಾರು ₹${evaluation.confirmedAnnualCashInr.toLocaleString('en-IN')} ನೆರವು ಸಿಗಬಹುದು.`
          : `You qualify for ${evaluation.confirmedMatches.length} confirmed schemes with about ₹${evaluation.confirmedAnnualCashInr.toLocaleString('en-IN')} per year.`
      : state.language === 'hi-IN'
        ? 'नीचे कुछ संभावित योजनाएं हैं। सही फ़ॉर्म भरने के लिए किसी एक को चुनें।'
        : state.language === 'kn-IN'
          ? 'ಕೆಳಗೆ ಸಂಭಾವ್ಯ ಯೋಜನೆಗಳಿವೆ. ಅರ್ಜಿ ತುಂಬಲು ಒಂದನ್ನು ಆಯ್ಕೆಮಾಡಿ.'
          : 'Here are schemes to check. Tap Fill my form on any card to continue.';

  useEffect(() => {
    speakText({
      text: confirmedText,
      language: state.language,
      muted: state.muted,
      voiceName: state.voiceName,
      preset: state.voicePreset,
      onStart: () => dispatch({ type: 'SET_ORB_STATE', orbState: 'speaking' }),
      onWordIndex: (idx) => dispatch({ type: 'SET_SPOKEN_WORD', wordIndex: idx }),
      onEnd: () => {
        dispatch({ type: 'SET_ORB_STATE', orbState: 'idle' });
        dispatch({ type: 'SET_SPOKEN_WORD', wordIndex: -1 });
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function openFormForScheme(schemeId: string) {
    dispatch({ type: 'SET_ACTIVE_FORM_SCHEME', schemeId });
    dispatch({ type: 'NAVIGATE', screen: 'forms' });
  }

  return (
    <section aria-label="My schemes" className="flex-1 flex flex-col gap-4 pb-6">
      <SaathiAvatar message={confirmedText} />

      {/* Interactive State Switcher to view KA, MH, TN, MP + Central Schemes */}
      <div className="card-elevated rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-extrabold uppercase tracking-wider text-[var(--civic)]">
          {state.language === 'hi-IN'
            ? 'राज्य योजनाएं:'
            : state.language === 'kn-IN'
              ? 'ರಾಜ್ಯ ಯೋಜನೆಗಳು:'
              : 'State Schemes Filter:'}
        </span>
        <div className="flex flex-wrap gap-1.5">
          {STATE_BADGES.map((st) => {
            const active = (state.profile.state || undefined) === st.value;
            return (
              <button
                key={st.code}
                type="button"
                onClick={() =>
                  dispatch({
                    type: 'MERGE_PROFILE',
                    patch: { state: st.value },
                    requireConfirmKeys: []
                  })
                }
                className={`min-h-[40px] rounded-full px-3.5 py-1 text-xs sm:text-sm font-extrabold border transition ${
                  active
                    ? 'bg-[var(--civic)] border-[var(--civic)] text-white'
                    : 'bg-[var(--surface-soft)] border-[var(--border)] text-[var(--text)] hover:border-[var(--accent)]'
                }`}
              >
                {st.label}
              </button>
            );
          })}
        </div>
      </div>

      {evaluation.confirmedAnnualCashInr > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22 }}
          className="rounded-3xl bg-gradient-to-br from-[var(--civic)] to-[var(--civic-indigo)] text-white p-6 shadow-md border border-white/15 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
        >
          <div className="space-y-1">
            <p className="text-sm sm:text-base font-bold uppercase tracking-wider text-white/85">
              {t(UI_STRINGS.confirmedTotalTitle, state.language)}
            </p>
            <p className="text-3xl sm:text-4xl font-extrabold tracking-tight tabular-nums">
              {t(UI_STRINGS.aboutPerYearPrefix, state.language)} ₹
              {displayTotal.toLocaleString('en-IN')}{' '}
              <span className="text-lg sm:text-xl font-bold text-white/85">
                {t(UI_STRINGS.perYear, state.language)}
              </span>
            </p>
          </div>
          <span className="self-start sm:self-center rounded-full bg-white/15 border border-white/25 px-4 py-1.5 text-sm font-extrabold tabular-nums">
            {evaluation.confirmedMatches.length}{' '}
            {state.language === 'hi-IN'
              ? 'पक्की योजनाएं'
              : state.language === 'kn-IN'
                ? 'ಖಚಿತ ಯೋಜನೆಗಳು'
                : 'confirmed'}
          </span>
        </motion.div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {evaluation.confirmedMatches.map((item, idx) => {
          const { scheme } = item;
          const Icon = SCHEME_ICONS[scheme.benefit_type];
          const amountLabel = scheme.annual_value_inr
            ? `${item.isUpToAmount ? t(UI_STRINGS.upTo, state.language) : t(UI_STRINGS.aboutPerYearPrefix, state.language)} ₹${item.annualValueInr.toLocaleString('en-IN')} ${t(UI_STRINGS.perYear, state.language)}`
            : scheme.coverage_note?.[state.language] || '';
          const reasonLine = item.reasons[0]?.[state.language] || '';

          return (
            <motion.article
              key={scheme.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.18, delay: Math.min(idx * 0.04, 0.24) }}
              className="interactive-card card-elevated rounded-3xl border-2 border-[var(--success)]/70 p-5 space-y-3 flex flex-col justify-between"
            >
              <div className="space-y-3">
              <div className="flex items-start gap-3">
                <div className="w-12 h-12 rounded-2xl bg-[var(--success-soft)] text-[var(--success-text)] flex items-center justify-center shrink-0">
                  <Icon className="w-7 h-7" aria-hidden="true" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-xl font-extrabold leading-snug text-[var(--text)]">
                      {scheme.name[state.language]}
                    </h2>
                    {scheme.stateCode && scheme.stateCode !== 'ALL' && (
                      <span className="rounded-full bg-[var(--civic-soft)] text-[var(--civic-soft-text)] px-2.5 py-0.5 text-xs font-extrabold">
                        {scheme.stateCode}
                      </span>
                    )}
                  </div>
                  {amountLabel && (
                    <p className="text-lg font-extrabold text-[var(--success-text)] mt-0.5 tabular-nums">
                      {amountLabel}
                    </p>
                  )}
                </div>
              </div>

              <p className="text-base sm:text-lg font-medium text-[var(--text-muted)]">{reasonLine}</p>
              </div>

              <div className="flex flex-wrap gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() =>
                    speakText({
                      text: `${scheme.name[state.language]}. ${amountLabel}. ${reasonLine}`,
                      language: state.language,
                      muted: state.muted,
                      voiceName: state.voiceName,
                      preset: state.voicePreset
                    })
                  }
                  className="min-h-[56px] rounded-2xl bg-[var(--surface-soft)] border border-[var(--border)] px-4 py-3 font-bold text-base inline-flex items-center gap-2"
                >
                  <Volume2 className="w-5 h-5 text-[var(--accent)]" aria-hidden="true" />
                  <span>{t(UI_STRINGS.listen, state.language)}</span>
                </button>

                <button
                  type="button"
                  onClick={() => openFormForScheme(scheme.id)}
                  className="flex-1 min-w-[180px] min-h-[60px] rounded-2xl bg-[var(--success)] text-white px-4 py-3 font-extrabold text-base sm:text-lg inline-flex items-center justify-center gap-2 whitespace-nowrap shadow-xs"
                >
                  <FileEdit className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>{t(UI_STRINGS.fillMyForm, state.language)}</span>
                </button>
              </div>
            </motion.article>
          );
        })}
      </div>

      {evaluation.likelyMatches.length > 0 && (
        <div className="space-y-3.5 pt-2">
          <h2 className="text-xl font-extrabold px-1">
            {t(UI_STRINGS.maybeCheckThese, state.language)}
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {evaluation.likelyMatches.map((item) => {
            const { scheme } = item;
            const Icon = SCHEME_ICONS[scheme.benefit_type];
            const plainReason =
              item.uncertain[0]?.[state.language] || item.reasons[0]?.[state.language] || '';

            return (
              <article
                key={scheme.id}
                className="interactive-card rounded-3xl bg-[var(--warn-soft)] border border-amber-500 p-5 space-y-3"
              >
                <div className="flex items-start gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-[var(--surface)] text-[var(--warn-text)] flex items-center justify-center shrink-0">
                    <Icon className="w-7 h-7" aria-hidden="true" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-xl font-extrabold leading-snug text-[var(--warn-text)]">
                      {scheme.name[state.language]}
                    </h3>
                    <p className="text-base font-semibold text-[var(--warn-text)] mt-1">
                      {plainReason}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={() =>
                      speakText({
                        text: `${scheme.name[state.language]}. ${plainReason}`,
                        language: state.language,
                        muted: state.muted,
                        voiceName: state.voiceName,
                        preset: state.voicePreset
                      })
                    }
                    className="min-h-[56px] rounded-2xl bg-[var(--surface)] border border-amber-400 px-4 py-3 font-bold text-base inline-flex items-center gap-2"
                  >
                    <Volume2 className="w-5 h-5 text-[var(--accent)]" aria-hidden="true" />
                    <span>{t(UI_STRINGS.listen, state.language)}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => openFormForScheme(scheme.id)}
                    className="flex-1 min-w-[180px] min-h-[60px] rounded-2xl bg-[var(--accent)] text-[var(--accent-text)] px-4 py-3 font-extrabold text-base sm:text-lg inline-flex items-center justify-center gap-2 whitespace-nowrap shadow-xs"
                  >
                    <FileEdit className="w-5 h-5 shrink-0" aria-hidden="true" />
                    <span>{t(UI_STRINGS.fillMyForm, state.language)}</span>
                  </button>
                </div>
              </article>
            );
          })}
          </div>
        </div>
      )}
    </section>
  );
}

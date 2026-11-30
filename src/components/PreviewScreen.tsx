import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Volume2
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { DOC_TYPE_LABELS } from '../i18n/strings';
import { speakText } from '../lib/adapters/speech';
import { formatFieldDisplayValue, getFormSchemaForScheme } from '../lib/formParsers';
import { checkDocumentsAgainstSchemes } from '../lib/matching';
import {
  buildFieldReadAloudText,
  computeVerifyCounts,
  detectOCRFieldConflicts
} from '../lib/previewVerify';
import { evaluateSchemes } from '../lib/rules';
import { playSoftCue, triggerHaptic } from '../lib/soundCues';
import { useAppStore } from '../state/store';
import type { CommonProfile } from '../types';
import SaathiAvatar from './SaathiAvatar';

/**
 * Feature 1: Preview & Verify screen.
 * Swipeable filled Saathi Application Sheet where user confirms Right/Wrong per field
 * and resolves any OCR vs spoken conflicts before unlocking Take-with-me.
 */
export default function PreviewScreen() {
  const { state, dispatch } = useAppStore();
  const evaluation = evaluateSchemes(state.profile, state.language);
  const matchedIds = evaluation.matches.map((m) => m.scheme.id);
  const [sheetIdx, setSheetIdx] = useState(0);
  const [sectionIdx, setSectionIdx] = useState(0);
  const touchStartX = useRef<number | null>(null);

  const safeIdx = Math.min(sheetIdx, Math.max(0, matchedIds.length - 1));
  const currentSchemeId = matchedIds[safeIdx] || 'ignwps';
  const currentForm = getFormSchemaForScheme(currentSchemeId);

  useEffect(() => {
    setSectionIdx(0);
  }, [currentSchemeId]);

  const docSummary = checkDocumentsAgainstSchemes(
    state.documents,
    evaluation.matches,
    state.language
  );
  const hasRedDocIssue = docSummary.issues.some((i) => i.severity === 'error');

  if (!currentForm) {
    return (
      <div className="rounded-3xl bg-[var(--surface)] border border-[var(--border)] p-6 text-center">
        <p className="font-bold">No forms to preview yet.</p>
      </div>
    );
  }

  const verifyCounts = computeVerifyCounts(
    currentForm,
    state.verifiedFields,
    hasRedDocIssue,
    state.profile
  );
  const ocrConflicts = detectOCRFieldConflicts(currentForm, state.profile, state.documents);

  const allWrongCount = evaluation.matches.reduce((sum, m) => {
    const f = getFormSchemaForScheme(m.scheme.id);
    if (!f) return sum;
    return (
      sum +
      computeVerifyCounts(f, state.verifiedFields, hasRedDocIssue, state.profile).wrongCount
    );
  }, 0);

  const canContinue = allWrongCount === 0;

  function requestFixField(fieldId: string, fieldLabel: string) {
    triggerHaptic('error', state.hapticsEnabled);
    playSoftCue('error', state.soundCues);
    dispatch({ type: 'SET_FIELD_VERIFY', fieldId, status: 'wrong' });
    dispatch({ type: 'SET_ACTIVE_FORM_SCHEME', schemeId: currentSchemeId });
    dispatch({ type: 'SET_PREVIEW_RETURN', fieldId });
    dispatch({
      type: 'SET_SAATHI_MESSAGE',
      message:
        state.language === 'hi-IN'
          ? `कृपया यह जानकारी सुधारें: ${fieldLabel}`
          : state.language === 'kn-IN'
            ? `ದಯವಿಟ್ಟು ಇದನ್ನು ಸರಿಪಡಿಸಿ: ${fieldLabel}`
            : `Please fix this detail: ${fieldLabel}`
    });
    dispatch({ type: 'NAVIGATE', screen: 'forms' });
  }

  function resolveConflict(sharedKey: keyof CommonProfile, chosenValue: string) {
    triggerHaptic('confirm', state.hapticsEnabled);
    dispatch({
      type: 'SET_FORM_FIELD',
      key: sharedKey,
      value: chosenValue as CommonProfile[keyof CommonProfile],
      affectedSchemes: matchedIds
    });
  }

  const sections = currentForm.sections;
  const safeSectionIdx = Math.min(sectionIdx, Math.max(0, sections.length - 1));
  const activeSection = sections[safeSectionIdx];

  const prevLabel =
    state.language === 'hi-IN'
      ? 'पिछला भाग'
      : state.language === 'kn-IN'
        ? 'ಹಿಂದಿನ ಭಾಗ'
        : 'Previous section';
  const nextLabel =
    state.language === 'hi-IN'
      ? 'अगला भाग'
      : state.language === 'kn-IN'
        ? 'ಮುಂದಿನ ಭಾಗ'
        : 'Next section';
  const fixThisLabel =
    state.language === 'hi-IN'
      ? 'सुधारें'
      : state.language === 'kn-IN'
        ? 'ಸರಿಪಡಿಸಿ'
        : 'Fix this';

  const headerMsg = canContinue
    ? state.language === 'hi-IN'
      ? 'अपनी जानकारी देख लें — कुछ गलत लगे तभी "सुधारें" दबाएं।'
      : state.language === 'kn-IN'
        ? 'ನಿಮ್ಮ ವಿವರಗಳನ್ನು ನೋಡಿ — ತಪ್ಪಿದ್ದರೆ ಮಾತ್ರ "ಸರಿಪಡಿಸಿ" ಒತ್ತಿರಿ.'
        : 'Look over your details — tap "Fix this" only if something needs changing.'
    : state.language === 'hi-IN'
      ? 'आगे बढ़ने से पहले लाल निशान वाली जानकारी या कागज़ सुधारें।'
      : state.language === 'kn-IN'
        ? 'ಮುಂದುವರಿಯುವ ಮೊದಲು ಕೆಂಪು ಗುರುತಿನ ವಿವರ ಅಥವಾ ದಾಖಲೆ ಸರಿಪಡಿಸಿ.'
        : 'Fix the flagged detail or document issue before continuing.';

  return (
    <section
      aria-label="Preview and verify"
      className="flex-1 flex flex-col gap-5 pb-8"
      onTouchStart={(e) => {
        touchStartX.current = e.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(e) => {
        if (touchStartX.current === null) return;
        const dx = (e.changedTouches[0]?.clientX ?? 0) - touchStartX.current;
        touchStartX.current = null;
        if (dx < -60 && safeIdx < matchedIds.length - 1) setSheetIdx((i) => i + 1);
        if (dx > 60 && safeIdx > 0) setSheetIdx((i) => i - 1);
      }}
    >
      <SaathiAvatar message={headerMsg} />

      {/* Top Portal Controls: Sheet Switcher + Compact Summary Badges */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 rounded-3xl bg-[var(--surface)] border border-[var(--border)] p-3.5 sm:p-4">
        {matchedIds.length > 1 ? (
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              disabled={safeIdx === 0}
              onClick={() => setSheetIdx((i) => Math.max(0, i - 1))}
              aria-label="Previous sheet"
              className="w-11 h-11 rounded-xl bg-[var(--surface-soft)] disabled:opacity-35 flex items-center justify-center shrink-0"
            >
              <ChevronLeft className="w-5 h-5" aria-hidden="true" />
            </button>
            <span className="text-base font-extrabold text-center px-2">
              {safeIdx + 1} / {matchedIds.length} · {currentForm.sheet_title[state.language]}
            </span>
            <button
              type="button"
              disabled={safeIdx === matchedIds.length - 1}
              onClick={() => setSheetIdx((i) => Math.min(matchedIds.length - 1, i + 1))}
              aria-label="Next sheet"
              className="w-11 h-11 rounded-xl bg-[var(--surface-soft)] disabled:opacity-35 flex items-center justify-center shrink-0"
            >
              <ChevronRight className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        ) : (
          <p className="text-base font-extrabold px-1">{currentForm.sheet_title[state.language]}</p>
        )}

        <div className="flex flex-wrap items-center gap-2 text-sm font-extrabold tabular-nums">
          <span className="rounded-full bg-[var(--success-soft)] text-[var(--success-text)] px-3 py-1">
            ✓ {verifyCounts.rightCount} / {verifyCounts.total}
          </span>
          {verifyCounts.wrongCount > 0 && (
            <span className="rounded-full bg-[var(--danger-soft)] text-[var(--danger-text)] px-3 py-1">
              ! {verifyCounts.wrongCount}{' '}
              {state.language === 'hi-IN'
                ? 'सुधार बाकी'
                : state.language === 'kn-IN'
                  ? 'ಸರಿಪಡಿಸಬೇಕು'
                  : 'to fix'}
            </span>
          )}
          {verifyCounts.uncheckedCount > 0 && (
            <span className="rounded-full bg-[var(--warn-soft)] text-[var(--warn-text)] px-3 py-1">
              {verifyCounts.uncheckedCount}{' '}
              {state.language === 'hi-IN'
                ? 'खाली'
                : state.language === 'kn-IN'
                  ? 'ಖಾಲಿ'
                  : 'empty'}
            </span>
          )}
        </div>
      </div>

      {/* OCR vs Spoken Conflict Warnings */}
      {ocrConflicts.map((c) => (
        <div
          key={c.fieldId}
          role="alert"
          className="rounded-3xl bg-[var(--warn-soft)] border-2 border-amber-500 p-4 sm:p-5 space-y-2.5 text-[var(--warn-text)]"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-6 h-6 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="font-extrabold text-lg">
                {state.language === 'hi-IN'
                  ? 'बोलने और कागज़ में अंतर है — कौन सा सही है?'
                  : state.language === 'kn-IN'
                    ? 'ಹೇಳಿದ್ದು ಮತ್ತು ಕಾಗದದಲ್ಲಿ ವ್ಯತ್ಯಾಸವಿದೆ — ಯಾವುದು ಸರಿ?'
                    : 'Spoken answer and scanned paper disagree — which is right?'}
              </p>
              <p className="text-sm font-semibold">
                {DOC_TYPE_LABELS[c.docType][state.language]}
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => resolveConflict(c.sharedKey, c.spokenValue)}
              className="min-h-[52px] rounded-2xl bg-[var(--surface)] border border-amber-500 px-3.5 py-2 text-left font-bold text-base text-[var(--text)]"
            >
              <span className="text-xs block opacity-75">You said:</span>
              {c.spokenValue}
            </button>
            <button
              type="button"
              onClick={() => resolveConflict(c.sharedKey, c.ocrValue)}
              className="min-h-[52px] rounded-2xl bg-[var(--surface)] border border-amber-500 px-3.5 py-2 text-left font-bold text-base text-[var(--text)]"
            >
              <span className="text-xs block opacity-75">Paper says:</span>
              {c.ocrValue}
            </button>
          </div>
        </div>
      ))}

      {/* Online-Exam Section Review Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-5 items-start">
        <aside
          aria-label="Preview sections"
          className="card-elevated min-w-0 w-full lg:sticky lg:top-24 rounded-3xl p-3 sm:p-4"
        >
          <p className="hidden lg:block text-xs font-extrabold uppercase tracking-wider text-[var(--text-muted)] px-1 pb-2.5">
            {currentForm.sheet_title[state.language]}
          </p>
          <div className="flex lg:flex-col gap-2 overflow-x-auto lg:overflow-visible pb-1 lg:pb-0">
            {sections.map((section, idx) => {
              const isCurrent = idx === safeSectionIdx;
              const hasWrong = section.fields.some(
                (f) => state.verifiedFields[f.id] === 'wrong'
              );
              const filledCount = section.fields.filter((f) =>
                Boolean(formatFieldDisplayValue(f, state.profile))
              ).length;

              return (
                <button
                  key={section.id}
                  type="button"
                  onClick={() => setSectionIdx(idx)}
                  aria-current={isCurrent ? 'step' : undefined}
                  className={`shrink-0 lg:w-full min-h-[52px] rounded-2xl border-2 px-3.5 py-2.5 flex items-center justify-between gap-2.5 text-left transition ${
                    isCurrent
                      ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-text)] shadow-xs'
                      : hasWrong
                        ? 'bg-[var(--danger-soft)] border-red-400 text-[var(--danger-text)]'
                        : 'bg-[var(--surface-soft)] border-[var(--border)] hover:border-[var(--accent)]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-7 h-7 rounded-full text-xs font-extrabold flex items-center justify-center shrink-0 ${
                        isCurrent
                          ? 'bg-white/20 text-white'
                          : 'bg-[var(--surface)] text-[var(--text)] border border-[var(--border)]'
                      }`}
                    >
                      {idx + 1}
                    </span>
                    <span className="text-sm sm:text-base font-extrabold truncate">
                      {section.title[state.language]}
                    </span>
                  </div>
                  <span
                    className={`text-xs font-extrabold px-2 py-0.5 rounded-full shrink-0 tabular-nums ${
                      isCurrent
                        ? 'bg-white/20 text-white'
                        : 'bg-[var(--surface)] text-[var(--text-muted)]'
                    }`}
                  >
                    {filledCount}/{section.fields.length}
                  </span>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Active Section Paper Preview */}
        {activeSection && (
          <article className="card-elevated min-w-0 w-full rounded-3xl p-4 sm:p-6 lg:p-7 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[var(--border)] pb-3.5">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-[var(--accent)] tabular-nums">
                  {safeSectionIdx + 1} / {sections.length} ·{' '}
                  {currentForm.sheet_title[state.language]}
                </p>
                <h2 className="text-xl sm:text-2xl font-extrabold mt-0.5">
                  {activeSection.title[state.language]}
                </h2>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--success-soft)] text-[var(--success-text)] px-3.5 py-1.5 text-xs sm:text-sm font-extrabold">
                <Check className="w-4 h-4" aria-hidden="true" />
                <span>
                  {state.language === 'hi-IN'
                    ? 'भरी जानकारी मान्य है'
                    : state.language === 'kn-IN'
                      ? 'ತುಂಬಿದ ವಿವರ ಸಿದ್ಧವಾಗಿದೆ'
                      : 'Accepted unless flagged'}
                </span>
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {activeSection.fields.map((field) => {
                const displayVal = formatFieldDisplayValue(field, state.profile);
                const isWrong = state.verifiedFields[field.id] === 'wrong';
                const isFilled = Boolean(displayVal);

                return (
                  <div
                    key={field.id}
                    className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 ${
                      isWrong
                        ? 'bg-[var(--danger-soft)] border-red-500'
                        : isFilled
                          ? 'bg-[var(--surface-soft)] border-[var(--border)]'
                          : 'bg-[var(--warn-soft)] border-amber-400'
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-bold text-[var(--text-muted)]">
                          {field.label[state.language]}
                        </p>
                        {isWrong ? (
                          <span className="shrink-0 rounded-full bg-red-600 text-white px-2.5 py-0.5 text-xs font-extrabold">
                            !
                          </span>
                        ) : isFilled ? (
                          <span className="shrink-0 rounded-full bg-[var(--success-soft)] text-[var(--success-text)] px-2.5 py-0.5 text-xs font-extrabold inline-flex items-center gap-1">
                            <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          </span>
                        ) : null}
                      </div>
                      <p
                        className={`text-xl font-extrabold break-words ${
                          isFilled ? 'text-[var(--text)]' : 'text-[var(--text-muted)]'
                        }`}
                      >
                        {displayVal || '—'}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() =>
                          speakText({
                            text: buildFieldReadAloudText(
                              field.label[state.language],
                              state.profile,
                              field,
                              state.language
                            ),
                            language: state.language,
                            muted: state.muted,
                            voiceName: state.voiceName,
                            preset: state.voicePreset
                          })
                        }
                        aria-label={`Read ${field.label[state.language]}`}
                        className="min-h-[46px] rounded-xl bg-[var(--surface)] border border-[var(--border)] px-3.5 py-2 text-sm font-bold inline-flex items-center gap-1.5"
                      >
                        <Volume2 className="w-4 h-4 text-[var(--accent)]" aria-hidden="true" />
                        <span>
                          {state.language === 'hi-IN'
                            ? 'सुनें'
                            : state.language === 'kn-IN'
                              ? 'ಕೇಳಿ'
                              : 'Read'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => requestFixField(field.id, field.label[state.language])}
                        className="flex-1 min-h-[46px] rounded-xl bg-[var(--surface)] border border-[var(--border)] hover:border-[var(--accent)] px-3.5 py-2 text-sm font-extrabold inline-flex items-center justify-center gap-1.5"
                      >
                        <Pencil className="w-4 h-4 text-[var(--accent)]" aria-hidden="true" />
                        <span>{fixThisLabel}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Online-Exam Section Prev / Next Bar */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-4 border-t-2 border-[var(--border)]">
              <button
                type="button"
                disabled={safeSectionIdx === 0}
                onClick={() => setSectionIdx((i) => Math.max(0, i - 1))}
                className="min-h-[52px] rounded-2xl bg-[var(--surface-soft)] border border-[var(--border)] px-5 py-3 font-bold text-base inline-flex items-center justify-center gap-2 disabled:opacity-40"
              >
                <ArrowLeft className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>{prevLabel}</span>
              </button>
              <button
                type="button"
                disabled={safeSectionIdx >= sections.length - 1}
                onClick={() => setSectionIdx((i) => Math.min(sections.length - 1, i + 1))}
                className="min-h-[52px] rounded-2xl bg-[var(--accent)] text-[var(--accent-text)] px-6 py-3 font-extrabold text-base inline-flex items-center justify-center gap-2 shadow-sm disabled:opacity-40"
              >
                <span>{nextLabel}</span>
                <ArrowRight className="w-5 h-5 shrink-0" aria-hidden="true" />
              </button>
            </div>
          </article>
        )}
      </div>

      {hasRedDocIssue && (
        <div
          role="note"
          className="rounded-2xl bg-[var(--warn-soft)] border border-amber-500 p-4 text-[var(--warn-text)] font-bold text-base"
        >
          {state.language === 'hi-IN'
            ? 'कागज़ में नाम/विवरण सुधारने की सलाह आपके अंतिम चेकलिस्ट में शामिल कर दी गई है।'
            : state.language === 'kn-IN'
              ? 'ದಾಖಲೆ ಹೆಸರು/ವಿವರ ಸರಿಪಡಿಸುವ ಸಲಹೆಯನ್ನು ನಿಮ್ಮ ಅಂತಿಮ ಪಟ್ಟಿಯಲ್ಲಿ ಸೇರಿಸಲಾಗಿದೆ.'
              : 'Reminder: Document mismatch fixes from the Check screen are included on your final Take-with-me checklist.'}
        </div>
      )}

      {/* Calm Final Step CTA */}
      <button
        type="button"
        disabled={!canContinue}
        onClick={() => dispatch({ type: 'NAVIGATE', screen: 'take' })}
        className="w-full min-h-[64px] rounded-3xl bg-[var(--success)] disabled:opacity-45 text-white px-6 py-4 font-extrabold text-xl flex items-center justify-center gap-3 shadow-md"
      >
        <span>
          {canContinue
            ? state.language === 'hi-IN'
              ? 'सब ठीक है — साथ ले जाएं'
              : state.language === 'kn-IN'
                ? 'ಎಲ್ಲಾ ಸರಿ — ಜೊತೆಗೆ ತೆಗೆದುಕೊಳ್ಳಿ'
                : 'Looks good — Take with me'
            : state.language === 'hi-IN'
              ? 'आगे बढ़ने से पहले लाल निशान सुधारें'
              : state.language === 'kn-IN'
                ? 'ಮುಂದುವರಿಯುವ ಮೊದಲು ಕೆಂಪು ಗುರುತು ಸರಿಪಡಿಸಿ'
                : 'Fix flagged issues above to continue'}
        </span>
        <ArrowRight className="w-6 h-6 shrink-0" aria-hidden="true" />
      </button>
    </section>
  );
}

import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  CheckCircle2,
  Circle,
  Keyboard,
  Mic,
  ShieldAlert,
  Sparkles,
  UserCog,
  X
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { UI_STRINGS, t } from '../i18n/strings';
import {
  hasSpeechRecognitionSupport,
  speakText,
  startTapRecognition,
  stopSpeaking
} from '../lib/adapters/speech';
import {
  formatFieldDisplayValue,
  getFormSchemaForScheme,
  getSchemesSharingKey,
  parseFormFieldValue,
  parseSpelledLetters
} from '../lib/formParsers';
import { evaluateSchemes } from '../lib/rules';
import { playSoftCue, triggerHaptic } from '../lib/soundCues';
import { useAppStore } from '../state/store';
import type { CommonProfile, DocumentType, FormFieldDef } from '../types';
import SaathiAvatar from './SaathiAvatar';

export default function FormsScreen() {
  const { state, dispatch } = useAppStore();
  const evaluation = evaluateSchemes(state.profile, state.language);
  const matchedIds = evaluation.matches.map((m) => m.scheme.id);

  const activeSchemeId = matchedIds.includes(state.activeFormSchemeId)
    ? state.activeFormSchemeId
    : matchedIds[0] || 'ignwps';
  const activeForm = getFormSchemaForScheme(activeSchemeId);

  const [activeFieldId, setActiveFieldId] = useState<string | null>(
    state.previewFieldReturnTo || null
  );
  const [listeningFieldId, setListeningFieldId] = useState<string | null>(null);
  const [spellModeFieldId, setSpellModeFieldId] = useState<string | null>(null);
  const [confirmingFieldId, setConfirmingFieldId] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<string>('');
  const [typingFieldId, setTypingFieldId] = useState<string | null>(
    state.previewFieldReturnTo || null
  );
  const [draftVal, setDraftVal] = useState('');
  const [ocrProgress, setOcrProgress] = useState<number | null>(null);
  const [ocrTargetField, setOcrTargetField] = useState<FormFieldDef | null>(null);
  const [activeSectionIdx, setActiveSectionIdx] = useState<number>(() => {
    if (!activeForm || !state.previewFieldReturnTo) return 0;
    const found = activeForm.sections.findIndex((s) =>
      s.fields.some((f) => f.id === state.previewFieldReturnTo)
    );
    return found >= 0 ? found : 0;
  });

  useEffect(() => {
    if (!activeForm) return;
    if (state.previewFieldReturnTo) {
      const found = activeForm.sections.findIndex((s) =>
        s.fields.some((f) => f.id === state.previewFieldReturnTo)
      );
      if (found >= 0) {
        setActiveSectionIdx(found);
        return;
      }
    }
    setActiveSectionIdx(0);
  }, [activeSchemeId, state.previewFieldReturnTo, activeForm]);

  const stopRecRef = useRef<(() => void) | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const speechSupported = hasSpeechRecognitionSupport();

  useEffect(() => {
    if (!state.justFilledNotice) return;
    const timer = setTimeout(() => dispatch({ type: 'CLEAR_JUST_FILLED' }), 3200);
    return () => clearTimeout(timer);
  }, [state.justFilledNotice, dispatch]);

  function commitFieldValue(field: FormFieldDef, value: string | number) {
    const affected = getSchemesSharingKey(field.shared_key, matchedIds);
    triggerHaptic('confirm', state.hapticsEnabled);
    playSoftCue('confirm', state.soundCues);
    dispatch({
      type: 'SET_FORM_FIELD',
      key: field.shared_key,
      value: value as CommonProfile[keyof CommonProfile],
      affectedSchemes: affected
    });
    dispatch({ type: 'SET_FIELD_VERIFY', fieldId: field.id, status: 'right' });
    setFieldError('');
    setConfirmingFieldId(field.id);

    const display = field.sensitive
      ? formatFieldDisplayValue(field, { ...state.profile, [field.shared_key]: value })
      : String(value);
    const readback =
      state.language === 'hi-IN'
        ? `${field.label['hi-IN']}: ${display}। क्या यह सही है?`
        : state.language === 'kn-IN'
          ? `${field.label['kn-IN']}: ${display}. ಇದು ಸರಿಯಾಗಿದೆಯೇ?`
          : `${field.label['en-IN']}: ${display}. Is this right?`;
    dispatch({ type: 'SET_SAATHI_MESSAGE', message: readback });
    if (!field.sensitive) {
      speakText({
        text: readback,
        language: state.language,
        muted: state.muted,
        voiceName: state.voiceName,
        preset: state.voicePreset,
        voicePack: state.voicePack
      });
    }
  }

  function handleVoiceFillField(field: FormFieldDef, isSpelling = false) {
    setFieldError('');
    setActiveFieldId(field.id);
    setSpellModeFieldId(isSpelling ? field.id : null);

    if (listeningFieldId === field.id) {
      stopRecRef.current?.();
      return;
    }

    stopRecRef.current?.();
    stopSpeaking();

    const question = isSpelling
      ? state.language === 'hi-IN'
        ? `${field.label['hi-IN']} के अक्षर एक-एक करके बोलें`
        : state.language === 'kn-IN'
          ? `${field.label['kn-IN']} ಅಕ್ಷರಗಳನ್ನು ಒಂದೊಂದಾಗಿ ಹೇಳಿ`
          : `Say the letters of ${field.label['en-IN']} one by one`
      : field.voice_question[state.language];

    dispatch({ type: 'SET_SAATHI_MESSAGE', message: question });

    if (!speechSupported || state.micUnavailable) {
      speakText({
        text: question,
        language: state.language,
        muted: state.muted,
        voiceName: state.voiceName,
        preset: state.voicePreset,
        voicePack: state.voicePack
      });
      setTypingFieldId(field.id);
      setDraftVal(String(state.profile[field.shared_key] || ''));
      return;
    }

    // Start microphone recognition only AFTER Saathi finishes speaking the question
    // so the mic never records Saathi's own prompt ("full name one by one...").
    let recognitionStarted = false;
    let fallbackTimer: ReturnType<typeof setTimeout> | null = null;
    const beginListening = () => {
      if (recognitionStarted) return;
      recognitionStarted = true;
      if (fallbackTimer) {
        clearTimeout(fallbackTimer);
        fallbackTimer = null;
      }
      setListeningFieldId(field.id);
      let captured = '';

      stopRecRef.current = startTapRecognition({
        language: state.language,
        onStateChange: (orbState) => dispatch({ type: 'SET_ORB_STATE', orbState }),
        onInterim: (txt) => {
          captured = txt;
        },
        onFinal: (txt) => {
          captured = txt;
        },
        onError: () => {
          setListeningFieldId(null);
          setTypingFieldId(field.id);
          setFieldError(t(UI_STRINGS.couldNotHear, state.language));
        },
        onEnd: () => {
          setListeningFieldId(null);
          if (!captured.trim()) return;
          const rawCandidate = isSpelling ? parseSpelledLetters(captured) : captured;
          const parsed = parseFormFieldValue(field, rawCandidate, state.language);
          setSpellModeFieldId(null);
          if (parsed.value !== null) {
            commitFieldValue(field, parsed.value);
          } else {
            setFieldError(parsed.error || t(UI_STRINGS.couldNotHear, state.language));
            setTypingFieldId(field.id);
            setDraftVal(captured);
          }
        }
      });
    };

    fallbackTimer = setTimeout(beginListening, 4500);
    speakText({
      text: question,
      language: state.language,
      muted: state.muted,
      voiceName: state.voiceName,
      preset: state.voicePreset,
      voicePack: state.voicePack,
      onEnd: beginListening
    });
  }

  async function scanDocForField(field: FormFieldDef, source: File) {
    setOcrProgress(10);
    setFieldError('');
    try {
      // Lazy-load Tesseract OCR chunk only when scanning a photo
      const { runLocalDocumentOCR } = await import('../lib/ocr');
      const result = await runLocalDocumentOCR(source, (pct) => setOcrProgress(pct));
      const docType: DocumentType = field.source_doc || 'aadhaar';
      dispatch({
        type: 'UPDATE_DOC_ENTRY',
        docType,
        patch: {
          present: true,
          holderName: result.holderName || state.documents[docType].holderName,
          dob: result.dob || state.documents[docType].dob,
          address: result.address || state.documents[docType].address,
          maskedId: result.maskedId || state.documents[docType].maskedId,
          ocrConfidence: result.confidence,
          rawOcrText: result.rawText,
          unreadableWarning: result.unreadableReason
        }
      });

      if (result.isUnreadable) {
        setFieldError(
          result.unreadableReason ||
            'Could not read photo clearly. Retake in bright light or type.'
        );
        return;
      }

      if (field.shared_key === 'fullName' && result.holderName) {
        commitFieldValue(field, result.holderName);
      } else if (field.shared_key === 'dob' && result.dob) {
        commitFieldValue(field, result.dob);
      } else if (field.shared_key === 'address' && result.address) {
        commitFieldValue(field, result.address);
      } else if (
        (field.shared_key === 'aadhaarNumber' || field.shared_key === 'rationCardNumber') &&
        result.maskedId
      ) {
        commitFieldValue(field, result.maskedId);
      } else if (result.holderName) {
        commitFieldValue(field, result.holderName);
      }
    } catch {
      setFieldError('Could not scan photo. Please type the value.');
    } finally {
      setOcrProgress(null);
      setOcrTargetField(null);
    }
  }

  if (!activeForm) {
    return (
      <div className="rounded-3xl bg-[var(--surface)] p-6 text-center space-y-4">
        <p className="text-xl font-bold">No form selected yet.</p>
      </div>
    );
  }

  const sharedSchemeNames = (state.justFilledNotice?.schemeIds || [])
    .map((id) => evaluation.matches.find((m) => m.scheme.id === id)?.scheme.name[state.language])
    .filter(Boolean);

  const sections = activeForm.sections;
  const safeSectionIdx = Math.min(activeSectionIdx, Math.max(0, sections.length - 1));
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
  const backToPreviewLabel =
    state.language === 'hi-IN'
      ? 'प्रीव्यू पर वापस जाएं'
      : state.language === 'kn-IN'
        ? 'ಪರಿಶೀಲನೆಗೆ ಹಿಂತಿರುಗಿ'
        : 'Back to Preview';

  return (
    <section aria-label="My forms" className="flex-1 flex flex-col gap-5 pb-8">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (file && ocrTargetField) void scanDocForField(ocrTargetField, file);
        }}
      />

      <SaathiAvatar
        message={
          state.saathiMessage ||
          (state.language === 'hi-IN'
            ? 'एक-एक भाग आसानी से देखें और किसी भी खाने पर माइक दबाकर भरें।'
            : state.language === 'kn-IN'
              ? 'ಒಂದೊಂದೇ ಭಾಗವನ್ನು ನೋಡಿ ಮತ್ತು ಯಾವುದೇ ಸಾಲಿನ ಮೈಕ್ ಒತ್ತಿ ತುಂಬಿ.'
              : 'Review one section at a time — tap the mic on any line to fill or update it.')
        }
      />

      {/* Quick return to Preview if fixing a Wrong field */}
      {state.previewFieldReturnTo && (
        <button
          type="button"
          onClick={() => {
            if (state.previewFieldReturnTo) {
              dispatch({
                type: 'SET_FIELD_VERIFY',
                fieldId: state.previewFieldReturnTo,
                status: 'right'
              });
            }
            dispatch({ type: 'SET_PREVIEW_RETURN', fieldId: null });
            dispatch({ type: 'NAVIGATE', screen: 'preview' });
          }}
          className="w-full min-h-[56px] rounded-2xl bg-[var(--success)] text-white px-5 py-3 font-extrabold text-lg inline-flex items-center justify-center gap-2 shadow-sm"
        >
          <Check className="w-5 h-5" aria-hidden="true" />
          <span>{backToPreviewLabel}</span>
        </button>
      )}

      {/* Website-style top control bar: Scheme Sheet Switcher + Helper Mode */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 rounded-3xl bg-[var(--surface)] border border-[var(--border)] p-3 sm:p-4">
        {evaluation.matches.length > 1 ? (
          <div className="flex flex-wrap gap-2">
            {evaluation.matches.map((m) => {
              const selected = m.scheme.id === activeSchemeId;
              return (
                <button
                  key={m.scheme.id}
                  type="button"
                  onClick={() => dispatch({ type: 'SET_ACTIVE_FORM_SCHEME', schemeId: m.scheme.id })}
                  className={`min-h-[46px] rounded-2xl px-4 py-2 text-sm sm:text-base font-bold border transition ${
                    selected
                      ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-text)] shadow-xs'
                      : 'bg-[var(--surface-soft)] border-[var(--border)] hover:border-[var(--accent)]'
                  }`}
                >
                  {m.scheme.name[state.language]}
                </button>
              );
            })}
          </div>
        ) : (
          <div className="px-1">
            <p className="text-base font-extrabold">{activeForm.sheet_title[state.language]}</p>
          </div>
        )}

        <div className="flex items-center justify-between md:justify-end gap-3 rounded-2xl bg-[var(--surface-soft)] border border-[var(--border)] px-3.5 py-2 shrink-0">
          <div className="flex items-center gap-2">
            <UserCog className="w-5 h-5 text-[var(--accent)]" aria-hidden="true" />
            <span className="text-sm sm:text-base font-bold">
              {t(UI_STRINGS.helperMode, state.language)}
            </span>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={state.helperMode}
            onClick={() => dispatch({ type: 'TOGGLE_HELPER_MODE' })}
            className={`min-h-[42px] rounded-full px-4 py-1 text-sm font-extrabold ${
              state.helperMode
                ? 'bg-[var(--accent)] text-[var(--accent-text)]'
                : 'bg-[var(--surface)] border border-[var(--border)]'
            }`}
          >
            {state.helperMode ? t(UI_STRINGS.yes, state.language) : t(UI_STRINGS.no, state.language)}
          </button>
        </div>
      </div>

      {/* Shared-Field Live Propagation Banner */}
      {state.justFilledNotice && sharedSchemeNames.length > 1 && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-2xl bg-[var(--success-soft)] border-2 border-[var(--success)] px-4 py-3 text-[var(--success-text)] font-bold text-base flex items-center gap-2.5"
        >
          <Sparkles className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span>
            {state.language === 'hi-IN'
              ? `सभी ${sharedSchemeNames.length} फ़ॉर्म में एक साथ भर गया: ${sharedSchemeNames.join(' · ')}`
              : state.language === 'kn-IN'
                ? `ಎಲ್ಲಾ ${sharedSchemeNames.length} ಅರ್ಜಿಗಳಲ್ಲಿ ಒಟ್ಟಿಗೆ ತುಂಬಲಾಗಿದೆ: ${sharedSchemeNames.join(' · ')}`
                : `Filled in all ${sharedSchemeNames.length} forms at once: ${sharedSchemeNames.join(' · ')}`}
          </span>
        </div>
      )}

      {ocrProgress !== null && (
        <div className="rounded-2xl bg-[var(--accent-soft)] border border-[var(--border)] p-4 space-y-2">
          <p className="text-sm font-bold text-[var(--accent-soft-text)] tabular-nums">
            {state.language === 'hi-IN'
              ? `कागज़ पढ़ा जा रहा है... ${ocrProgress}%`
              : state.language === 'kn-IN'
                ? `ದಾಖಲೆ ಓದಲಾಗುತ್ತಿದೆ... ${ocrProgress}%`
                : `Scanning document... ${ocrProgress}%`}
          </p>
          <div className="w-full h-2.5 rounded-full bg-[var(--surface)] overflow-hidden">
            <div
              className="h-full bg-[var(--accent)] transition-all duration-300 ease-out"
              style={{ width: `${ocrProgress}%` }}
            />
          </div>
        </div>
      )}

      {fieldError && (
        <div
          role="alert"
          className="rounded-2xl bg-[var(--danger-soft)] border border-red-400 px-4 py-3 text-base font-bold text-[var(--danger-text)]"
        >
          {fieldError}
        </div>
      )}

      {/* Online-Exam Style Layout: Section Palette Sidebar + Active Section Fields */}
      <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-5 items-start">
        {/* Section Navigator Palette */}
        <aside
          aria-label="Form sections"
          className="card-elevated min-w-0 w-full lg:sticky lg:top-24 rounded-3xl p-3 sm:p-4"
        >
          <p className="hidden lg:block text-xs font-extrabold uppercase tracking-wider text-[var(--text-muted)] px-1 pb-2.5">
            {activeForm.sheet_title[state.language]}
          </p>
          <div className="flex lg:flex-col gap-2 overflow-x-auto lg:overflow-visible pb-1 lg:pb-0">
            {sections.map((section, idx) => {
              const filledInSection = section.fields.filter((f) =>
                Boolean(formatFieldDisplayValue(f, state.profile))
              ).length;
              const reqAllDone = section.fields
                .filter((f) => f.required)
                .every((f) => Boolean(formatFieldDisplayValue(f, state.profile)));
              const isCurrent = idx === safeSectionIdx;

              return (
                <button
                  key={section.id}
                  type="button"
                  onClick={() => setActiveSectionIdx(idx)}
                  aria-current={isCurrent ? 'step' : undefined}
                  className={`shrink-0 lg:w-full min-h-[52px] rounded-2xl border-2 px-3.5 py-2.5 flex items-center justify-between gap-2.5 text-left transition ${
                    isCurrent
                      ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-text)] shadow-xs'
                      : reqAllDone
                        ? 'bg-[var(--success-soft)] border-[var(--success)]/40 text-[var(--success-text)] hover:border-[var(--success)]'
                        : 'bg-[var(--surface-soft)] border-[var(--border)] hover:border-[var(--accent)]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-7 h-7 rounded-full text-xs font-extrabold flex items-center justify-center shrink-0 ${
                        isCurrent
                          ? 'bg-white/20 text-white'
                          : reqAllDone
                            ? 'bg-[var(--success)] text-white'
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
                    {filledInSection}/{section.fields.length}
                  </span>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Active Section Sheet */}
        {activeSection && (
          <article className="card-elevated min-w-0 w-full rounded-3xl p-4 sm:p-6 lg:p-7 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[var(--border)] pb-3.5">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-[var(--accent)] tabular-nums">
                  {safeSectionIdx + 1} / {sections.length} · {activeForm.sheet_title[state.language]}
                </p>
                <h2 className="text-xl sm:text-2xl font-extrabold mt-0.5">
                  {activeSection.title[state.language]}
                </h2>
                {state.language !== 'en-IN' && (
                  <p className="text-xs font-semibold text-[var(--text-muted)] mt-0.5">
                    {activeSection.title['en-IN']}
                  </p>
                )}
              </div>
              <span className="rounded-full bg-[var(--surface-soft)] border border-[var(--border)] px-3.5 py-1.5 text-sm font-bold text-[var(--text-muted)]">
                {
                  activeSection.fields.filter((f) =>
                    Boolean(formatFieldDisplayValue(f, state.profile))
                  ).length
                }{' '}
                / {activeSection.fields.length}{' '}
                {state.language === 'hi-IN'
                  ? 'भरे गए'
                  : state.language === 'kn-IN'
                    ? 'ತುಂಬಲಾಗಿದೆ'
                    : 'filled'}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {activeSection.fields.map((field) => {
                const displayVal = formatFieldDisplayValue(field, state.profile);
                const isFilled = Boolean(displayVal);
                const isJustFilled = state.justFilledNotice?.key === field.shared_key;
                const isListening = listeningFieldId === field.id;
                const isTyping = typingFieldId === field.id || state.helperMode;
                const isConfirming = confirmingFieldId === field.id;

                return (
                  <div
                    key={field.id}
                    className={`rounded-2xl border p-3.5 space-y-2.5 transition ${
                      isJustFilled
                        ? 'field-just-filled border-[var(--success)] bg-[var(--success-soft)]'
                        : isFilled
                          ? 'bg-[var(--surface-soft)] border-[var(--border)]'
                          : 'bg-[var(--warn-soft)] border-amber-400'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2.5 min-w-0">
                        {isFilled ? (
                          <CheckCircle2
                            className="w-6 h-6 text-[var(--success)] shrink-0 mt-0.5"
                            aria-label="Filled"
                          />
                        ) : field.required ? (
                          <AlertCircle
                            className="w-6 h-6 text-[var(--warn-text)] shrink-0 mt-0.5"
                            aria-label="Needs check"
                          />
                        ) : (
                          <Circle
                            className="w-6 h-6 text-[var(--text-muted)] shrink-0 mt-0.5"
                            aria-label="Empty"
                          />
                        )}

                        <div className="min-w-0">
                          <p className="text-lg font-extrabold leading-snug">
                            {field.label[state.language]}
                          </p>
                          {state.language !== 'en-IN' && (
                            <p className="text-xs font-semibold text-[var(--text-muted)]">
                              {field.label['en-IN']}
                            </p>
                          )}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleVoiceFillField(field, false)}
                        aria-label={`${t(UI_STRINGS.tapAndSpeak, state.language)}: ${field.label[state.language]}`}
                        className={`w-13 h-13 rounded-2xl flex items-center justify-center shrink-0 ${
                          isListening
                            ? 'bg-red-700 text-white orb-listening'
                            : 'bg-[var(--accent)] text-[var(--accent-text)]'
                        }`}
                      >
                        <Mic className="w-6 h-6" aria-hidden="true" />
                      </button>
                    </div>

                    {field.sensitive && (activeFieldId === field.id || !isFilled) && (
                      <div className="rounded-xl bg-[var(--warn-soft)] border border-amber-400 px-3 py-2 text-xs font-bold text-[var(--warn-text)] flex items-center gap-2">
                        <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>{t(UI_STRINGS.sensitiveWarn, state.language)}</span>
                      </div>
                    )}

                    {!isTyping && (
                      <div className="rounded-xl bg-[var(--surface)] border border-[var(--border)] px-3.5 py-2.5 flex items-center justify-between gap-2">
                        <span
                          className={`text-lg font-bold ${
                            isFilled ? 'text-[var(--text)]' : 'text-[var(--text-muted)]'
                          }`}
                        >
                          {displayVal || '—'}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setTypingFieldId(field.id);
                            setDraftVal(
                              field.sensitive ? '' : String(state.profile[field.shared_key] || '')
                            );
                          }}
                          className="min-h-[40px] rounded-xl bg-[var(--surface-soft)] px-3 py-1.5 text-sm font-bold inline-flex items-center gap-1 shrink-0 whitespace-nowrap"
                        >
                          <Keyboard className="w-4 h-4" aria-hidden="true" />
                          <span>{t(UI_STRINGS.typeInstead, state.language)}</span>
                        </button>
                      </div>
                    )}

                    {isTyping && (
                      <div className="space-y-2">
                        {field.type === 'choice' && field.choices ? (
                          <div className="flex flex-wrap gap-2">
                            {field.choices.map((ch) => (
                              <button
                                key={ch.value}
                                type="button"
                                onClick={() => {
                                  commitFieldValue(field, ch.value);
                                  setTypingFieldId(null);
                                }}
                                className="min-h-[48px] rounded-2xl bg-[var(--surface)] border-2 border-[var(--border)] hover:border-[var(--accent)] px-4 py-2 text-base font-bold"
                              >
                                {ch.label[state.language]}
                              </button>
                            ))}
                          </div>
                        ) : (
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              const valToParse = state.helperMode
                                ? (
                                    e.currentTarget.elements.namedItem(
                                      'fieldInput'
                                    ) as HTMLInputElement
                                  )?.value || ''
                                : draftVal;
                              const parsed = parseFormFieldValue(field, valToParse, state.language);
                              if (parsed.value !== null) {
                                commitFieldValue(field, parsed.value);
                                setTypingFieldId(null);
                              } else {
                                setFieldError(parsed.error || t(UI_STRINGS.couldNotHear, state.language));
                              }
                            }}
                            className="flex gap-2"
                          >
                            <input
                              name="fieldInput"
                              type={field.type === 'phone' ? 'tel' : 'text'}
                              inputMode={
                                field.type === 'phone' ||
                                field.shared_key === 'aadhaarNumber' ||
                                field.shared_key === 'bankAccountNumber'
                                  ? 'numeric'
                                  : field.type === 'number'
                                    ? 'decimal'
                                    : 'text'
                              }
                              defaultValue={
                                state.helperMode
                                  ? field.sensitive
                                    ? displayVal
                                    : String(state.profile[field.shared_key] || '')
                                  : undefined
                              }
                              value={state.helperMode ? undefined : draftVal}
                              onChange={
                                state.helperMode ? undefined : (e) => setDraftVal(e.target.value)
                              }
                              placeholder={field.label[state.language]}
                              className="flex-1 min-w-0 min-h-[48px] rounded-xl border-2 border-[var(--border)] bg-[var(--surface)] px-3 text-lg"
                            />
                            <button
                              type="submit"
                              className="min-h-[48px] rounded-xl bg-[var(--success)] text-white px-4 font-bold text-base"
                            >
                              {t(UI_STRINGS.yes, state.language)}
                            </button>
                          </form>
                        )}
                      </div>
                    )}

                    <div className="flex flex-wrap gap-2">
                      {field.type === 'text' && (
                        <button
                          type="button"
                          onClick={() => handleVoiceFillField(field, true)}
                          className={`min-h-[44px] rounded-xl border px-3 py-1.5 text-sm font-bold inline-flex items-center gap-1.5 ${
                            spellModeFieldId === field.id
                              ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent-soft-text)]'
                              : 'bg-[var(--surface)] border-[var(--border)]'
                          }`}
                        >
                          <Mic className="w-4 h-4" aria-hidden="true" />
                          <span>{t(UI_STRINGS.spellIt, state.language)}</span>
                        </button>
                      )}

                      {field.source_doc && (
                        <button
                          type="button"
                          onClick={() => {
                            setOcrTargetField(field);
                            fileInputRef.current?.click();
                          }}
                          className="min-h-[44px] rounded-xl bg-[var(--surface)] border border-[var(--border)] px-3 py-1.5 text-sm font-bold inline-flex items-center gap-1.5"
                        >
                          <Camera className="w-4 h-4 text-[var(--accent)]" aria-hidden="true" />
                          <span>{t(UI_STRINGS.scanFromId, state.language)}</span>
                        </button>
                      )}
                    </div>

                    {isConfirming && (
                      <div className="flex gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => setConfirmingFieldId(null)}
                          className="flex-1 min-h-[48px] rounded-xl bg-[var(--success)] text-white font-bold text-base inline-flex items-center justify-center gap-1.5"
                        >
                          <Check className="w-5 h-5" aria-hidden="true" />
                          <span>{t(UI_STRINGS.yes, state.language)}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmingFieldId(null);
                            handleVoiceFillField(field, false);
                          }}
                          className="flex-1 min-h-[48px] rounded-xl bg-[var(--danger-soft)] text-[var(--danger-text)] font-bold text-base inline-flex items-center justify-center gap-1.5"
                        >
                          <X className="w-5 h-5" aria-hidden="true" />
                          <span>{t(UI_STRINGS.no, state.language)}</span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Section Prev / Next Bar (Online-Exam Flow) */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-4 border-t-2 border-[var(--border)]">
              <button
                type="button"
                disabled={safeSectionIdx === 0}
                onClick={() => setActiveSectionIdx((i) => Math.max(0, i - 1))}
                className="min-h-[52px] rounded-2xl bg-[var(--surface-soft)] border border-[var(--border)] px-5 py-3 font-bold text-base inline-flex items-center justify-center gap-2 disabled:opacity-40"
              >
                <ArrowLeft className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>{prevLabel}</span>
              </button>

              <button
                type="button"
                disabled={safeSectionIdx >= sections.length - 1}
                onClick={() => setActiveSectionIdx((i) => Math.min(sections.length - 1, i + 1))}
                className="min-h-[52px] rounded-2xl bg-[var(--accent)] text-[var(--accent-text)] px-6 py-3 font-extrabold text-base inline-flex items-center justify-center gap-2 shadow-sm disabled:opacity-40"
              >
                <span>{nextLabel}</span>
                <ArrowRight className="w-5 h-5 shrink-0" aria-hidden="true" />
              </button>
            </div>
          </article>
        )}
      </div>

      <button
        type="button"
        onClick={() => dispatch({ type: 'NAVIGATE', screen: 'check' })}
        className="w-full min-h-[64px] rounded-3xl bg-[var(--success)] text-white px-6 py-4 font-extrabold text-xl flex items-center justify-center gap-3 shadow-md"
      >
        <span>{t(UI_STRINGS.checkFormsBtn, state.language)}</span>
        <ArrowRight className="w-6 h-6 shrink-0" aria-hidden="true" />
      </button>
    </section>
  );
}

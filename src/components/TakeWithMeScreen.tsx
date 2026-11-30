import {
  AlertTriangle,
  CalendarPlus,
  CheckCircle2,
  ClipboardList,
  Copy,
  MessageCircle,
  MessageSquare,
  Printer,
  Share2,
  ShieldCheck,
  Volume2,
  XCircle
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { DOC_TYPE_LABELS, UI_STRINGS, t } from '../i18n/strings';
import { shareSummaryText } from '../lib/adapters/share';
import { getEnhancedConfig, speakText } from '../lib/adapters/speech';
import { buildPreparedCopyMessage } from '../lib/copyMessage';
import { formatFieldDisplayValue, getFormSchemaForScheme } from '../lib/formParsers';
import { checkDocumentsAgainstSchemes } from '../lib/matching';
import { evaluateSchemes } from '../lib/rules';
import {
  buildFollowUpIcs,
  computeFollowUpSchedule,
  generateSaathiReference
} from '../lib/tracker';
import { useAppStore } from '../state/store';
import type { DocumentType } from '../types';

export default function TakeWithMeScreen() {
  const { state, dispatch } = useAppStore();
  const [shareNote, setShareNote] = useState('');
  const [showCopyPreview, setShowCopyPreview] = useState(false);

  useEffect(() => {
    if (!shareNote) return;
    const timer = setTimeout(() => setShareNote(''), 3200);
    return () => clearTimeout(timer);
  }, [shareNote]);

  const evaluation = evaluateSchemes(state.profile, state.language);
  const docSummary = checkDocumentsAgainstSchemes(
    state.documents,
    evaluation.matches,
    state.language
  );

  const requiredDocs = Array.from(
    new Set(evaluation.matches.flatMap((m) => m.scheme.required_documents))
  ) as DocumentType[];

  const offices = Array.from(
    new Set(evaluation.matches.map((m) => m.scheme.office_to_visit[state.language]))
  );

  const saathiRef = useMemo(
    () => generateSaathiReference(evaluation.matches[0]?.scheme.id || 'SAATHI'),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const copyMessage = useMemo(
    () =>
      buildPreparedCopyMessage({
        language: state.language,
        profile: state.profile,
        matchedSchemes: evaluation.matches,
        requiredDocs,
        documents: state.documents,
        trackedApps: state.trackedApplications,
        saathiRef
      }),
    [state.language, state.profile, evaluation.matches, requiredDocs, state.documents, state.trackedApplications, saathiRef]
  );

  const spokenChecklist = [
    ...requiredDocs.map((d) => {
      const doc = state.documents[d];
      return `${DOC_TYPE_LABELS[d][state.language]}: ${!doc?.present ? 'missing' : 'ready'}.`;
    }),
    t(UI_STRINGS.scamShield, state.language)
  ].join(' ');

  function handleAppliedToday(schemeId: string, schemeName: string, office: string) {
    const form = getFormSchemaForScheme(schemeId);
    if (!form) return;
    const today = new Date().toISOString().slice(0, 10);
    const schedule = computeFollowUpSchedule(today, form.typical_wait, state.language);
    const ref = generateSaathiReference(schemeId);

    dispatch({
      type: 'UPSERT_APPLICATION',
      app: {
        schemeId,
        schemeName,
        status: 'applied',
        saathiRef: ref,
        appliedDate: schedule.appliedDate,
        expectedWindowStart: schedule.windowStart || undefined,
        expectedWindowEnd: schedule.windowEnd || undefined,
        followUpDate: schedule.followUpDate,
        office,
        updatedAt: today
      }
    });
  }

  function downloadReminderIcs(schemeId: string, schemeName: string, followUpDate: string, office: string, refCode: string) {
    const form = getFormSchemaForScheme(schemeId);
    const whatToDo =
      form?.typical_wait.what_to_do_if_delayed[state.language] ||
      'Take your free receipt to the office.';
    const ics = buildFollowUpIcs({
      schemeName,
      followUpDateIso: followUpDate,
      office,
      saathiRef: refCode,
      whatToDo
    });
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${schemeId}-reminder.ics`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setShareNote('Calendar reminder (.ics) downloaded. In-app reminder works while the app is open.');
  }

  async function handleWebShareOrWhatsApp() {
    const res = await shareSummaryText(t(UI_STRINGS.appName, state.language), copyMessage);
    if (res.method === 'unsupported' && typeof window !== 'undefined') {
      window.open(`https://wa.me/?text=${encodeURIComponent(copyMessage)}`, '_blank', 'noopener');
      setShareNote('Opened WhatsApp share');
      return;
    }
    setShareNote(res.message);
  }

  async function handleCopyClipboard() {
    try {
      await navigator.clipboard.writeText(copyMessage);
      setShareNote('Copied summary to clipboard');
    } catch {
      setShareNote('Select text in Preview to copy');
    }
  }

  const smsGatewayReady = Boolean(getEnhancedConfig().smsKey);

  return (
    <section aria-label="Take with me" className="flex-1 flex flex-col gap-4 pb-8">
      <div className="no-print rounded-2xl bg-[var(--civic)] text-white px-4 py-3 flex items-center gap-3 shadow-xs">
        <ShieldCheck className="w-6 h-6 shrink-0" aria-hidden="true" />
        <p className="text-lg font-extrabold">{t(UI_STRINGS.scamShield, state.language)}</p>
      </div>

      {/* Print + Listen */}
      <div className="no-print grid grid-cols-1 sm:grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => window.print()}
          className="w-full min-h-[64px] rounded-3xl bg-[var(--accent)] text-[var(--accent-text)] px-6 py-4 font-extrabold text-xl inline-flex items-center justify-center gap-3 shadow-md"
        >
          <Printer className="w-6 h-6 shrink-0" aria-hidden="true" />
          <span>{t(UI_STRINGS.printSheets, state.language)}</span>
        </button>

        <button
          type="button"
          onClick={() =>
            speakText({
              text: spokenChecklist,
              language: state.language,
              muted: state.muted,
              voiceName: state.voiceName,
              preset: state.voicePreset
            })
          }
          className="w-full min-h-[64px] rounded-3xl bg-[var(--surface)] border-2 border-[var(--border)] px-5 py-4 font-bold text-lg inline-flex items-center justify-center gap-2"
        >
          <Volume2 className="w-5 h-5 text-[var(--accent)] shrink-0" aria-hidden="true" />
          <span>{t(UI_STRINGS.listenChecklist, state.language)}</span>
        </button>
      </div>

      {/* Feature 3 (Send copy) + Feature 2 (After-Apply Wait Times) side-by-side on desktop */}
      <div className="no-print grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
      <div className="card-elevated rounded-3xl p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-extrabold">
            {state.language === 'hi-IN'
              ? 'अपने फ़ोन या परिवार को कॉपी भेजें'
              : state.language === 'kn-IN'
                ? 'ನಿಮ್ಮ ಫೋನ್ ಅಥವಾ ಕುಟುಂಬಕ್ಕೆ ಪ್ರತಿ ಕಳುಹಿಸಿ'
                : 'Send a copy to my phone / family'}
          </h2>
          <button
            type="button"
            onClick={() => setShowCopyPreview((v) => !v)}
            className="min-h-[40px] rounded-xl bg-[var(--surface-soft)] px-3 py-1.5 text-sm font-bold"
          >
            {showCopyPreview
              ? state.language === 'hi-IN'
                ? 'संदेश छुपाएं'
                : state.language === 'kn-IN'
                  ? 'ಪೂರ್ವವೀಕ್ಷಣೆ ಮರೆಮಾಡಿ'
                  : 'Hide preview'
              : state.language === 'hi-IN'
                ? 'संदेश देखें'
                : state.language === 'kn-IN'
                  ? 'ಸಂದೇಶ ನೋಡಿ'
                  : 'Preview message'}
          </button>
        </div>

        {showCopyPreview && (
          <pre className="whitespace-pre-wrap rounded-2xl bg-[var(--surface-soft)] border border-[var(--border)] p-3 text-sm font-sans">
            {copyMessage}
          </pre>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => void handleWebShareOrWhatsApp()}
            className="min-h-[54px] rounded-2xl bg-[var(--success)] text-white px-4 py-2.5 font-bold text-base inline-flex items-center justify-center gap-2"
          >
            <Share2 className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>{t(UI_STRINGS.shareWhatsApp, state.language)}</span>
          </button>

          <a
            href={`sms:?body=${encodeURIComponent(copyMessage)}`}
            className="min-h-[54px] rounded-2xl bg-[var(--surface-soft)] border border-[var(--border)] px-4 py-2.5 font-bold text-base inline-flex items-center justify-center gap-2"
          >
            <MessageSquare className="w-5 h-5 text-[var(--accent)] shrink-0" aria-hidden="true" />
            <span>SMS</span>
          </a>

          <button
            type="button"
            onClick={() => void handleCopyClipboard()}
            className="min-h-[54px] rounded-2xl bg-[var(--surface-soft)] border border-[var(--border)] px-4 py-2.5 font-bold text-base inline-flex items-center justify-center gap-2"
          >
            <Copy className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>
              {state.language === 'hi-IN'
                ? 'कॉपी करें'
                : state.language === 'kn-IN'
                  ? 'ಕಾಪಿ ಮಾಡಿ'
                  : 'Copy'}
            </span>
          </button>
        </div>

        {smsGatewayReady && (
          <button
            type="button"
            onClick={() => setShareNote('SMS gateway ready — check About for configuration.')}
            className="w-full min-h-[48px] rounded-2xl bg-[var(--accent-soft)] text-[var(--accent-soft-text)] font-bold text-base"
          >
            Send automatically
          </button>
        )}

        {shareNote && (
          <p className="rounded-xl bg-[var(--success-soft)] text-[var(--success-text)] px-3 py-2 text-sm font-bold">
            {shareNote}
          </p>
        )}
      </div>

      {/* Feature 2: After-Apply Wait Times + "I applied today" */}
      <div className="no-print rounded-3xl bg-[var(--surface)] border border-[var(--border)] p-4 space-y-3 shadow-xs">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-extrabold">
            {state.language === 'hi-IN'
              ? 'आवेदन के बाद कितना समय लगता है'
              : state.language === 'kn-IN'
                ? 'ಅರ್ಜಿ ಸಲ್ಲಿಸಿದ ನಂತರದ ಸಮಯ'
                : 'After you apply'}
          </h2>
          <button
            type="button"
            onClick={() => dispatch({ type: 'OPEN_SUBSCREEN', screen: 'applications' })}
            className="min-h-[44px] rounded-xl bg-[var(--surface-soft)] border border-[var(--border)] px-3 py-1.5 text-sm font-bold inline-flex items-center gap-1.5"
          >
            <ClipboardList className="w-4 h-4" aria-hidden="true" />
            <span>My applications ({state.trackedApplications.length})</span>
          </button>
        </div>

        {evaluation.matches.map((match) => {
          const form = getFormSchemaForScheme(match.scheme.id);
          if (!form) return null;
          const tracked = state.trackedApplications.find((a) => a.schemeId === match.scheme.id);
          const schedule = tracked?.appliedDate
            ? computeFollowUpSchedule(tracked.appliedDate, form.typical_wait, state.language)
            : null;

          return (
            <div
              key={match.scheme.id}
              className="rounded-2xl bg-[var(--surface-soft)] border border-[var(--border)] p-3.5 space-y-2.5"
            >
              <p className="font-extrabold text-base">{match.scheme.name[state.language]}</p>

              {!tracked ? (
                <>
                  <p className="text-sm text-[var(--text-muted)]">
                    {form.typical_wait.range_text[state.language]}
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      handleAppliedToday(
                        match.scheme.id,
                        match.scheme.name[state.language],
                        match.scheme.office_to_visit[state.language]
                      )
                    }
                    className="min-h-[52px] w-full rounded-2xl bg-[var(--accent)] text-[var(--accent-text)] px-4 py-2.5 font-extrabold text-base"
                  >
                    {state.language === 'hi-IN'
                      ? 'मैंने आज आवेदन जमा किया'
                      : state.language === 'kn-IN'
                        ? 'ನಾನು ಇಂದು ಅರ್ಜಿ ಸಲ್ಲಿಸಿದೆ'
                        : 'I applied today'}
                  </button>
                </>
              ) : (
                <div className="rounded-xl bg-[var(--surface)] border border-[var(--success)] p-3 space-y-2">
                  <p className="text-sm font-bold text-[var(--success-text)]">
                    Applied on {tracked.appliedDate} · Ref: {tracked.saathiRef}
                  </p>
                  <p className="text-sm">{schedule?.summaryText}</p>
                  {tracked.followUpDate && (
                    <button
                      type="button"
                      onClick={() =>
                        downloadReminderIcs(
                          tracked.schemeId,
                          tracked.schemeName,
                          tracked.followUpDate!,
                          tracked.office,
                          tracked.saathiRef
                        )
                      }
                      className="min-h-[48px] rounded-2xl bg-[var(--accent-soft)] text-[var(--accent-soft-text)] px-4 py-2 font-bold text-sm inline-flex items-center gap-2"
                    >
                      <CalendarPlus className="w-4 h-4" aria-hidden="true" />
                      <span>Remind me ({tracked.followUpDate})</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
      </div>

      {/* 3 Simple Lines to Say at the Counter + 1-Tap Counter Script Speaker */}
      <div className="no-print card-elevated rounded-3xl p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <MessageCircle className="w-6 h-6 text-[var(--accent)] shrink-0" aria-hidden="true" />
            <h2 className="text-lg font-extrabold">{t(UI_STRINGS.whatToSayTitle, state.language)}</h2>
          </div>

          <button
            type="button"
            onClick={() =>
              speakText({
                text: UI_STRINGS.counterLines[state.language].join('. '),
                language: state.language,
                muted: state.muted,
                voiceName: state.voiceName,
                preset: state.voicePreset,
                voicePack: state.voicePack
              })
            }
            className="min-h-[44px] rounded-2xl bg-[var(--civic-soft)] border border-[var(--border)] hover:border-[var(--civic)] text-[var(--civic-soft-text)] px-3.5 py-1.5 text-sm font-extrabold inline-flex items-center gap-1.5 shrink-0"
          >
            <Volume2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              {state.language === 'hi-IN'
                ? 'काउंटर लाइन सुनें'
                : state.language === 'kn-IN'
                  ? 'ಕೌಂಟರ್ ಮಾತು ಕೇಳಿ'
                  : 'Speak counter lines'}
            </span>
          </button>
        </div>

        <ol className="space-y-2.5 list-decimal pl-5 text-base font-semibold leading-relaxed break-words">
          {UI_STRINGS.counterLines[state.language].map((line, i) => (
            <li key={i} className="pl-1">
              {line}
            </li>
          ))}
        </ol>
      </div>

      {/* Printable A4 Readiness Slip Badge */}
      <div className="print-page card-elevated rounded-3xl p-4 sm:p-5 border-l-4 border-l-[var(--civic)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="space-y-0.5 min-w-0">
          <p className="text-xs font-extrabold uppercase tracking-wider text-[var(--civic)]">
            {state.language === 'hi-IN'
              ? 'प्रिंट तैयार पर्ची · सारांश'
              : state.language === 'kn-IN'
                ? 'ಪ್ರಿಂಟ್ ಸಿದ್ಧತೆ ಚೀಟಿ · ಸಾರಾಂಶ'
                : 'Printable A4 Readiness Slip'}
          </p>
          <p className="text-lg font-extrabold text-[var(--text)] tabular-nums">
            {evaluation.matches.length}{' '}
            {state.language === 'hi-IN'
              ? 'योजनाएं'
              : state.language === 'kn-IN'
                ? 'ಯೋಜನೆಗಳು'
                : 'schemes'}{' '}
            ·{' '}
            {evaluation.confirmedAnnualCashInr > 0
              ? `~₹${evaluation.confirmedAnnualCashInr.toLocaleString('en-IN')}/yr`
              : 'Estimate pending'}
          </p>
        </div>

        <span
          className={`self-start sm:self-center rounded-full px-3.5 py-1.5 text-sm font-extrabold tabular-nums inline-flex items-center gap-1.5 shrink-0 ${
            docSummary.issues.length > 0
              ? 'bg-[var(--danger-soft)] text-[var(--danger-text)] border border-red-300'
              : 'bg-[var(--success-soft)] text-[var(--success-text)] border border-[var(--success)]/40'
          }`}
        >
          {docSummary.issues.length > 0 ? (
            <>
              <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>
                {docSummary.issues.length}{' '}
                {state.language === 'hi-IN'
                  ? 'कागज़ सुधार बाकी'
                  : state.language === 'kn-IN'
                    ? 'ದಾಖಲೆ ಸರಿಪಡಿಸಿ'
                    : 'doc fixes flagged'}
              </span>
            </>
          ) : (
            <>
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>
                {state.language === 'hi-IN'
                  ? 'सभी ज़रूरी कागज़ तैयार'
                  : state.language === 'kn-IN'
                    ? 'ಎಲ್ಲಾ ಅಗತ್ಯ ದಾಖಲೆಗಳು ಸಿದ್ಧ'
                    : 'All required docs ready'}
              </span>
            </>
          )}
        </span>
      </div>

      {/* PRINTABLE A4 SHEETS: One Page Per Scheme + One Combined Checklist */}
      {evaluation.matches.map((match) => {
        const form = getFormSchemaForScheme(match.scheme.id);
        if (!form) return null;
        return (
          <article
            key={match.scheme.id}
            className="print-page rounded-3xl bg-[var(--surface)] border-2 border-[var(--border)] p-5 space-y-3"
          >
            <div className="border-b border-[var(--border)] pb-2 flex items-start justify-between gap-2">
              <div>
                <h3 className="text-xl font-extrabold">{form.sheet_title[state.language]}</h3>
                {state.language !== 'en-IN' && (
                  <p className="text-xs text-[var(--text-muted)]">{form.sheet_title['en-IN']}</p>
                )}
              </div>
              <span className="text-xs font-bold text-[var(--text-muted)]">
                {match.scheme.office_to_visit[state.language]}
              </span>
            </div>

            {form.sections.map((section) => (
              <div key={section.id} className="space-y-1.5">
                <h4 className="text-xs font-extrabold uppercase tracking-wide text-[var(--accent)]">
                  {section.title[state.language]}
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {section.fields.map((field) => {
                    const val = formatFieldDisplayValue(field, state.profile);
                    return (
                      <div
                        key={field.id}
                        className="rounded-xl border border-[var(--border)] bg-[var(--surface-soft)] px-3 py-2"
                      >
                        <span className="text-xs font-bold text-[var(--text-muted)] block">
                          {field.label[state.language]}
                        </span>
                        <span className="text-base font-extrabold">{val || '________________'}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}

            <p className="text-xs text-[var(--text-muted)] border-t border-[var(--border)] pt-2">
              {form.model_note} ({form.last_checked_date}) · {t(UI_STRINGS.scamShield, state.language)}
            </p>
          </article>
        );
      })}

      {/* Combined A4 Checklist Page */}
      <article className="print-page rounded-3xl bg-[var(--surface)] border-2 border-[var(--border)] p-5 space-y-3">
        <h3 className="text-xl font-extrabold border-b border-[var(--border)] pb-2">
          {t(UI_STRINGS.appName, state.language)} — Checklist
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {requiredDocs.map((docType) => {
            const doc = state.documents[docType];
            const issue = docSummary.issues.find((i) => i.field === docType);
            return (
              <div
                key={docType}
                className="rounded-xl border border-[var(--border)] p-2.5 flex items-center gap-2.5"
              >
                {!doc?.present ? (
                  <XCircle className="w-5 h-5 text-red-700 shrink-0" aria-hidden="true" />
                ) : issue ? (
                  <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0" aria-hidden="true" />
                ) : (
                  <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" aria-hidden="true" />
                )}
                <div>
                  <p className="text-base font-bold">{DOC_TYPE_LABELS[docType][state.language]}</p>
                  <p className="text-xs text-[var(--text-muted)]">
                    {!doc?.present
                      ? state.language === 'hi-IN'
                        ? 'उपलब्ध नहीं'
                        : state.language === 'kn-IN'
                          ? 'ಲಭ್ಯವಿಲ್ಲ'
                          : 'Missing'
                      : issue
                        ? issue.title
                        : doc.maskedId
                          ? `${state.language === 'hi-IN' ? 'तैयार' : state.language === 'kn-IN' ? 'ಸಿದ್ಧ' : 'Ready'} (${doc.maskedId})`
                          : state.language === 'hi-IN'
                            ? 'तैयार'
                            : state.language === 'kn-IN'
                              ? 'ಸಿದ್ಧ'
                              : 'Ready'}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="rounded-xl bg-[var(--surface-soft)] border border-[var(--border)] p-3 text-sm space-y-1">
          <p className="font-bold">
            {state.language === 'hi-IN'
              ? 'कहाँ जाएं:'
              : state.language === 'kn-IN'
                ? 'ಯಾವ ಕಚೇರಿಗೆ ಹೋಗಬೇಕು:'
                : 'Offices to visit:'}
          </p>
          <ul className="list-disc pl-5 text-[var(--text-muted)]">
            {offices.map((o) => (
              <li key={o}>{o}</li>
            ))}
          </ul>
        </div>

        <div className="rounded-xl bg-[var(--success-soft)] text-[var(--success-text)] p-3 text-sm font-bold">
          {t(UI_STRINGS.scamShield, state.language)}
        </div>
      </article>
    </section>
  );
}

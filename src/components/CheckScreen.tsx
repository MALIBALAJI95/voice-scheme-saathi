import { motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  Camera,
  CheckCircle2,
  ShieldCheck,
  XCircle
} from 'lucide-react';
import { useRef, useState } from 'react';
import { DOC_TYPE_LABELS, UI_STRINGS, t } from '../i18n/strings';
import { speakText } from '../lib/adapters/speech';
import { computeSchemeReadiness } from '../lib/formParsers';
import { checkDocumentsAgainstSchemes } from '../lib/matching';
import { evaluateSchemes } from '../lib/rules';
import { evaluateAgeAndLandTeachBack } from '../lib/teachback';
import { useAppStore } from '../state/store';
import type { DocumentType, ReadinessColor } from '../types';
import SaathiAvatar from './SaathiAvatar';
import TapToSpeakOrb from './TapToSpeakOrb';

function ReadinessRing({ percent, color }: { percent: number; color: ReadinessColor }) {
  const radius = 28;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (percent / 100) * circumference;

  const strokeColor =
    color === 'green' ? '#15803d' : color === 'amber' ? '#b45309' : '#b91c1c';

  return (
    <div className="relative w-18 h-18 flex items-center justify-center shrink-0">
      <svg className="w-18 h-18 -rotate-90" viewBox="0 0 72 72" aria-hidden="true">
        <circle cx="36" cy="36" r={radius} fill="none" stroke="var(--border)" strokeWidth="7" />
        <circle
          cx="36"
          cy="36"
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          style={{ transition: 'stroke-dashoffset 0.55s cubic-bezier(0.22, 1, 0.36, 1)' }}
        />
      </svg>
      <span className="absolute text-base font-extrabold tabular-nums">{percent}%</span>
    </div>
  );
}

export default function CheckScreen() {
  const { state, dispatch } = useAppStore();
  const [ocrProgress, setOcrProgress] = useState<number | null>(null);
  const [ocrTargetDoc, setOcrTargetDoc] = useState<DocumentType>('aadhaar');
  const [ocrStatus, setOcrStatus] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const evaluation = evaluateSchemes(state.profile, state.language);
  const readinessList = computeSchemeReadiness(
    evaluation.matches,
    state.profile,
    state.documents,
    state.language
  );
  const docSummary = checkDocumentsAgainstSchemes(
    state.documents,
    evaluation.matches,
    state.language
  );

  async function scanPhoto(docType: DocumentType, source: File) {
    setOcrProgress(10);
    setOcrStatus('');
    try {
      // Lazy-load Tesseract OCR chunk only when scanning
      const { runLocalDocumentOCR } = await import('../lib/ocr');
      const res = await runLocalDocumentOCR(source, (pct) => setOcrProgress(pct));
      dispatch({
        type: 'UPDATE_DOC_ENTRY',
        docType,
        patch: {
          present: true,
          holderName: res.holderName || state.documents[docType].holderName,
          dob: res.dob || state.documents[docType].dob,
          address: res.address || state.documents[docType].address,
          maskedId: res.maskedId || state.documents[docType].maskedId,
          ocrConfidence: res.confidence,
          rawOcrText: res.rawText,
          unreadableWarning: res.unreadableReason
        }
      });
      if (res.isUnreadable && res.unreadableReason) {
        setOcrStatus(res.unreadableReason);
      } else {
        setOcrStatus(
          `${DOC_TYPE_LABELS[docType][state.language]}: ${res.holderName || 'Scanned'}`
        );
      }
    } catch {
      setOcrStatus('Could not read photo clearly. Try bright light or edit on the form.');
    } finally {
      setOcrProgress(null);
    }
  }

  function handleTeachBack(text: string) {
    const res = evaluateAgeAndLandTeachBack(text, state.profile, state.language);
    dispatch({ type: 'SET_TEACHBACK_RESULT', evaluation: res });
    speakText({
      text: res.feedback,
      language: state.language,
      muted: state.muted,
      voiceName: state.voiceName,
      preset: state.voicePreset
    });
  }

  return (
    <section aria-label="Check before applying" className="flex-1 flex flex-col gap-4 pb-6">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (file) void scanPhoto(ocrTargetDoc, file);
        }}
      />

      <div className="rounded-2xl bg-[var(--civic)] text-white px-4 py-3 flex items-center gap-3 shadow-xs">
        <ShieldCheck className="w-6 h-6 shrink-0" aria-hidden="true" />
        <p className="text-lg font-extrabold">{t(UI_STRINGS.scamShield, state.language)}</p>
      </div>

      <SaathiAvatar message={t(UI_STRINGS.teachBackPrompt, state.language)} />

      {/* Readiness Rings Per Form */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {readinessList.map((r, idx) => {
          const scheme = evaluation.matches.find((m) => m.scheme.id === r.schemeId)?.scheme;
          if (!scheme) return null;
          return (
            <motion.div
              key={r.schemeId}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.18, delay: Math.min(idx * 0.04, 0.2) }}
              className="card-elevated rounded-3xl p-4 sm:p-5 flex items-start gap-3.5"
            >
              <ReadinessRing percent={r.percent} color={r.color} />
              <div className="flex-1 min-w-0 space-y-1.5">
                <h2 className="text-lg font-extrabold leading-snug">
                  {scheme.name[state.language]}
                </h2>
                <ul className="space-y-1 text-base text-[var(--text-muted)]">
                  {r.reasons.map((reason, idx) => (
                    <li key={idx} className="flex items-start gap-1.5">
                      {r.color === 'green' ? (
                        <CheckCircle2
                          className="w-5 h-5 text-[var(--success)] shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                      ) : r.color === 'amber' ? (
                        <AlertTriangle
                          className="w-5 h-5 text-[var(--warn-text)] shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                      ) : (
                        <XCircle
                          className="w-5 h-5 text-[var(--danger-text)] shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                      )}
                      <span>{reason}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Document Photo Scan + Teach-Back Restatement (2-column on desktop) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
      <div className="card-elevated rounded-3xl p-4 sm:p-5 space-y-3">
        <h3 className="text-lg font-extrabold">{t(UI_STRINGS.scanFromId, state.language)}</h3>
        <div className="flex flex-wrap gap-2">
          {(['aadhaar', 'ration_card', 'bank_passbook'] as DocumentType[]).map((docType) => (
            <button
              key={docType}
              type="button"
              onClick={() => {
                setOcrTargetDoc(docType);
                fileInputRef.current?.click();
              }}
              className="min-h-[48px] rounded-2xl bg-[var(--accent)] text-[var(--accent-text)] px-4 py-2 text-base font-bold inline-flex items-center gap-1.5"
            >
              <Camera className="w-5 h-5" aria-hidden="true" />
              <span>{DOC_TYPE_LABELS[docType][state.language]}</span>
            </button>
          ))}
        </div>

        {ocrProgress !== null && (
          <div className="rounded-xl bg-[var(--accent-soft)] p-3 space-y-1.5">
            <p className="text-sm font-bold text-[var(--accent-soft-text)] tabular-nums">
              {state.language === 'hi-IN'
                ? `कागज़ पढ़ा जा रहा है... ${ocrProgress}%`
                : state.language === 'kn-IN'
                  ? `ದಾಖಲೆ ಓದಲಾಗುತ್ತಿದೆ... ${ocrProgress}%`
                  : `Reading... ${ocrProgress}%`}
            </p>
            <div className="w-full h-2.5 rounded-full bg-[var(--surface)] overflow-hidden">
              <div
                className="h-full bg-[var(--accent)] transition-all duration-300 ease-out"
                style={{ width: `${ocrProgress}%` }}
              />
            </div>
          </div>
        )}

        {ocrStatus && (
          <p className="text-sm font-bold bg-[var(--surface-soft)] rounded-xl p-2.5">
            {ocrStatus}
          </p>
        )}

        {docSummary.issues.length > 0 && (
          <div className="space-y-2.5 pt-1">
            {docSummary.issues.map((issue) => (
              <motion.div
                key={issue.id}
                role="alert"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-2xl bg-[var(--danger-soft)] border border-red-400 border-l-4 border-l-[var(--danger)] p-3.5 text-[var(--danger-text)] space-y-1.5"
              >
                <p className="font-extrabold text-base">{issue.title}</p>
                <p className="text-sm font-semibold">{issue.message}</p>
                <p className="text-sm bg-[var(--surface)] text-[var(--text)] rounded-xl p-2.5 border border-[var(--border)]">
                  {issue.fix}
                </p>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {/* Teach-Back Restatement */}
      <div className="card-elevated rounded-3xl p-4 sm:p-5 space-y-3">
        <p className="text-lg font-extrabold">{t(UI_STRINGS.teachBackPrompt, state.language)}</p>

        <TapToSpeakOrb onResult={(txt) => handleTeachBack(txt)} />

        {state.teachBackResult && (
          <motion.div
            aria-live="polite"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className={`rounded-2xl p-3.5 font-bold text-base flex items-start gap-2.5 ${
              state.teachBackResult.matched
                ? 'bg-[var(--success-soft)] text-[var(--success-text)]'
                : 'bg-[var(--warn-soft)] text-[var(--warn-text)]'
            }`}
          >
            {state.teachBackResult.matched ? (
              <CheckCircle2 className="w-6 h-6 shrink-0" aria-hidden="true" />
            ) : (
              <AlertTriangle className="w-6 h-6 shrink-0" aria-hidden="true" />
            )}
            <span>{state.teachBackResult.feedback}</span>
          </motion.div>
        )}
      </div>
      </div>

      {/* Primary CTA -> Feature 1 Preview & Verify */}
      <button
        type="button"
        onClick={() => dispatch({ type: 'NAVIGATE', screen: 'preview' })}
        className="w-full min-h-[68px] rounded-3xl bg-[var(--success)] text-white px-6 py-4 font-extrabold text-xl flex items-center justify-center gap-3 shadow-md"
      >
        <span>
          {state.language === 'hi-IN'
            ? 'आवेदन पत्र देखें और पक्का करें'
            : state.language === 'kn-IN'
              ? 'ಅರ್ಜಿ ಪೂರ್ವವೀಕ್ಷಣೆ ಮತ್ತು ಪರಿಶೀಲನೆ'
              : 'Preview & verify every detail'}
        </span>
        <ArrowRight className="w-6 h-6 shrink-0" aria-hidden="true" />
      </button>
    </section>
  );
}

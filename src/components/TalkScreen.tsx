import { motion } from 'framer-motion';
import {
  ArrowRight,
  Check,
  MapPin,
  MessageSquareQuote,
  RotateCcw,
  Sparkles,
  Volume2,
  X
} from 'lucide-react';
import { useState } from 'react';
import { UI_STRINGS, t } from '../i18n/strings';
import { speakText, VOICE_PACKS } from '../lib/adapters/speech';
import { parseVoiceNavCommand } from '../lib/formParsers';
import {
  applyFieldSpecificAnswer,
  getNextMissingQuestion,
  getQuestionForField,
  parseTranscriptToProfile
} from '../lib/parser';
import { useAppStore } from '../state/store';
import type { CommonProfile, FollowUpField, LanguageCode } from '../types';
import SaathiAvatar from './SaathiAvatar';
import TapToSpeakOrb from './TapToSpeakOrb';

const SAMPLE_BY_LANG: Record<LanguageCode, string> = {
  'en-IN': "I'm a widow, 62, I have one acre, two kids, in Karnataka.",
  'hi-IN': 'मैं विधवा हूँ, उम्र 62 साल, एक एकड़ ज़मीन, दो बच्चे, मध्य प्रदेश से हूँ।',
  'kn-IN': 'ನಾನು ವಿಧವೆ, ವಯಸ್ಸು 62 ವರ್ಷ, ಒಂದು ಎಕರೆ ಭೂಮಿ, ಎರಡು ಮಕ್ಕಳು, ಕರ್ನಾಟಕ.'
};

const STATE_QUICK_CHOICES: Array<{ code: string; label: string; value?: string }> = [
  { code: 'ALL', label: 'Central (All)', value: undefined },
  { code: 'KA', label: 'KA · Karnataka', value: 'Karnataka' },
  { code: 'MH', label: 'MH · Maharashtra', value: 'Maharashtra' },
  { code: 'TN', label: 'TN · Tamil Nadu', value: 'Tamil Nadu' },
  { code: 'MP', label: 'MP · Madhya Pradesh', value: 'Madhya Pradesh' }
];

interface FactRow {
  id: string;
  profileKey: keyof CommonProfile;
  followUpField?: FollowUpField;
  label: Record<LanguageCode, string>;
  value: string;
}

function buildFactRows(profile: CommonProfile, lang: LanguageCode): FactRow[] {
  const rows: FactRow[] = [];
  if (profile.fullName) {
    rows.push({
      id: 'fullName',
      profileKey: 'fullName',
      label: { 'en-IN': 'Name', 'hi-IN': 'नाम', 'kn-IN': 'ಹೆಸರು' },
      value: profile.fullName
    });
  }
  if (profile.age !== undefined) {
    rows.push({
      id: 'age',
      profileKey: 'age',
      followUpField: 'age',
      label: { 'en-IN': 'Age', 'hi-IN': 'उम्र', 'kn-IN': 'ವಯಸ್ಸು' },
      value:
        lang === 'hi-IN'
          ? `${profile.age} साल`
          : lang === 'kn-IN'
            ? `${profile.age} ವರ್ಷ`
            : `${profile.age} years`
    });
  }
  if (profile.maritalStatus) {
    const statusMap: Record<string, Record<LanguageCode, string>> = {
      widow: { 'en-IN': 'Widow', 'hi-IN': 'विधवा', 'kn-IN': 'ವಿಧವೆ' },
      married: { 'en-IN': 'Married', 'hi-IN': 'विवाहित', 'kn-IN': 'ವಿವಾಹಿತ' },
      single: { 'en-IN': 'Single', 'hi-IN': 'अविवाहित', 'kn-IN': 'ಅವಿವಾಹಿತ' }
    };
    rows.push({
      id: 'maritalStatus',
      profileKey: 'maritalStatus',
      followUpField: 'maritalStatus',
      label: { 'en-IN': 'Marital status', 'hi-IN': 'स्थिति', 'kn-IN': 'ಸ್ಥಿತಿ' },
      value: statusMap[profile.maritalStatus]?.[lang] || profile.maritalStatus
    });
  }
  if (profile.occupation) {
    const occMap: Record<string, Record<LanguageCode, string>> = {
      farmer: { 'en-IN': 'Farmer', 'hi-IN': 'किसान', 'kn-IN': 'ರೈತ' },
      daily_wage: { 'en-IN': 'Daily wage', 'hi-IN': 'मज़दूरी', 'kn-IN': 'ದಿನಗೂಲಿ' },
      homemaker: { 'en-IN': 'Homemaker', 'hi-IN': 'गृहिणी', 'kn-IN': 'ಗೃಹಿಣಿ' },
      retired: { 'en-IN': 'Retired', 'hi-IN': 'सेवानिवृत्त', 'kn-IN': 'ನಿವೃತ್ತ' }
    };
    rows.push({
      id: 'occupation',
      profileKey: 'occupation',
      followUpField: 'occupation',
      label: { 'en-IN': 'Work', 'hi-IN': 'काम', 'kn-IN': 'ಕೆಲಸ' },
      value: occMap[profile.occupation]?.[lang] || profile.occupation
    });
  }
  if (profile.landAcres !== undefined) {
    rows.push({
      id: 'landAcres',
      profileKey: 'landAcres',
      followUpField: 'landAcres',
      label: { 'en-IN': 'Farmland', 'hi-IN': 'ज़मीन', 'kn-IN': 'ಭೂಮಿ' },
      value:
        lang === 'hi-IN'
          ? `${profile.landAcres} एकड़`
          : lang === 'kn-IN'
            ? `${profile.landAcres} ಎಕರೆ`
            : `${profile.landAcres} acres`
    });
  }
  if (profile.childrenCount !== undefined) {
    rows.push({
      id: 'childrenCount',
      profileKey: 'childrenCount',
      followUpField: 'childrenCount',
      label: { 'en-IN': 'Children', 'hi-IN': 'बच्चे', 'kn-IN': 'ಮಕ್ಕಳು' },
      value: String(profile.childrenCount)
    });
  }
  if (profile.studentsCount !== undefined) {
    rows.push({
      id: 'studentsCount',
      profileKey: 'studentsCount',
      followUpField: 'studentsCount',
      label: { 'en-IN': 'School children', 'hi-IN': 'स्कूल जाने वाले बच्चे', 'kn-IN': 'ಶಾಲಾ ಮಕ್ಕಳು' },
      value: String(profile.studentsCount)
    });
  }
  if (profile.incomeUnknown) {
    rows.push({
      id: 'annualIncomeInr',
      profileKey: 'annualIncomeInr',
      followUpField: 'annualIncomeInr',
      label: { 'en-IN': 'Yearly income', 'hi-IN': 'सालाना आय', 'kn-IN': 'ವಾರ್ಷಿಕ ಆದಾಯ' },
      value: lang === 'hi-IN' ? 'पता नहीं' : lang === 'kn-IN' ? 'ಗೊತ್ತಿಲ್ಲ' : 'Not sure'
    });
  } else if (profile.annualIncomeInr !== undefined && profile.annualIncomeInr !== null) {
    rows.push({
      id: 'annualIncomeInr',
      profileKey: 'annualIncomeInr',
      followUpField: 'annualIncomeInr',
      label: { 'en-IN': 'Yearly income', 'hi-IN': 'सालाना आय', 'kn-IN': 'ವಾರ್ಷಿಕ ಆದಾಯ' },
      value: `₹${profile.annualIncomeInr.toLocaleString('en-IN')}`
    });
  }
  if (profile.hasBankAccount !== undefined) {
    rows.push({
      id: 'hasBankAccount',
      profileKey: 'hasBankAccount',
      followUpField: 'hasBankAccount',
      label: { 'en-IN': 'Bank account', 'hi-IN': 'बैंक खाता', 'kn-IN': 'ಬ್ಯಾಂಕ್ ಖಾತೆ' },
      value: profile.hasBankAccount ? t(UI_STRINGS.yes, lang) : t(UI_STRINGS.no, lang)
    });
  }
  if (profile.state) {
    rows.push({
      id: 'state',
      profileKey: 'state',
      followUpField: 'state',
      label: { 'en-IN': 'State', 'hi-IN': 'राज्य', 'kn-IN': 'ರಾಜ್ಯ' },
      value: profile.state
    });
  }
  return rows;
}

const EXAMPLE_PHRASES: Record<LanguageCode, string[]> = {
  'en-IN': [
    '“I am a widow, 62, 1 acre of land, 2 school children, Karnataka.”',
    '“Woman farmer in Maharashtra, income ₹60,000, I have a bank account.”',
    '“Married woman 35 in Madhya Pradesh, income ₹45,000, bank account yes.”'
  ],
  'hi-IN': [
    '“मैं विधवा हूँ, उम्र 62 साल, 1 एकड़ ज़मीन, 2 बच्चे, मध्य प्रदेश से हूँ।”',
    '“महाराष्ट्र से हूँ, उम्र 35, सालाना आय 60,000 रुपये, बैंक खाता है।”',
    '“कर्नाटक में रहती हूँ, किसान हूँ, सालाना कमाई 45,000 रुपये।”'
  ],
  'kn-IN': [
    '“ನಾನು ವಿಧವೆ, ವಯಸ್ಸು 62, 1 ಎಕರೆ ಭೂಮಿ, 2 ಮಕ್ಕಳು, ಕರ್ನಾಟಕ.”',
    '“ರೈತ ಕುಟುಂಬ, ವಾರ್ಷಿಕ ಆದಾಯ 45,000 ರೂ., ಬ್ಯಾಂಕ್ ಖಾತೆ ಇದೆ.”',
    '“ಮಗು ಸರ್ಕಾರಿ ಶಾಲೆಯಲ್ಲಿ ಓದುತ್ತಿದೆ, ಪಡಿತರ ಮತ್ತು ವಿದ್ಯಾರ್ಥಿವೇತನ ಬೇಕು.”'
  ]
};

export default function TalkScreen() {
  const { state, dispatch } = useAppStore();
  const [liveText, setLiveText] = useState('');
  const [checkedRows, setCheckedRows] = useState<Record<string, boolean>>({});

  const factRows = buildFactRows(state.profile, state.language);
  const hasFacts = factRows.length > 0;
  const awaitingYesNo = state.pendingConfirmKeys.length > 0 && hasFacts;

  const missingQuestion = state.reaskingField
    ? getQuestionForField(state.reaskingField)
    : hasFacts && !awaitingYesNo
      ? getNextMissingQuestion(state.profile)
      : null;

  const saathiPrompt = awaitingYesNo
    ? t(UI_STRINGS.didIUnderstand, state.language)
    : missingQuestion
      ? missingQuestion.prompt[state.language]
      : hasFacts
        ? state.language === 'hi-IN'
          ? 'बहुत बढ़िया! अपनी योजनाएं देखने के लिए हरा बटन दबाएं या "आगे बढ़ो" बोलें।'
          : state.language === 'kn-IN'
            ? 'ತುಂಬಾ ಒಳ್ಳೆಯದು! ನಿಮ್ಮ ಯೋಜನೆಗಳನ್ನು ನೋಡಲು ಹಸಿರು ಬಟನ್ ಒತ್ತಿ ಅಥವಾ "ಮುಂದೆ" ಹೇಳಿ.'
            : 'Thank you! Tap See my schemes or say "Next" to continue.'
        : state.saathiMessage || t(UI_STRINGS.talkStarterPrompt, state.language);

  function speakPrompt(msg: string) {
    dispatch({ type: 'SET_SAATHI_MESSAGE', message: msg });
    speakText({
      text: msg,
      language: state.language,
      muted: state.muted,
      voiceName: state.voiceName,
      preset: state.voicePreset,
      voicePack: state.voicePack,
      onMissingVoice: () => dispatch({ type: 'MARK_VOICE_NOTIFIED', language: state.language })
    });
  }

  function markAllRowsChecked() {
    const next: Record<string, boolean> = {};
    for (const r of factRows) next[r.id] = true;
    setCheckedRows(next);
  }

  function handleYesConfirmAndAdvance(goToSchemesNow = false) {
    markAllRowsChecked();
    dispatch({ type: 'CONFIRM_PENDING_FACTS' });
    const nextQ = getNextMissingQuestion(state.profile);
    if (goToSchemesNow || !nextQ) {
      dispatch({ type: 'NAVIGATE', screen: 'schemes' });
      return;
    }
    speakPrompt(nextQ.prompt[state.language]);
  }

  function handleWrongField(field: FollowUpField) {
    setCheckedRows((prev) => ({ ...prev, [field]: false }));
    dispatch({ type: 'REJECT_FIELD', field });
    const q = getQuestionForField(field);
    speakPrompt(q.prompt[state.language]);
  }

  function handleSpeechOrText(rawText: string, confidence: number) {
    const trimmed = rawText.trim();
    setLiveText('');
    if (!trimmed || confidence < 0.25) {
      dispatch({ type: 'RECORD_SPEECH_FAILURE' });
      speakPrompt(t(UI_STRINGS.couldNotHear, state.language));
      return;
    }

    dispatch({ type: 'SET_TRANSCRIPT', transcript: trimmed });

    // Voice command check: Yes / Right / Next / Move next / See schemes
    const navCmd = parseVoiceNavCommand(trimmed);
    if (navCmd === 'confirm_next' && hasFacts) {
      handleYesConfirmAndAdvance(true);
      return;
    }
    if (navCmd === 'next' && hasFacts) {
      handleYesConfirmAndAdvance(true);
      return;
    }
    if (awaitingYesNo) {
      if (navCmd === 'yes') {
        // When checking "Did I understand?", confirming Yes asks next question OR moves to Schemes if ready
        handleYesConfirmAndAdvance(false);
        return;
      }
      if (navCmd === 'no') {
        const lastKey = state.pendingConfirmKeys[
          state.pendingConfirmKeys.length - 1
        ] as FollowUpField;
        handleWrongField(lastKey || 'age');
        return;
      }
    } else if (navCmd === 'yes' && hasFacts) {
      // If facts are already confirmed (or user already reviewed Snapshot) and says "Yes" / "Right" again -> move to next screen!
      handleYesConfirmAndAdvance(true);
      return;
    }

    const scan = parseTranscriptToProfile(trimmed);
    if (scan.scamKeywordTriggered) {
      dispatch({ type: 'TRIGGER_SCAM_ALERT', visible: true });
      speakPrompt(t(UI_STRINGS.scamShieldWarn, state.language));
      return;
    }

    const targetField = state.reaskingField || missingQuestion?.field;
    if (targetField) {
      const patch = applyFieldSpecificAnswer(targetField, trimmed);
      if (Object.keys(patch).length > 0) {
        const keys = Object.keys(patch) as (keyof CommonProfile)[];
        dispatch({ type: 'MERGE_PROFILE', patch, requireConfirmKeys: keys });
        speakPrompt(t(UI_STRINGS.didIUnderstand, state.language));
        return;
      }
    }

    if (Object.keys(scan.profile).length === 0) {
      dispatch({ type: 'RECORD_SPEECH_FAILURE' });
      speakPrompt(t(UI_STRINGS.couldNotHear, state.language));
      return;
    }

    const keys = Object.keys(scan.profile) as (keyof CommonProfile)[];
    dispatch({ type: 'MERGE_PROFILE', patch: scan.profile, requireConfirmKeys: keys });
    speakPrompt(t(UI_STRINGS.didIUnderstand, state.language));
  }

  const activePackLabel =
    VOICE_PACKS.find((p) => p.id === (state.voicePack || 'saathi_warm'))?.label || 'Saathi Warm';

  return (
    <section aria-label="Talk to Saathi" className="flex-1 flex flex-col gap-5 pb-8">
      {/* Balanced Two-Zone Desktop Conversation Stage */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.08fr_0.92fr] gap-5 lg:gap-6 items-start">
        {/* Left Zone: Saathi Guide + Voice Orb + State & Voice Pack Controls */}
        <div className="space-y-4 min-w-0">
          <SaathiAvatar message={saathiPrompt} />

          {state.micUnavailable && (
            <div className="rounded-2xl bg-[var(--warn-soft)] border border-amber-400 px-4 py-3 text-base font-bold text-[var(--warn-text)]">
              {t(UI_STRINGS.micUnavailable, state.language)}
            </div>
          )}

          {(liveText || state.transcript) && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="card-elevated rounded-3xl px-5 py-4 border-l-4 border-l-[var(--civic)]"
            >
              <p className="text-xs font-extrabold uppercase tracking-wider text-[var(--civic)] mb-1">
                {state.language === 'hi-IN'
                  ? 'आपने कहा'
                  : state.language === 'kn-IN'
                    ? 'ನೀವು ಹೇಳಿದ್ದು'
                    : 'Heard transcript'}
              </p>
              <p className="text-xl sm:text-2xl font-bold text-[var(--text)] leading-snug">
                “{liveText || state.transcript}”
              </p>
            </motion.div>
          )}

          <div className="card-elevated rounded-3xl p-4 sm:p-5 space-y-4">
            <TapToSpeakOrb
              onInterim={setLiveText}
              onResult={handleSpeechOrText}
              forceShowKeyboard={state.forceTapMode}
              sampleText={
                missingQuestion
                  ? missingQuestion.sampleUtterance[state.language]
                  : !hasFacts
                    ? SAMPLE_BY_LANG[state.language]
                    : undefined
              }
            />

            {missingQuestion && !awaitingYesNo && (
              <div className="flex flex-wrap gap-2.5 justify-center pt-1">
                {missingQuestion.options.map((opt) => (
                  <button
                    key={opt.label['en-IN']}
                    type="button"
                    onClick={() => {
                      dispatch({ type: 'MERGE_PROFILE', patch: opt.patch, requireConfirmKeys: [] });
                      const nextProfile = { ...state.profile, ...opt.patch };
                      const nextQ = getNextMissingQuestion(nextProfile);
                      if (nextQ) speakPrompt(nextQ.prompt[state.language]);
                    }}
                    className="min-h-[54px] rounded-2xl bg-[var(--surface-elevated)] hover:border-[var(--accent)] border-2 border-[var(--border)] px-5 py-2.5 text-base sm:text-lg font-extrabold text-[var(--text)] shadow-2xs"
                  >
                    {opt.label[state.language]}
                  </button>
                ))}
              </div>
            )}

            {/* Quick State Schemes Selector + Voice Pack Badge */}
            <div className="pt-3 border-t border-[var(--border)] space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-extrabold uppercase tracking-wider text-[var(--civic)] inline-flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    {state.language === 'hi-IN'
                      ? 'राज्य योजनाएं (KA / MH / TN / MP)'
                      : state.language === 'kn-IN'
                        ? 'ರಾಜ್ಯ ಯೋಜನೆಗಳು (KA / MH / TN / MP)'
                        : 'State Schemes (KA / MH / TN / MP)'}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => dispatch({ type: 'OPEN_SUBSCREEN', screen: 'settings' })}
                  className="min-h-[36px] rounded-full bg-[var(--civic-soft)] text-[var(--civic-soft-text)] px-3 py-1 text-xs font-extrabold inline-flex items-center gap-1.5"
                >
                  <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    {state.language === 'hi-IN'
                      ? `आवाज़: ${activePackLabel}`
                      : state.language === 'kn-IN'
                        ? `ಧ್ವನಿ: ${activePackLabel}`
                        : `Voice: ${activePackLabel}`}
                  </span>
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {STATE_QUICK_CHOICES.map((st) => {
                  const selected = (state.profile.state || undefined) === st.value;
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
                      className={`min-h-[40px] rounded-full px-3 py-1 text-xs sm:text-sm font-extrabold border transition ${
                        selected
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
          </div>
        </div>

        {/* Right Zone: Live Household Snapshot ("Did I understand?" with Per-Row Right/No Check) */}
        <div className="space-y-4 min-w-0">
          {hasFacts ? (
            <div className="card-elevated rounded-3xl p-4 sm:p-5 space-y-4">
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--border)]">
                <div>
                  <p className="text-xs font-extrabold uppercase tracking-wider text-[var(--civic)]">
                    {state.language === 'hi-IN'
                      ? 'परिवार विवरण'
                      : state.language === 'kn-IN'
                        ? 'ಕುಟುಂಬದ ವಿವರ'
                        : 'Household Snapshot'}
                  </p>
                  <h2 className="text-xl font-extrabold text-[var(--text)]">
                    {t(UI_STRINGS.didIUnderstand, state.language)}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => dispatch({ type: 'UNDO_PROFILE' })}
                  disabled={state.profileHistory.length === 0}
                  className="inline-flex items-center gap-1.5 rounded-2xl bg-[var(--surface-soft)] hover:border-[var(--accent)] border border-[var(--border)] disabled:opacity-40 px-3.5 py-2 text-sm font-bold text-[var(--text)] min-h-[48px] shrink-0"
                >
                  <RotateCcw className="w-4 h-4" aria-hidden="true" />
                  <span>{t(UI_STRINGS.undo, state.language)}</span>
                </button>
              </div>

              <p className="text-xs sm:text-sm font-bold text-[var(--text-muted)] bg-[var(--surface-soft)] rounded-2xl px-3.5 py-2">
                {state.language === 'hi-IN'
                  ? 'हर लाइन पर सही (✓) या गलत (✗) जांचें। सही होने पर "हाँ" या "आगे बढ़ो" बोलें।'
                  : state.language === 'kn-IN'
                    ? 'ಪ್ರತಿ ಸಾಲಿನಲ್ಲಿ ಸರಿ (✓) ಅಥವಾ ತಪ್ಪು (✗) ಪರಿಶೀಲಿಸಿ. ಸರಿಯಿದ್ದರೆ "ಹೌದು" ಅಥವಾ "ಮುಂದೆ" ಹೇಳಿ.'
                    : 'Check each line below. Say "Yes" to confirm, or say "Next" to move to Schemes.'}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2.5">
                {factRows.map((row, idx) => {
                  const isPending = state.pendingConfirmKeys.includes(row.profileKey);
                  const isRowRight = checkedRows[row.id] || (!isPending && hasFacts);

                  return (
                    <motion.div
                      key={row.id}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.16, delay: Math.min(idx * 0.03, 0.2) }}
                      className={`rounded-2xl border p-3.5 flex items-center justify-between gap-2.5 transition-colors ${
                        isRowRight
                          ? 'bg-[var(--success-soft)]/55 border-[var(--success)]/60'
                          : 'bg-[var(--surface-elevated)] border-[var(--border)]'
                      }`}
                    >
                      <div className="min-w-0">
                        <span className="text-xs font-extrabold uppercase tracking-wide text-[var(--text-muted)] block">
                          {row.label[state.language]}
                        </span>
                        <span className="text-xl font-extrabold text-[var(--text)] tabular-nums">
                          {row.value}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            setCheckedRows((prev) => ({
                              ...prev,
                              [row.id]: !isRowRight
                            }))
                          }
                          aria-label={`Mark ${row.label[state.language]} right`}
                          className={`min-h-[48px] rounded-2xl px-3 py-2 font-extrabold text-sm inline-flex items-center gap-1 border ${
                            isRowRight
                              ? 'bg-[var(--success)] text-white border-[var(--success)]'
                              : 'bg-[var(--success-soft)] text-[var(--success-text)] border-[var(--success)]/40'
                          }`}
                        >
                          <Check className="w-4 h-4" aria-hidden="true" />
                          <span>{t(UI_STRINGS.yes, state.language)}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            if (row.followUpField) {
                              handleWrongField(row.followUpField);
                            } else {
                              setCheckedRows((prev) => ({ ...prev, [row.id]: false }));
                              dispatch({
                                type: 'MERGE_PROFILE',
                                patch: { [row.profileKey]: undefined },
                                requireConfirmKeys: []
                              });
                            }
                          }}
                          aria-label={`Fix ${row.label[state.language]}`}
                          className="min-h-[48px] rounded-2xl bg-[var(--danger-soft)] border border-red-300 text-[var(--danger-text)] px-3 py-2 font-extrabold text-sm inline-flex items-center gap-1"
                        >
                          <X className="w-4 h-4" aria-hidden="true" />
                          <span>{t(UI_STRINGS.no, state.language)}</span>
                        </button>
                      </div>
                    </motion.div>
                  );
                })}
              </div>

              {awaitingYesNo && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => handleYesConfirmAndAdvance(true)}
                    className="min-h-[60px] rounded-2xl bg-[var(--success)] text-white font-extrabold text-lg inline-flex items-center justify-center gap-2 shadow-sm px-4"
                  >
                    <Check className="w-5 h-5" aria-hidden="true" />
                    <span>
                      {state.language === 'hi-IN'
                        ? 'हाँ, आगे बढ़ें →'
                        : state.language === 'kn-IN'
                          ? 'ಹೌದು, ಮುಂದೆ ಹೋಗಿ →'
                          : 'Yes, see schemes →'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const lastKey = state.pendingConfirmKeys[
                        state.pendingConfirmKeys.length - 1
                      ] as FollowUpField;
                      handleWrongField(lastKey || 'age');
                    }}
                    className="min-h-[60px] rounded-2xl bg-[var(--danger)] text-white font-extrabold text-lg inline-flex items-center justify-center gap-2 shadow-sm px-4"
                  >
                    <X className="w-5 h-5" aria-hidden="true" />
                    <span>{t(UI_STRINGS.no, state.language)}</span>
                  </button>
                </div>
              )}

              {!awaitingYesNo && (
                <button
                  type="button"
                  onClick={() => dispatch({ type: 'NAVIGATE', screen: 'schemes' })}
                  className="w-full min-h-[64px] rounded-2xl bg-[var(--success)] hover:opacity-95 text-white px-6 py-4 font-extrabold text-xl flex items-center justify-center gap-3 shadow-md"
                >
                  <span>{t(UI_STRINGS.seeMySchemes, state.language)}</span>
                  <ArrowRight className="w-6 h-6 shrink-0" aria-hidden="true" />
                </button>
              )}
            </div>
          ) : (
            <div className="card-elevated rounded-3xl p-5 space-y-4">
              <div className="flex items-center gap-2.5 text-[var(--civic)]">
                <MessageSquareQuote className="w-5 h-5 shrink-0" aria-hidden="true" />
                <h2 className="text-lg font-extrabold text-[var(--text)]">
                  {state.language === 'hi-IN'
                    ? 'आप इस तरह बोल सकती हैं'
                    : state.language === 'kn-IN'
                      ? 'ನೀವು ಈ ರೀತಿ ಮಾತನಾಡಬಹುದು'
                      : 'Things you can tell Saathi'}
                </h2>
              </div>

              <div className="space-y-2.5">
                {EXAMPLE_PHRASES[state.language].map((phrase, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleSpeechOrText(phrase.replace(/[“”]/g, ''), 0.95)}
                    className="interactive-card w-full text-left rounded-2xl bg-[var(--surface-elevated)] border border-[var(--border)] hover:border-[var(--accent)] px-4 py-3 text-base font-bold text-[var(--text)] flex items-start gap-2.5 min-h-[52px]"
                  >
                    <Sparkles className="w-4 h-4 text-[var(--accent)] shrink-0 mt-1" aria-hidden="true" />
                    <span>{phrase}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

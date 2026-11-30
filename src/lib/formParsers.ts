import rawForms from '../data/forms.json';
import { DOC_TYPE_LABELS } from '../i18n/strings';
import type {
  CommonProfile,
  DocumentEntry,
  DocumentType,
  FormFieldDef,
  LanguageCode,
  MatchedScheme,
  ReadinessColor,
  SchemeFormSchema,
  SchemeReadiness
} from '../types';
import { checkDocumentsAgainstSchemes } from './matching';
import { maskIdNumber } from './masking';
import { extractCleanName, normalizeDigitsAndText } from './parser';

export const SCHEME_FORMS: SchemeFormSchema[] = rawForms as SchemeFormSchema[];

export function getFormSchemaForScheme(schemeId: string): SchemeFormSchema | undefined {
  return SCHEME_FORMS.find((f) => f.scheme_id === schemeId);
}

/**
 * Parse spoken Yes/No across English, Hindi (Roman & Devanagari), and Kannada (Roman & Kannada script).
 */
export function parseSpokenYesNo(raw: string): 'yes' | 'no' | null {
  const norm = normalizeDigitsAndText(raw).toLowerCase();
  if (!norm) return null;

  const yesPattern =
    /\b(yes|yeah|yep|yup|ok|okay|correct|right|true|haan|han|ha|ji|sahi|theek|thik|bilkul|houdu|howdu|sari|ide|hauthu)\b|हाँ|हा|जी|सही|ठीक|ಹೌದು|ಸರಿ/i;
  const noPattern =
    /\b(no|nope|nah|wrong|incorrect|false|nahi|nahin|na|galat|illa|tappu|beda)\b|नहीं|नही|गलत|ಇಲ್ಲ|ತಪ್ಪು|ಬೇಡ/i;

  const hasYes = yesPattern.test(norm);
  const hasNo = noPattern.test(norm);
  if (hasYes && !hasNo) return 'yes';
  if (hasNo && !hasYes) return 'no';
  return null;
}

/**
 * Parse spoken step navigation commands ("next", "yes move to next", "see schemes", "agla", "mundhe").
 */
export function parseVoiceNavCommand(raw: string): 'confirm_next' | 'next' | 'yes' | 'no' | null {
  const norm = normalizeDigitsAndText(raw).toLowerCase();
  if (!norm) return null;

  const hasNextCmd =
    /\b(next|continue|proceed|move\s*on|go\s*next|move\s*next|see\s*schemes|show\s*schemes|schemes|aage|agla|chalo|mundhe|munde|hogona)\b|अगला|आगे|योजना|ಮುಂದೆ|ಯೋಜನೆ/i.test(
      norm
    );
  const yn = parseSpokenYesNo(norm);

  if (yn === 'yes' && hasNextCmd) return 'confirm_next';
  if (hasNextCmd) return 'next';
  return yn;
}

const MONTHS: Record<string, string> = {
  jan: '01',
  january: '01',
  जनवरी: '01',
  feb: '02',
  february: '02',
  फरवरी: '02',
  mar: '03',
  march: '03',
  मार्च: '03',
  apr: '04',
  april: '04',
  अप्रैल: '04',
  may: '05',
  मई: '05',
  jun: '06',
  june: '06',
  जून: '06',
  jul: '07',
  july: '07',
  जुलाई: '07',
  aug: '08',
  august: '08',
  अगस्त: '08',
  sep: '09',
  sept: '09',
  september: '09',
  सितंबर: '09',
  oct: '10',
  october: '10',
  अक्टूबर: '10',
  nov: '11',
  november: '11',
  नवंबर: '11',
  dec: '12',
  december: '12',
  दिसंबर: '12'
};

export function parseDateInput(raw: string): string | null {
  const text = normalizeDigitsAndText(raw);
  if (!text) return null;

  // ISO YYYY-MM-DD
  const iso = text.match(/\b((?:19|20)\d{2})-(\d{1,2})-(\d{1,2})\b/);
  if (iso) {
    return `${iso[1]}-${iso[2].padStart(2, '0')}-${iso[3].padStart(2, '0')}`;
  }

  // DD/MM/YYYY or DD-MM-YYYY
  const dmy = text.match(/\b(\d{1,2})[/-](\d{1,2})[/-]((?:19|20)\d{2})\b/);
  if (dmy) {
    return `${dmy[3]}-${dmy[2].padStart(2, '0')}-${dmy[1].padStart(2, '0')}`;
  }

  // Spoken "15 March 1962" or "March 15, 1962"
  const monthNames = Object.keys(MONTHS).join('|');
  const dayFirst = text.match(
    new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+(${monthNames})[,\\s]+((?:19|20)\\d{2})\\b`, 'i')
  );
  if (dayFirst) {
    const mm = MONTHS[dayFirst[2].toLowerCase()];
    return `${dayFirst[3]}-${mm}-${dayFirst[1].padStart(2, '0')}`;
  }

  const monthFirst = text.match(
    new RegExp(`\\b(${monthNames})\\s+(\\d{1,2})(?:st|nd|rd|th)?[,\\s]+((?:19|20)\\d{2})\\b`, 'i')
  );
  if (monthFirst) {
    const mm = MONTHS[monthFirst[1].toLowerCase()];
    return `${monthFirst[3]}-${mm}-${monthFirst[2].padStart(2, '0')}`;
  }

  // Year only fallback
  const yr = text.match(/\b((?:19|20)\d{2})\b/);
  if (yr) return yr[1];

  return null;
}

export function parsePhoneInput(raw: string): string | null {
  const digits = normalizeDigitsAndText(raw).replace(/\D/g, '');
  if (digits.length === 10) return digits;
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) return digits.slice(1);
  return null;
}

export function parseSpelledLetters(raw: string): string {
  const withoutPromptEcho = normalizeDigitsAndText(raw)
    .replace(
      /\b(?:say\s+the\s+letters\s+of|full\s+name|home\s+address|one\s+by\s+one|my\s+full\s+name\s+is|my\s+name\s+is)\b/gi,
      ' '
    )
    .trim();
  const cleaned = withoutPromptEcho.replace(/[^a-zA-Z\s]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!cleaned) return '';
  const tokens = cleaned.split(/\s+/);
  // If user spoke single letters ("L A K S H M I"), join without spaces; otherwise clean title case
  if (tokens.every((t) => t.length === 1)) {
    return tokens.join('').toUpperCase();
  }
  return tokens
    .map((w) => (/^[a-zA-Z][a-zA-Z'.-]*$/.test(w) ? w[0].toUpperCase() + w.slice(1).toLowerCase() : w))
    .join(' ');
}

/**
 * Parse a spoken/typed answer for any specific form field into a CommonProfile patch.
 */
export function parseFormFieldValue(
  field: FormFieldDef,
  rawInput: string
): { value: string | number | null; error?: string } {
  const text = normalizeDigitsAndText(rawInput);
  if (!text) return { value: null, error: 'Empty input' };

  if (field.type === 'number') {
    const m = text.match(/\d+(?:\.\d+)?/);
    if (!m) return { value: null, error: 'Please say or type a number' };
    return { value: Number(m[0]) };
  }

  if (field.type === 'date') {
    const parsed = parseDateInput(text);
    if (!parsed) return { value: null, error: 'Please say day, month and year (e.g., 15 March 1962)' };
    return { value: parsed };
  }

  if (field.type === 'phone') {
    const phone = parsePhoneInput(text);
    if (!phone) return { value: null, error: 'Please enter a 10-digit mobile number' };
    return { value: phone };
  }

  if (field.type === 'sensitive') {
    const compact = text.replace(/\s+/g, '');
    if (field.shared_key === 'aadhaarNumber') {
      const digits = compact.replace(/\D/g, '');
      if (digits.length !== 12) {
        return { value: null, error: 'Aadhaar needs 12 digits (or scan your ID card)' };
      }
      return { value: digits };
    }
    if (field.shared_key === 'bankIfsc') {
      const upper = compact.toUpperCase();
      if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(upper)) {
        return { value: null, error: 'IFSC looks like SBIN0001234 (11 characters)' };
      }
      return { value: upper };
    }
    return { value: compact };
  }

  if (field.type === 'choice' && field.choices?.length) {
    const lower = text.toLowerCase();
    const matched = field.choices.find(
      (c) =>
        c.value.toLowerCase() === lower ||
        lower.includes(c.value.toLowerCase()) ||
        Object.values(c.label).some((lbl) => lbl.toLowerCase() === lower)
    );
    return { value: matched ? matched.value : text };
  }

  if (field.shared_key === 'fullName') {
    const extracted = extractCleanName(text);
    if (extracted) return { value: extracted };
    const cleanBare = text.replace(/[,.;।?!]+$/g, '').trim();
    if (!cleanBare) return { value: null, error: 'Please say or type your name' };
    const titled = cleanBare
      .split(/\s+/)
      .map((w) => (/^[a-zA-Z][a-zA-Z'.-]*$/.test(w) ? w[0].toUpperCase() + w.slice(1).toLowerCase() : w))
      .join(' ');
    return { value: titled };
  }

  return { value: text };
}

export function formatFieldDisplayValue(field: FormFieldDef, profile: CommonProfile): string {
  const raw = profile[field.shared_key];
  if (raw === undefined || raw === null || raw === '') return '';
  const str = String(raw);
  if (field.sensitive) {
    return maskIdNumber(str);
  }
  return str;
}

/**
 * Find every matched scheme form that uses the same `shared_key` so UI can show live propagation.
 */
export function getSchemesSharingKey(
  sharedKey: keyof CommonProfile,
  matchedSchemeIds: string[]
): string[] {
  return SCHEME_FORMS.filter(
    (form) =>
      matchedSchemeIds.includes(form.scheme_id) &&
      form.sections.some((s) => s.fields.some((f) => f.shared_key === sharedKey))
  ).map((f) => f.scheme_id);
}

/**
 * Compute readiness ring (green / amber / red) and plain-language reasons per scheme form.
 */
export function computeSchemeReadiness(
  matchedSchemes: MatchedScheme[],
  profile: CommonProfile,
  documents: Record<DocumentType, DocumentEntry>,
  lang: LanguageCode = 'en-IN'
): SchemeReadiness[] {
  const docSummary = checkDocumentsAgainstSchemes(documents, matchedSchemes, lang);

  return matchedSchemes.map((match) => {
    const form = getFormSchemaForScheme(match.scheme.id);
    const allFields = form ? form.sections.flatMap((s) => s.fields) : [];
    const requiredFields = allFields.filter((f) => f.required);

    const missingFieldLabels: string[] = [];
    let filledRequired = 0;

    for (const f of requiredFields) {
      const val = profile[f.shared_key];
      const hasVal = val !== undefined && val !== null && String(val).trim() !== '';
      if (hasVal) {
        filledRequired += 1;
      } else {
        missingFieldLabels.push(f.label[lang] || f.label['en-IN']);
      }
    }

    const reqDocTypes = new Set(match.scheme.required_documents);
    const relevantDocIssues = docSummary.issues.filter((issue) => {
      if (reqDocTypes.has(issue.field as DocumentType)) return true;
      return issue.code === 'name_mismatch' && match.scheme.required_documents.length > 0;
    });

    const missingDocsCount = relevantDocIssues.filter((i) => i.code === 'missing_document').length;
    const hasHardDocError = relevantDocIssues.some((i) => i.severity === 'error');

    const totalChecks = Math.max(1, requiredFields.length + match.scheme.required_documents.length);
    const completedDocs = Math.max(0, match.scheme.required_documents.length - missingDocsCount);
    const percent = Math.round(((filledRequired + completedDocs) / totalChecks) * 100);

    let color: ReadinessColor = 'green';
    if (hasHardDocError || missingDocsCount > 0 || percent < 50) {
      color = 'red';
    } else if (missingFieldLabels.length > 0 || match.uncertain.length > 0 || relevantDocIssues.length > 0) {
      color = 'amber';
    }

    const reasons: string[] = [];
    for (const issue of relevantDocIssues) {
      reasons.push(issue.message);
    }
    if (missingFieldLabels.length > 0) {
      reasons.push(
        lang === 'hi-IN'
          ? `ये जानकारी भरना बाकी है: ${missingFieldLabels.join(', ')}`
          : lang === 'kn-IN'
            ? `ಈ ವಿವರಗಳನ್ನು ಭರ್ತಿ ಮಾಡಬೇಕು: ${missingFieldLabels.join(', ')}`
            : `Still needed on form: ${missingFieldLabels.join(', ')}`
      );
    }
    for (const u of match.uncertain) {
      reasons.push(u[lang] || u['en-IN']);
    }
    if (reasons.length === 0) {
      const docList = match.scheme.required_documents
        .map((d) => DOC_TYPE_LABELS[d][lang])
        .join(', ');
      reasons.push(
        lang === 'hi-IN'
          ? `फ़ॉर्म और कागज़ तैयार हैं (${docList})।`
          : lang === 'kn-IN'
            ? `ಅರ್ಜಿ ಮತ್ತು ದಾಖಲೆಗಳು ಸಿದ್ಧವಾಗಿವೆ (${docList}).`
            : `Form and required papers look ready (${docList}).`
      );
    }

    return {
      schemeId: match.scheme.id,
      percent,
      color,
      filledRequired,
      totalRequired: requiredFields.length,
      missingFieldLabels,
      docIssues: relevantDocIssues,
      reasons
    };
  });
}

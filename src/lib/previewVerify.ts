import type {
  CommonProfile,
  DocumentEntry,
  DocumentType,
  LanguageCode,
  OCRFieldConflict,
  SchemeFormSchema,
  VerifyCounts,
  VerifyStatus
} from '../types';
import { compareDocumentNames } from './matching';
import { formatFieldDisplayValue } from './formParsers';
import { parseDateInput } from './formParsers';

/**
 * Compute counts of accepted ("right"), flagged ("wrong"), and empty/unchecked fields on a form,
 * and whether Take-with-me is unlocked.
 *
 * Optimistic verification: when `profile` is passed, any filled field that is not flagged `'wrong'`
 * counts as accepted without forcing the user to tap "Right" on every single row.
 */
export function computeVerifyCounts(
  form: SchemeFormSchema,
  verifiedFields: Record<string, VerifyStatus>,
  hasRedDocIssue: boolean,
  profile?: CommonProfile
): VerifyCounts {
  const allFields = form.sections.flatMap((s) => s.fields);
  let rightCount = 0;
  let wrongCount = 0;
  let uncheckedCount = 0;

  const isFieldAccepted = (field: SchemeFormSchema['sections'][number]['fields'][number]) => {
    const st = verifiedFields[field.id] || 'unchecked';
    if (st === 'wrong') return false;
    if (st === 'right') return true;
    if (!profile) return false;
    return formatFieldDisplayValue(field, profile).trim().length > 0;
  };

  for (const field of allFields) {
    const st = verifiedFields[field.id] || 'unchecked';
    if (st === 'wrong') wrongCount += 1;
    else if (isFieldAccepted(field)) rightCount += 1;
    else uncheckedCount += 1;
  }

  const requiredFields = allFields.filter((f) => f.required);
  const allRequiredAccepted = requiredFields.every((f) => isFieldAccepted(f));

  return {
    total: allFields.length,
    rightCount,
    wrongCount,
    uncheckedCount,
    unlocked: allRequiredAccepted && wrongCount === 0 && !hasRedDocIssue
  };
}

/**
 * Detect fields where a scanned/loaded document's OCR value disagrees with the spoken/profile value.
 */
export function detectOCRFieldConflicts(
  form: SchemeFormSchema,
  profile: CommonProfile,
  documents: Record<DocumentType, DocumentEntry>
): OCRFieldConflict[] {
  const conflicts: OCRFieldConflict[] = [];

  for (const section of form.sections) {
    for (const field of section.fields) {
      const spokenRaw = profile[field.shared_key];
      if (spokenRaw === undefined || spokenRaw === null || String(spokenRaw).trim() === '') {
        continue;
      }
      const docType: DocumentType = field.source_doc || 'aadhaar';
      const doc = documents[docType];
      if (!doc?.present) continue;

      const spokenStr = String(spokenRaw).trim();

      if (field.shared_key === 'fullName' && doc.holderName.trim()) {
        const cmp = compareDocumentNames(spokenStr, doc.holderName);
        if (!cmp.matches) {
          conflicts.push({
            fieldId: field.id,
            sharedKey: field.shared_key,
            spokenValue: spokenStr,
            ocrValue: doc.holderName,
            docType
          });
        }
      }

      if (field.shared_key === 'dob' && doc.dob.trim()) {
        const normSpoken = parseDateInput(spokenStr) || spokenStr;
        const normDoc = parseDateInput(doc.dob) || doc.dob;
        if (normSpoken !== normDoc) {
          conflicts.push({
            fieldId: field.id,
            sharedKey: field.shared_key,
            spokenValue: spokenStr,
            ocrValue: doc.dob,
            docType
          });
        }
      }

      if (field.shared_key === 'address' && doc.address.trim()) {
        const aTokens = new Set(spokenStr.toLowerCase().split(/\W+/).filter((t) => t.length >= 3));
        const bTokens = doc.address.toLowerCase().split(/\W+/).filter((t) => t.length >= 3);
        const overlap = bTokens.some((t) => aTokens.has(t));
        if (aTokens.size > 0 && bTokens.length > 0 && !overlap) {
          conflicts.push({
            fieldId: field.id,
            sharedKey: field.shared_key,
            spokenValue: spokenStr,
            ocrValue: doc.address,
            docType
          });
        }
      }
    }
  }

  return conflicts;
}

export function buildFieldReadAloudText(
  label: string,
  profile: CommonProfile,
  field: SchemeFormSchema['sections'][number]['fields'][number],
  lang: LanguageCode
): string {
  const val = formatFieldDisplayValue(field, profile);
  if (!val) {
    return lang === 'hi-IN'
      ? `${label}: अभी खाली है।`
      : lang === 'kn-IN'
        ? `${label}: ಇನ್ನೂ ಖಾಲಿ ಇದೆ.`
        : `${label}: not filled yet.`;
  }
  return `${label}: ${val}.`;
}

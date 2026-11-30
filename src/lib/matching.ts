import { DOC_TYPE_LABELS } from '../i18n/strings';
import type {
  DocumentCheckSummary,
  DocumentEntry,
  DocumentIssue,
  DocumentType,
  LanguageCode,
  MatchedScheme
} from '../types';

const TRANSLITERATION_REPLACEMENTS: Array<[RegExp, string]> = [
  [/\blaxmi\b/g, 'lakshmi'],
  [/\bmohd\.?\b/g, 'mohammed'],
  [/\bmuhammad\b/g, 'mohammed'],
  [/\bmd\.?\b/g, 'mohammed'],
  [/\bsarma\b/g, 'sharma'],
  [/\bdebi\b/g, 'devi'],
  [/\bsmt\.?\b/g, ''],
  [/\bshri\b/g, ''],
  [/\bmr\.?\b/g, ''],
  [/\bmrs\.?\b/g, '']
];

export function normalizeIndianName(rawName: string): {
  full: string;
  coreTokens: string[];
  sortedCore: string;
  initials: string[];
} {
  let cleaned = rawName.toLowerCase().replace(/[^a-z\s]/g, ' ').replace(/\s+/g, ' ').trim();
  for (const [pattern, replacement] of TRANSLITERATION_REPLACEMENTS) {
    cleaned = cleaned.replace(pattern, replacement);
  }
  cleaned = cleaned.replace(/\s+/g, ' ').trim();

  const tokens = cleaned ? cleaned.split(' ') : [];
  const initials = tokens.filter((t) => t.length === 1).sort();
  const coreTokens = tokens.filter((t) => t.length > 1);
  const sortedCore = [...coreTokens].sort().join(' ');
  return { full: cleaned, coreTokens, sortedCore, initials };
}

export function levenshteinDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;

  const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  const curr = new Array<number>(b.length + 1);

  for (let i = 1; i <= a.length; i += 1) {
    curr[0] = i;
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(curr[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost);
    }
    for (let j = 0; j <= b.length; j += 1) {
      prev[j] = curr[j];
    }
  }
  return prev[b.length];
}

export interface NameComparison {
  matches: boolean;
  exactAfterNorm: boolean;
  editDistance: number;
  hasInitialDiff: boolean;
  transliterationOrOrderNote?: string;
}

export function compareDocumentNames(nameA: string, nameB: string): NameComparison {
  const normA = normalizeIndianName(nameA);
  const normB = normalizeIndianName(nameB);
  const editDistance = levenshteinDistance(normA.sortedCore, normB.sortedCore);
  const hasInitialDiff =
    normA.initials.join('') !== normB.initials.join('') ||
    normA.coreTokens.length !== normB.coreTokens.length;

  const rawNormA = nameA.toLowerCase().replace(/\s+/g, ' ').trim();
  const rawNormB = nameB.toLowerCase().replace(/\s+/g, ' ').trim();

  // Exact raw match
  if (rawNormA === rawNormB) {
    return {
      matches: true,
      exactAfterNorm: true,
      editDistance: 0,
      hasInitialDiff: false
    };
  }

  // Allow word-order match ("Lakshmi Devi" vs "Devi Lakshmi") & minor OCR typo (<= 1 char on long strings)
  // while catching extra initials ("Laxmi Devi K" vs "Lakshmi Devi") or distinct words ("Mohan" vs "Sohan").
  const maxLen = Math.max(normA.sortedCore.length, normB.sortedCore.length, 1);
  const similarity = 1 - editDistance / maxLen;
  const sameInitialLetters =
    normA.coreTokens.length === normB.coreTokens.length &&
    [...normA.coreTokens]
      .sort()
      .every((tok, idx) => tok[0] === [...normB.coreTokens].sort()[idx]?.[0]);

  const strictCoreMatch =
    !hasInitialDiff &&
    (editDistance === 0 || (editDistance <= 1 && similarity >= 0.85 && sameInitialLetters));

  return {
    matches: strictCoreMatch,
    exactAfterNorm: editDistance === 0 && !hasInitialDiff,
    editDistance,
    hasInitialDiff
  };
}

function extractBirthYear(dob: string): string | null {
  const match = dob.match(/\b(19\d{2}|20\d{2})\b/);
  return match ? match[1] : null;
}

function extractAddressTokens(address: string): Set<string> {
  const stop = new Set(['ward', 'village', 'taluk', 'old', 'colony', 'govt', 'school', 'sy', 'no']);
  const tokens = address
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 3 && !stop.has(t));
  return new Set(tokens);
}

/**
 * Deterministic pre-application document checker:
 * - Unreadable/blurry OCR photo warnings
 * - Missing required papers per matched scheme
 * - Fuzzy name comparison (word order, transliteration, initials, edit distance)
 * - DOB year conflicts and address conflicts
 */
export function checkDocumentsAgainstSchemes(
  documents: Record<DocumentType, DocumentEntry>,
  matchedSchemes: MatchedScheme[],
  lang: LanguageCode = 'en-IN'
): DocumentCheckSummary {
  const issues: DocumentIssue[] = [];
  const passedChecks: string[] = [];

  const requiredByScheme = new Map<DocumentType, string[]>();
  for (const m of matchedSchemes) {
    for (const docType of m.scheme.required_documents) {
      const list = requiredByScheme.get(docType) || [];
      list.push(m.scheme.name[lang] || m.scheme.name['en-IN']);
      requiredByScheme.set(docType, list);
    }
  }

  let readyCount = 0;
  const totalRequired = requiredByScheme.size;

  for (const [docType, affectedSchemes] of requiredByScheme.entries()) {
    const entry = documents[docType];
    const docName = DOC_TYPE_LABELS[docType]?.[lang] || entry?.label || docType;
    if (!entry || !entry.present) {
      issues.push({
        id: `missing-${docType}`,
        severity: 'error',
        code: 'missing_document',
        field: docType,
        title: `Missing ${docName}`,
        message: `Your ${docName} is missing. Without it, ${affectedSchemes.slice(0, 2).join(' & ')} may be rejected.`,
        fix: `Apply for or collect your ${docName} at your Gram Panchayat / CSC center before submitting.`,
        affectedSchemes
      });
    } else {
      readyCount += 1;
      if (entry.unreadableWarning) {
        issues.push({
          id: `unreadable-${docType}`,
          severity: 'warning',
          code: 'unreadable_doc',
          field: docType,
          title: `Photo of ${docName} was hard to read`,
          message: entry.unreadableWarning,
          fix: `Retake a clear, well-lit photo of your ${docName} or edit the extracted fields manually.`,
          affectedSchemes
        });
      }
    }
  }

  const anchor = documents.aadhaar;
  const relevantDocTypes = Array.from(requiredByScheme.keys());
  const docsToCompare = (relevantDocTypes.length
    ? relevantDocTypes
    : (Object.keys(documents) as DocumentType[])
  )
    .map((k) => documents[k])
    .filter(
      (d) => d && d.present && d.type !== 'aadhaar' && d.type !== 'school_bonafide' && d.holderName.trim()
    );

  if (anchor?.present && anchor.holderName.trim()) {
    const anchorYear = extractBirthYear(anchor.dob);
    const anchorAddr = extractAddressTokens(anchor.address);

    for (const doc of docsToCompare) {
      const docLabel = DOC_TYPE_LABELS[doc.type]?.[lang] || doc.label;
      const cmp = compareDocumentNames(anchor.holderName, doc.holderName);

      if (!cmp.matches) {
        issues.push({
          id: `name-${doc.type}`,
          severity: 'error',
          code: 'name_mismatch',
          field: doc.type,
          title: `Name mismatch on ${docLabel}`,
          message: `Your name is spelled differently on your ${docLabel} ("${doc.holderName}" vs Aadhaar "${anchor.holderName}"). Fix this first or your application may be rejected.`,
          fix: `Update your ${docLabel} or Aadhaar via e-KYC correction at CSC so both spell "${anchor.holderName}" identically.`,
          affectedSchemes: requiredByScheme.get(doc.type) || ['Matched welfare schemes']
        });
      }

      const docYear = extractBirthYear(doc.dob);
      if (anchorYear && docYear && Math.abs(Number(anchorYear) - Number(docYear)) >= 2) {
        issues.push({
          id: `dob-${doc.type}`,
          severity: 'warning',
          code: 'dob_conflict',
          field: doc.type,
          title: `Birth year mismatch on ${docLabel}`,
          message: `${docLabel} shows birth year ${docYear}, while Aadhaar shows ${anchorYear}.`,
          fix: `Carry age proof (birth/school certificate or voter ID) or correct the ${docLabel} birth year before applying.`,
          affectedSchemes: requiredByScheme.get(doc.type) || ['Matched welfare schemes']
        });
      }

      const docAddr = extractAddressTokens(doc.address);
      if (anchorAddr.size > 0 && docAddr.size > 0) {
        let overlap = 0;
        for (const tok of docAddr) {
          if (anchorAddr.has(tok)) overlap += 1;
        }
        if (overlap === 0) {
          issues.push({
            id: `addr-${doc.type}`,
            severity: 'warning',
            code: 'address_conflict',
            field: doc.type,
            title: `Address conflict on ${docLabel}`,
            message: `${docLabel} lists a different village/district ("${doc.address}") than Aadhaar ("${anchor.address}").`,
            fix: `Update address on ${docLabel} or attach a local Panchayat residence letter.`,
            affectedSchemes: requiredByScheme.get(doc.type) || ['Matched welfare schemes']
          });
        }
      }
    }
  }

  if (issues.length === 0 && totalRequired > 0) {
    passedChecks.push('All required documents are present.');
    passedChecks.push('Names, birth years, and addresses match Aadhaar.');
  } else if (readyCount > 0 && !issues.some((i) => i.code === 'name_mismatch')) {
    passedChecks.push('Names on available documents match Aadhaar.');
  }

  return {
    issues,
    passedChecks,
    readyCount,
    totalRequired
  };
}

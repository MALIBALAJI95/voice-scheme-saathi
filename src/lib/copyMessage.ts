import { DOC_TYPE_LABELS, UI_STRINGS } from '../i18n/strings';
import type {
  CommonProfile,
  DocumentEntry,
  DocumentType,
  LanguageCode,
  MatchedScheme,
  TrackedApplication
} from '../types';
import { maskIdNumber } from './masking';

export interface CopyMessageInput {
  language: LanguageCode;
  profile: CommonProfile;
  matchedSchemes: MatchedScheme[];
  requiredDocs: DocumentType[];
  documents: Record<DocumentType, DocumentEntry>;
  trackedApps: TrackedApplication[];
  saathiRef: string;
}

/**
 * Compose a concise, human-friendly summary for WhatsApp / SMS / Clipboard.
 * Uses "prepared" (never "submitted"), masks sensitive numbers, and marks the Saathi code
 * clearly as NOT a government application number.
 */
export function buildPreparedCopyMessage(input: CopyMessageInput): string {
  const { language: lang, profile, matchedSchemes, requiredDocs, documents, trackedApps, saathiRef } = input;

  const schemesLine = matchedSchemes
    .map((m) => `• ${m.scheme.name[lang]}`)
    .join('\n');

  const maskedDetails: string[] = [];
  if (profile.fullName) maskedDetails.push(profile.fullName);
  if (profile.age) maskedDetails.push(`${profile.age} yrs`);
  if (profile.landAcres !== undefined) maskedDetails.push(`${profile.landAcres} acres`);
  if (profile.aadhaarNumber) maskedDetails.push(`Aadhaar: ${maskIdNumber(profile.aadhaarNumber)}`);
  if (profile.bankAccountNumber) maskedDetails.push(`Bank: ${maskIdNumber(profile.bankAccountNumber)}`);

  const docsLine = requiredDocs
    .map((d) => `• ${DOC_TYPE_LABELS[d][lang]} (${documents[d]?.present ? (lang === 'hi-IN' ? 'तैयार' : lang === 'kn-IN' ? 'ಸಿದ್ಧ' : 'Ready') : (lang === 'hi-IN' ? 'बाकी' : lang === 'kn-IN' ? 'ಬಾಕಿ' : 'Missing')})`)
    .join('\n');

  const offices = Array.from(
    new Set(matchedSchemes.map((m) => m.scheme.office_to_visit[lang]))
  ).join('; ');

  const followUpLine = trackedApps.length
    ? trackedApps
        .map((a) => `${a.schemeName}: ${a.followUpDate ? `check by ${a.followUpDate}` : a.status}`)
        .join(' | ')
    : lang === 'hi-IN'
      ? 'कार्यालय में आवेदन जमा करने के बाद रसीद नंबर संभाल कर रखें।'
      : lang === 'kn-IN'
        ? 'ಕಚೇರಿಯಲ್ಲಿ ಅರ್ಜಿ ಸಲ್ಲಿಸಿದ ನಂತರ ಸ್ವೀಕೃತಿ ರಸೀದಿ ಸಂಖ್ಯೆಯನ್ನು ಇಟ್ಟುಕೊಳ್ಳಿ.'
        : 'After visiting the office, keep your free government receipt number safe.';

  if (lang === 'hi-IN') {
    return [
      `नमस्ते! वॉइस स्कीम साथी ने आपके आवेदन पत्र *तैयार* (prepared) किए हैं।`,
      `साथी संदर्भ कोड: ${saathiRef} (यह सरकारी आवेदन नंबर नहीं है)`,
      `\nतैयार योजनाएं:\n${schemesLine}`,
      maskedDetails.length ? `\nमुख्य जानकारी: ${maskedDetails.join(' · ')}` : '',
      `\nसाथ ले जाने वाले कागज़:\n${docsLine}`,
      `\nकहाँ जाएं: ${offices}`,
      `\nआगे क्या करें: ${followUpLine}`,
      `\n${UI_STRINGS.scamShield['hi-IN']}`
    ]
      .filter(Boolean)
      .join('\n');
  }

  if (lang === 'kn-IN') {
    return [
      `ನಮಸ್ತೆ! ವಾಯ್ಸ್ ಸ್ಕೀಮ್ ಸಾಥಿ ನಿಮ್ಮ ಅರ್ಜಿಗಳನ್ನು *ಸಿದ್ಧಪಡಿಸಿದೆ* (prepared).`,
      `ಸಾಥಿ ಉಲ್ಲೇಖ ಕೋಡ್: ${saathiRef} (ಇದು ಸರ್ಕಾರಿ ಸಂಖ್ಯೆಯಲ್ಲ)`,
      `\nಸಿದ್ಧಪಡಿಸಿದ ಯೋಜನೆಗಳು:\n${schemesLine}`,
      maskedDetails.length ? `\nಮುಖ್ಯ ವಿವರಗಳು: ${maskedDetails.join(' · ')}` : '',
      `\nತೆಗೆದುಕೊಂಡು ಹೋಗಬೇಕಾದ ದಾಖಲೆಗಳು:\n${docsLine}`,
      `\nಕಚೇರಿ: ${offices}`,
      `\nಮುಂದಿನ ಹಂತ: ${followUpLine}`,
      `\n${UI_STRINGS.scamShield['kn-IN']}`
    ]
      .filter(Boolean)
      .join('\n');
  }

  return [
    `Voice Scheme Saathi — Application *prepared* (not yet submitted to the government).`,
    `Saathi reference: ${saathiRef} (NOT a government number)`,
    `\nPrepared schemes:\n${schemesLine}`,
    maskedDetails.length ? `\nFilled details: ${maskedDetails.join(' · ')}` : '',
    `\nDocuments to carry:\n${docsLine}`,
    `\nOffice to visit: ${offices}`,
    `\nFollow-up plan: ${followUpLine}`,
    `\n${UI_STRINGS.scamShield['en-IN']}`
  ]
    .filter(Boolean)
    .join('\n');
}

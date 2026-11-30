import type { CommonProfile, LanguageCode, TeachBackEvaluation } from '../types';
import { normalizeDigitsAndText, parseTranscriptToProfile } from './parser';

/**
 * Evaluate the user's spoken/typed restatement of their age and land in their own words.
 */
export function evaluateAgeAndLandTeachBack(
  rawAnswer: string,
  profile: CommonProfile,
  lang: LanguageCode
): TeachBackEvaluation {
  const normalized = normalizeDigitsAndText(rawAnswer);
  const parsed = parseTranscriptToProfile(normalized).profile;
  const nums = normalized.match(/\d+(?:\.\d+)?/g)?.map(Number) || [];

  const expectedAge = profile.age;
  const expectedLand = profile.landAcres ?? 0;

  const ageOk =
    expectedAge === undefined ||
    parsed.age === expectedAge ||
    nums.includes(expectedAge);

  const landOk =
    expectedLand === 0
      ? parsed.landAcres === 0 ||
        nums.includes(0) ||
        /\b(no|none|nahi|illa|zero)\b|नहीं|ಇಲ್ಲ/i.test(normalized)
      : parsed.landAcres === expectedLand || nums.includes(expectedLand);

  const matched = ageOk && landOk;

  if (matched) {
    const feedback =
      lang === 'hi-IN'
        ? `बिल्कुल सही: उम्र ${expectedAge ?? '-'} साल और ${expectedLand} एकड़ ज़मीन पक्की हो गई।`
        : lang === 'kn-IN'
          ? `ಸರಿ ಇದೆ: ವಯಸ್ಸು ${expectedAge ?? '-'} ವರ್ಷ ಮತ್ತು ${expectedLand} ಎಕರೆ ಭೂಮಿ ಖಚಿತವಾಗಿದೆ.`
          : `Confirmed: ${expectedAge ?? '-'} years old and ${expectedLand} acres of land match your sheet.`;
    return { matched: true, userAnswer: rawAnswer, feedback };
  }

  const feedback =
    lang === 'hi-IN'
      ? `एक बार देख लें: आपकी जानकारी में उम्र ${expectedAge ?? 'नहीं भरी'} साल और ${expectedLand} एकड़ ज़मीन दर्ज है।`
      : lang === 'kn-IN'
        ? `ಒಮ್ಮೆ ಪರಿಶೀಲಿಸಿ: ನಿಮ್ಮ ವಿವರದಲ್ಲಿ ವಯಸ್ಸು ${expectedAge ?? '-'} ವರ್ಷ ಮತ್ತು ${expectedLand} ಎಕರೆ ಭೂಮಿ ಇದೆ.`
        : `Gentle check: your profile says ${expectedAge ?? 'unset'} years and ${expectedLand} acres. You can fix it on your form if needed.`;

  return { matched: false, userAnswer: rawAnswer, feedback };
}

import type { LanguageCode, TypicalWaitInfo } from '../types';

export interface FollowUpSchedule {
  appliedDate: string;
  windowStart: string | null;
  windowEnd: string | null;
  followUpDate: string;
  usesVariesFallback: boolean;
  summaryText: string;
}

function addDaysIso(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, d || 1));
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}

/**
 * Compute follow-up dates honestly from sourced wait windows, or fall back cleanly
 * when `confidence === "varies"` (no invented numbers).
 */
export function computeFollowUpSchedule(
  appliedDateIso: string,
  waitInfo: TypicalWaitInfo,
  lang: LanguageCode = 'en-IN'
): FollowUpSchedule {
  const hasSourcedWindow =
    waitInfo.confidence === 'sourced' &&
    typeof waitInfo.min_days === 'number' &&
    typeof waitInfo.max_days === 'number' &&
    waitInfo.max_days >= waitInfo.min_days;

  if (hasSourcedWindow && waitInfo.min_days !== null && waitInfo.max_days !== null) {
    const windowStart = addDaysIso(appliedDateIso, waitInfo.min_days);
    const windowEnd = addDaysIso(appliedDateIso, waitInfo.max_days);
    const followUpDate = addDaysIso(appliedDateIso, waitInfo.max_days + 7);
    const summaryText =
      lang === 'hi-IN'
        ? `आमतौर पर ${waitInfo.min_days} से ${waitInfo.max_days} दिन लगते हैं (राज्य के अनुसार बदल सकता है)। अगर ${followUpDate} तक कोई खबर न मिले, तो यह करें: ${waitInfo.what_to_do_if_delayed['hi-IN']}`
        : lang === 'kn-IN'
          ? `ಸಾಮಾನ್ಯವಾಗಿ ${waitInfo.min_days} ರಿಂದ ${waitInfo.max_days} ದಿನಗಳು (ರಾಜ್ಯಕ್ಕೆ ತಕ್ಕಂತೆ ಬದಲಾಗುತ್ತದೆ). ${followUpDate} ರೊಳಗೆ ಮಾಹಿತಿ ಬರದಿದ್ದರೆ: ${waitInfo.what_to_do_if_delayed['kn-IN']}`
          : `Usually about ${waitInfo.min_days} to ${waitInfo.max_days} days. Varies by state. If you hear nothing by ${followUpDate}, do this: ${waitInfo.what_to_do_if_delayed['en-IN']}`;

    return {
      appliedDate: appliedDateIso,
      windowStart,
      windowEnd,
      followUpDate,
      usesVariesFallback: false,
      summaryText
    };
  }

  // Honest fallback when no sourced SLA window exists: ask at office & set a 30-day check-in date
  const followUpDate = addDaysIso(appliedDateIso, 30);
  const summaryText =
    lang === 'hi-IN'
      ? `${waitInfo.range_text['hi-IN']} अगर ${followUpDate} तक कोई खबर न मिले, तो यह करें: ${waitInfo.what_to_do_if_delayed['hi-IN']}`
      : lang === 'kn-IN'
        ? `${waitInfo.range_text['kn-IN']} ${followUpDate} ರೊಳಗೆ ಮಾಹಿತಿ ಬರದಿದ್ದರೆ: ${waitInfo.what_to_do_if_delayed['kn-IN']}`
        : `${waitInfo.range_text['en-IN']} If you hear nothing by ${followUpDate}, check back: ${waitInfo.what_to_do_if_delayed['en-IN']}`;

  return {
    appliedDate: appliedDateIso,
    windowStart: null,
    windowEnd: null,
    followUpDate,
    usesVariesFallback: true,
    summaryText
  };
}

/**
 * Generate a standard RFC 5545 .ics calendar file for the follow-up reminder.
 */
export function buildFollowUpIcs(opts: {
  schemeName: string;
  followUpDateIso: string;
  office: string;
  saathiRef: string;
  whatToDo: string;
}): string {
  const ymd = opts.followUpDateIso.replace(/-/g, '');
  const uid = `${opts.saathiRef}-${ymd}@saathi.local`;
  const escapeIcs = (s: string) => s.replace(/[,;\\]/g, '\\$&').replace(/\n/g, '\\n');

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Voice Scheme Saathi//Civic Reminder//EN',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${ymd}T090000Z`,
    `DTSTART;VALUE=DATE:${ymd}`,
    `DTEND;VALUE=DATE:${ymd}`,
    `SUMMARY:${escapeIcs(`Check status: ${opts.schemeName}`)}`,
    `LOCATION:${escapeIcs(opts.office)}`,
    `DESCRIPTION:${escapeIcs(`Saathi Reference (not govt ID): ${opts.saathiRef}. ${opts.whatToDo} Applying is free.`)}`,
    'END:VEVENT',
    'END:VCALENDAR'
  ].join('\r\n');
}

export function generateSaathiReference(schemeId: string): string {
  const code = schemeId.slice(0, 3).toUpperCase();
  const tail = String(Math.floor(1000 + Math.random() * 9000));
  return `SAATHI-${code}-${tail}`;
}

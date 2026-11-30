import { describe, expect, it } from 'vitest';
import { SAMPLE_DOCUMENT_SETS } from '../../data/sampleDocs';
import { checkDocumentsAgainstSchemes, compareDocumentNames } from '../matching';
import { maskIdNumber, parseDocumentOCRText } from '../ocr';
import { parseTranscriptToProfile } from '../parser';
import { evaluateSchemes } from '../rules';

describe('Scheme eligibility, OCR extraction, and document matching', () => {
  it('matches at least 2 central schemes with reasons for the primary widow utterance', () => {
    const parsed = parseTranscriptToProfile("I'm a widow, 62, I have one acre, two kids.");
    const summary = evaluateSchemes(parsed.profile, 'en-IN');

    expect(summary.matches.length).toBeGreaterThanOrEqual(2);
    const ids = summary.matches.map((m) => m.scheme.id);
    expect(ids).toContain('ignwps');
    expect(ids).toContain('pm_kisan');
    expect(ids).toContain('pmuy_ujjwala');
    expect(summary.confirmedAnnualCashInr).toBe(0);

    const confirmed = evaluateSchemes(
      { ...parsed.profile, annualIncomeInr: 72000, incomeUnknown: false, hasBankAccount: true },
      'en-IN'
    );
    expect(confirmed.confirmedAnnualCashInr).toBeGreaterThan(0);

    for (const m of summary.matches) {
      expect(m.reasons.length).toBeGreaterThan(0);
    }
  });

  it('notes missing bank account in DBT scheme uncertainties', () => {
    const parsed = parseTranscriptToProfile("I'm a widow, 62, no bank account.");
    const summary = evaluateSchemes(parsed.profile, 'en-IN');
    const ignwps = summary.matches.find((m) => m.scheme.id === 'ignwps');
    expect(ignwps?.uncertain.some((u) => u['en-IN'].toLowerCase().includes('bank account'))).toBe(
      true
    );
  });

  it('parses OCR text fields cleanly and masks Aadhaar numbers', () => {
    const raw = `
      GOVERNMENT SAMPLE IDENTITY CARD
      Name: Lakshmi Devi
      DOB: 12-04-1964
      Address: Ward 4 Hosakote Bengaluru Karnataka
      ID: 4821 9034 4821
    `;
    const parsed = parseDocumentOCRText(raw, 88);
    expect(parsed.isUnreadable).toBe(false);
    expect(parsed.holderName).toBe('Lakshmi Devi');
    expect(parsed.dob).toBe('12-04-1964');
    expect(parsed.address).toContain('Hosakote');
    expect(parsed.maskedId).toBe('XXXX-XXXX-4821');
    expect(maskIdNumber('RC992014')).toBe('XXXX-2014');
  });

  it('flags blurry/unreadable OCR images', () => {
    const blurry = parseDocumentOCRText('... ;;', 28);
    expect(blurry.isUnreadable).toBe(true);
    expect(blurry.unreadableReason).toBeTruthy();
  });

  it('detects name mismatch in the Lakshmi Devi sample document set', () => {
    const parsed = parseTranscriptToProfile("I'm a widow, 62, I have one acre, two kids.");
    const summary = evaluateSchemes(parsed.profile, 'en-IN');
    const lakshmiSet = SAMPLE_DOCUMENT_SETS.find((s) => s.id === 'lakshmi_mismatch')!;

    const docResult = checkDocumentsAgainstSchemes(lakshmiSet.documents, summary.matches, 'en-IN');
    const nameIssues = docResult.issues.filter((i) => i.code === 'name_mismatch');
    expect(nameIssues.length).toBeGreaterThanOrEqual(1);
    expect(nameIssues[0].message.toLowerCase()).toContain('ration card');
  });

  it('lists missing required papers in the Mohan Lal sample document set', () => {
    const parsed = parseTranscriptToProfile('Main 68 saal ka hoon, Uttar Pradesh se hoon.');
    const summary = evaluateSchemes(parsed.profile, 'en-IN');
    const mohanSet = SAMPLE_DOCUMENT_SETS.find((s) => s.id === 'mohan_missing_paper')!;

    const docResult = checkDocumentsAgainstSchemes(mohanSet.documents, summary.matches, 'en-IN');
    const missing = docResult.issues.filter((i) => i.code === 'missing_document');
    expect(missing.length).toBeGreaterThanOrEqual(2);
    expect(missing.map((m) => m.field)).toContain('ration_card');
    expect(missing.map((m) => m.field)).toContain('income_certificate');
  });

  it('normalizes word order, spacing, and transliterations while catching distinct names', () => {
    expect(compareDocumentNames('Lakshmi Devi', 'Devi  Lakshmi').matches).toBe(true);
    expect(compareDocumentNames('Mohammed Ali', 'Mohd Ali').exactAfterNorm).toBe(true);
    expect(compareDocumentNames('Lakshmi Devi', 'Laxmi Devi K').matches).toBe(false);
    expect(compareDocumentNames('Mohan Lal', 'Sohan Lal').matches).toBe(false);
  });
});

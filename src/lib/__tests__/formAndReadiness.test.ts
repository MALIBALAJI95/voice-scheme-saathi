import { describe, expect, it } from 'vitest';
import { SAMPLE_DOCUMENT_SETS } from '../../data/sampleDocs';
import {
  computeSchemeReadiness,
  formatFieldDisplayValue,
  getFormSchemaForScheme,
  getSchemesSharingKey,
  parseDateInput,
  parseFormFieldValue,
  parsePhoneInput,
  parseSpelledLetters,
  parseSpokenYesNo,
  parseVoiceNavCommand
} from '../formParsers';
import { VOICE_PACKS } from '../adapters/speech';
import { parseTranscriptToProfile } from '../parser';
import { evaluateSchemes } from '../rules';
import { evaluateAgeAndLandTeachBack } from '../teachback';

describe('Field parsers, shared-field propagation, readiness, and honest totals', () => {
  it('parses spoken Yes/No across English, Hindi, and Kannada', () => {
    expect(parseSpokenYesNo('Yes')).toBe('yes');
    expect(parseSpokenYesNo('Haan bilkul sahi')).toBe('yes');
    expect(parseSpokenYesNo('हाँ जी')).toBe('yes');
    expect(parseSpokenYesNo('ಹೌದು ಸರಿ')).toBe('yes');

    expect(parseSpokenYesNo('No')).toBe('no');
    expect(parseSpokenYesNo('Nahi galat hai')).toBe('no');
    expect(parseSpokenYesNo('नहीं')).toBe('no');
    expect(parseSpokenYesNo('ಇಲ್ಲ ತಪ್ಪು')).toBe('no');
  });

  it('parses spoken and numeric dates, phones, IFSC, and spelled letters', () => {
    expect(parseDateInput('15 March 1962')).toBe('1962-03-15');
    expect(parseDateInput('12/04/1964')).toBe('1964-04-12');
    expect(parsePhoneInput('+91 98765 43210')).toBe('9876543210');
    expect(parseSpelledLetters('L A K S H M I')).toBe('LAKSHMI');

    const ignwpsForm = getFormSchemaForScheme('ignwps')!;
    const ifscField = ignwpsForm.sections
      .flatMap((s) => s.fields)
      .find((f) => f.shared_key === 'bankIfsc')!;
    expect(parseFormFieldValue(ifscField, 'sbin0001234').value).toBe('SBIN0001234');
    expect(parseFormFieldValue(ifscField, 'bad').value).toBeNull();

    expect(
      formatFieldDisplayValue(ifscField, { bankIfsc: 'SBIN0001234' })
    ).toBe('XXXX-1234');
  });

  it('identifies all matched forms sharing a common profile key', () => {
    const matched = ['ignwps', 'pm_kisan', 'nfsa_ration', 'ayushman_pmjay'];
    const sharedByName = getSchemesSharingKey('fullName', matched);
    expect(sharedByName).toEqual(matched);

    const sharedByBank = getSchemesSharingKey('bankAccountNumber', matched);
    expect(sharedByBank).toContain('ignwps');
    expect(sharedByBank).toContain('pm_kisan');
    expect(sharedByBank).not.toContain('nfsa_ration');
  });

  it('computes honest totals using confirmed schemes only and fixes double-bracket text', () => {
    // Unconfirmed income & unconfirmed school enrollment -> likely only, confirmed total = 0 (or pm_kisan if bank confirmed)
    const unconfirmed = parseTranscriptToProfile("I'm a widow, 62, I have one acre, two kids.");
    const summaryUnconfirmed = evaluateSchemes(unconfirmed.profile, 'en-IN');

    // No double closing bracket anywhere in reasons
    for (const m of summaryUnconfirmed.matches) {
      for (const r of m.reasons) {
        expect(r['en-IN']).not.toContain('))');
      }
    }
    expect(summaryUnconfirmed.confirmedAnnualCashInr).toBe(0);
    expect(summaryUnconfirmed.likelyMatches.length).toBeGreaterThanOrEqual(2);

    // Confirm income, school kids, and bank account -> confirmed total sums confirmed schemes accurately without double-counting pensions
    const confirmedSummary = evaluateSchemes(
      {
        ...unconfirmed.profile,
        annualIncomeInr: 72000,
        incomeUnknown: false,
        studentsCount: 2,
        hasBankAccount: true
      },
      'en-IN'
    );
    expect(confirmedSummary.confirmedMatches.length).toBeGreaterThanOrEqual(4);
    expect(confirmedSummary.confirmedAnnualCashInr).toBeGreaterThan(20000);
    const nsp = confirmedSummary.confirmedMatches.find((m) => m.scheme.id === 'nsp_scholarship');
    expect(nsp?.isUpToAmount).toBe(true);
  });

  it('calculates readiness rings (red on mismatch/missing, green when filled and verified)', () => {
    const profile = {
      age: 62,
      sex: 'female' as const,
      maritalStatus: 'widow' as const,
      occupation: 'farmer' as const,
      landAcres: 1,
      annualIncomeInr: 72000,
      incomeUnknown: false,
      hasBankAccount: true,
      fullName: 'Sunita Verma',
      dob: '1965-11-20',
      phone: '9876543210',
      address: 'Rampur',
      state: 'Uttar Pradesh',
      aadhaarNumber: '123456789012',
      bankAccountNumber: '1122334455',
      bankIfsc: 'SBIN0001234',
      widowCertNumber: 'WC-903',
      surveyOrKhataNumber: 'KH-19'
    };

    const evalSummary = evaluateSchemes(profile, 'en-IN');
    const mismatchDocs = SAMPLE_DOCUMENT_SETS.find((s) => s.id === 'lakshmi_mismatch')!.documents;
    const redReadiness = computeSchemeReadiness(evalSummary.matches, profile, mismatchDocs, 'en-IN');
    expect(redReadiness.some((r) => r.color === 'red')).toBe(true);

    const cleanDocs = SAMPLE_DOCUMENT_SETS.find((s) => s.id === 'clean_verified_set')!.documents;
    const greenReadiness = computeSchemeReadiness(evalSummary.matches, profile, cleanDocs, 'en-IN');
    const pmKisanGreen = greenReadiness.find((r) => r.schemeId === 'pm_kisan');
    expect(pmKisanGreen?.color).toBe('green');
    expect(pmKisanGreen?.percent).toBe(100);
  });

  it('evaluates teach-back age and land in user words', () => {
    const ok = evaluateAgeAndLandTeachBack(
      'I am 62 years old and have 1 acre of land',
      { age: 62, landAcres: 1 },
      'en-IN'
    );
    expect(ok.matched).toBe(true);

    const mismatch = evaluateAgeAndLandTeachBack(
      'I am 40 years old and 5 acres',
      { age: 62, landAcres: 1 },
      'en-IN'
    );
    expect(mismatch.matched).toBe(false);
  });

  it('matches KA, MH, TN, MP state schemes and voice navigation commands', () => {
    expect(parseVoiceNavCommand('Yes move to next')).toBe('confirm_next');
    expect(parseVoiceNavCommand('Next')).toBe('next');
    expect(parseVoiceNavCommand('See my schemes')).toBe('next');
    expect(parseVoiceNavCommand('आगे बढ़ो')).toBe('next');
    expect(parseVoiceNavCommand('ಮುಂದೆ')).toBe('next');

    const baseWoman = {
      age: 42,
      sex: 'female' as const,
      maritalStatus: 'married' as const,
      annualIncomeInr: 80000,
      incomeUnknown: false,
      hasBankAccount: true
    };

    const ka = evaluateSchemes({ ...baseWoman, state: 'Karnataka' }, 'en-IN').matches.map(
      (m) => m.scheme.id
    );
    expect(ka).toContain('ka_gruha_lakshmi');
    expect(ka).not.toContain('mh_ladki_bahin');

    const mh = evaluateSchemes({ ...baseWoman, state: 'Maharashtra' }, 'en-IN').matches.map(
      (m) => m.scheme.id
    );
    expect(mh).toContain('mh_ladki_bahin');

    const tn = evaluateSchemes({ ...baseWoman, state: 'Tamil Nadu' }, 'en-IN').matches.map(
      (m) => m.scheme.id
    );
    expect(tn).toContain('tn_magalir_urimai');

    const mp = evaluateSchemes({ ...baseWoman, state: 'Madhya Pradesh' }, 'en-IN').matches.map(
      (m) => m.scheme.id
    );
    expect(mp).toContain('mp_ladli_behna');

    expect(getFormSchemaForScheme('ka_gruha_lakshmi')).toBeTruthy();
    expect(getFormSchemaForScheme('mh_ladki_bahin')).toBeTruthy();
    expect(getFormSchemaForScheme('tn_magalir_urimai')).toBeTruthy();
    expect(getFormSchemaForScheme('mp_ladli_behna')).toBeTruthy();
    expect(VOICE_PACKS.length).toBeGreaterThanOrEqual(6);
  });

  it('enforces strict constraints for name, numbers, land acres, and bank/ID details in EN/HI/KN', () => {
    const ignwps = getFormSchemaForScheme('ignwps')!;
    const pmKisan = getFormSchemaForScheme('pm_kisan')!;
    const allFields = [...ignwps.sections, ...pmKisan.sections].flatMap((s) => s.fields);

    const nameField = allFields.find((f) => f.shared_key === 'fullName')!;
    const ageField = allFields.find((f) => f.shared_key === 'age')!;
    const landField = allFields.find((f) => f.shared_key === 'landAcres')!;
    const incomeField = allFields.find((f) => f.shared_key === 'annualIncomeInr')!;
    const aadhaarField = allFields.find((f) => f.shared_key === 'aadhaarNumber')!;
    const bankField = allFields.find((f) => f.shared_key === 'bankAccountNumber')!;
    const ifscField = allFields.find((f) => f.shared_key === 'bankIfsc')!;

    // Name rejects digits-only, accepts clean extracted name
    expect(parseFormFieldValue(nameField, '12345', 'hi-IN').value).toBeNull();
    expect(parseFormFieldValue(nameField, '12345', 'hi-IN').error).toContain('नाम');
    expect(parseFormFieldValue(nameField, 'my full name is kishan patil', 'en-IN').value).toBe(
      'Kishan Patil'
    );

    // Number-only validation for age, land acres, and income (spoken words & digits)
    expect(parseFormFieldValue(ageField, 'not a number', 'kn-IN').value).toBeNull();
    expect(parseFormFieldValue(ageField, '150', 'en-IN').value).toBeNull();
    expect(parseFormFieldValue(ageField, '62 years', 'en-IN').value).toBe(62);

    expect(parseFormFieldValue(landField, 'abc', 'en-IN').value).toBeNull();
    expect(parseFormFieldValue(landField, 'half acre', 'en-IN').value).toBe(0.5);
    expect(parseFormFieldValue(landField, 'ek acre', 'hi-IN').value).toBe(1);
    expect(parseFormFieldValue(landField, '2.5', 'kn-IN').value).toBe(2.5);

    expect(parseFormFieldValue(incomeField, 'fifty thousand', 'en-IN').value).toBe(50000);
    expect(parseFormFieldValue(incomeField, '5000 per month', 'en-IN').value).toBe(60000);

    // Bank & Aadhaar strict digit/format validation (rejects chatter, extracts clean IDs)
    expect(parseFormFieldValue(bankField, 'bank account', 'en-IN').value).toBeNull();
    expect(parseFormFieldValue(bankField, '12345', 'en-IN').value).toBeNull();
    expect(
      parseFormFieldValue(bankField, 'my bank account is 1234 5678 9012', 'en-IN').value
    ).toBe('123456789012');

    expect(
      parseFormFieldValue(aadhaarField, 'aadhaar 4821 9034 4821', 'en-IN').value
    ).toBe('482190344821');
    expect(parseFormFieldValue(aadhaarField, '4821', 'kn-IN').value).toBeNull();

    expect(parseFormFieldValue(ifscField, 'my ifsc code is sbin0001234', 'en-IN').value).toBe(
      'SBIN0001234'
    );
  });
});

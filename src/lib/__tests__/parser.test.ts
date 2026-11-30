import { describe, expect, it } from 'vitest';
import { getFormSchemaForScheme, parseFormFieldValue, parseSpelledLetters } from '../formParsers';
import {
  applyFieldSpecificAnswer,
  extractCleanName,
  getNextMissingQuestion,
  parseTranscriptToProfile
} from '../parser';

describe('Multilingual rule-based profile parser (11 utterances)', () => {
  it('1. parses the main English demo utterance accurately', () => {
    const res = parseTranscriptToProfile("I'm a widow, 62, I have one acre, two kids.");
    expect(res.profile.maritalStatus).toBe('widow');
    expect(res.profile.sex).toBe('female');
    expect(res.profile.age).toBe(62);
    expect(res.profile.landAcres).toBe(1);
    expect(res.profile.occupation).toBe('farmer');
    expect(res.profile.childrenCount).toBe(2);
    expect(res.scamKeywordTriggered).toBe(false);
  });

  it('2. parses Hindi/Hinglish code-mixed speech with number words and bank account', () => {
    const res = parseTranscriptToProfile(
      'Main vidhwa hoon, umar 55 saal, mere paas ek acre zameen, do bachche school jaate hain aur bank khata hai.'
    );
    expect(res.profile.maritalStatus).toBe('widow');
    expect(res.profile.age).toBe(55);
    expect(res.profile.landAcres).toBe(1);
    expect(res.profile.childrenCount).toBe(2);
    expect(res.profile.studentsCount).toBe(2);
    expect(res.profile.hasBankAccount).toBe(true);
  });

  it('3. parses Kannada/Kanglish speech with guntha conversion', () => {
    const res = parseTranscriptToProfile(
      'Naanu raita, vayassu 46 varsha, 20 guntha bhoomi ide, Karnataka, eradu makkalu.'
    );
    expect(res.profile.occupation).toBe('farmer');
    expect(res.profile.age).toBe(46);
    expect(res.profile.landAcres).toBe(0.5);
    expect(res.profile.state).toBe('Karnataka');
    expect(res.profile.childrenCount).toBe(2);
  });

  it('4. parses Devanagari script and numerals', () => {
    const res = parseTranscriptToProfile('मैं किसान हूँ, उम्र ६५ साल, २ एकड़ जमीन है, यूपी से हूँ।');
    expect(res.profile.occupation).toBe('farmer');
    expect(res.profile.age).toBe(65);
    expect(res.profile.landAcres).toBe(2);
    expect(res.profile.state).toBe('Uttar Pradesh');
  });

  it('5. parses monthly income and converts to annual INR', () => {
    const res = parseTranscriptToProfile('I am a daily wage worker, age 42, earning 5000 per month.');
    expect(res.profile.occupation).toBe('daily_wage');
    expect(res.profile.age).toBe(42);
    expect(res.profile.annualIncomeInr).toBe(60000);
    expect(res.profile.incomeUnknown).toBe(false);
  });

  it('6. marks unknown income and missing bank account cleanly', () => {
    const res = parseTranscriptToProfile(
      "Age 68, retired, no land, no bank account, I don't know my yearly income."
    );
    expect(res.profile.age).toBe(68);
    expect(res.profile.landAcres).toBe(0);
    expect(res.profile.hasBankAccount).toBe(false);
    expect(res.profile.incomeUnknown).toBe(true);
    expect(res.profile.annualIncomeInr).toBeNull();
  });

  it('7. detects Kannada script farmer utterance and household size', () => {
    const res = parseTranscriptToProfile('ನಾನು ರೈತ, 50 ವರ್ಷ, ಒಂದು ಎಕರೆ ಭೂಮಿ, ಕುಟುಂಬದಲ್ಲಿ 4 ಜನ.');
    expect(res.profile.occupation).toBe('farmer');
    expect(res.profile.age).toBe(50);
    expect(res.profile.landAcres).toBe(1);
    expect(res.profile.householdSize).toBe(4);
  });

  it('8. converts hectares to acres and reads child ages', () => {
    const res = parseTranscriptToProfile(
      'Farmer from Maharashtra, age 38, 1 hectare land, 2 children aged 9 and 12.'
    );
    expect(res.profile.state).toBe('Maharashtra');
    expect(res.profile.age).toBe(38);
    expect(res.profile.landAcres).toBe(2.47);
    expect(res.profile.childrenCount).toBe(2);
    expect(res.profile.childrenAges).toEqual([9, 12]);
  });

  it('9. parses Hinglish lakh annual income and BPL ration card', () => {
    const res = parseTranscriptToProfile(
      'Main homemaker hoon, age 34, BPL ration card hai, income 1 lakh yearly, Bihar.'
    );
    expect(res.profile.occupation).toBe('homemaker');
    expect(res.profile.bplOrRationCard).toBe(true);
    expect(res.profile.annualIncomeInr).toBe(100000);
    expect(res.profile.state).toBe('Bihar');
  });

  it('10. triggers scam shield when speech mentions agent or fees', () => {
    const res = parseTranscriptToProfile(
      'An agent asked for 500 rupees fees to submit my widow pension form.'
    );
    expect(res.scamKeywordTriggered).toBe(true);
    expect(res.profile.maritalStatus).toBe('widow');
  });

  it('11. asks missing scheme-relevant fields one at a time and handles yes/no bank answers', () => {
    const q1 = getNextMissingQuestion({ maritalStatus: 'widow', age: 62, landAcres: 1, childrenCount: 2 });
    expect(q1?.field).toBe('annualIncomeInr');

    const q2 = getNextMissingQuestion({
      maritalStatus: 'widow',
      age: 62,
      landAcres: 1,
      childrenCount: 2,
      incomeUnknown: true
    });
    expect(q2?.field).toBe('studentsCount');

    const q3 = getNextMissingQuestion({
      maritalStatus: 'widow',
      age: 62,
      landAcres: 1,
      childrenCount: 2,
      studentsCount: 2,
      incomeUnknown: true
    });
    expect(q3?.field).toBe('hasBankAccount');

    expect(applyFieldSpecificAnswer('hasBankAccount', 'Haan')).toEqual({ hasBankAccount: true });
    expect(applyFieldSpecificAnswer('hasBankAccount', 'No')).toEqual({ hasBankAccount: false });
  });

  it('12. extracts clean names without dumping trailing clauses in EN/HI/KN and form field input', () => {
    expect(extractCleanName('my full name is lakshmi devi and I am 62 years old with 1 acre')).toBe(
      'Lakshmi Devi'
    );
    expect(extractCleanName('mera naam sunita verma hai aur umar 58 saal hai')).toBe(
      'Sunita Verma'
    );
    expect(extractCleanName('nanna hesaru radha krishna mattu vayasu 60 varsha')).toBe(
      'Radha Krishna'
    );

    const multi = parseTranscriptToProfile(
      'My full name is lakshmi devi, I am a widow, age 62, 1 acre, two kids, annual income 36000, bank account yes, in Karnataka'
    );
    expect(multi.profile.fullName).toBe('Lakshmi Devi');
    expect(multi.profile.age).toBe(62);
    expect(multi.profile.maritalStatus).toBe('widow');
    expect(multi.profile.landAcres).toBe(1);
    expect(multi.profile.childrenCount).toBe(2);
    expect(multi.profile.annualIncomeInr).toBe(36000);
    expect(multi.profile.hasBankAccount).toBe(true);
    expect(multi.profile.state).toBe('Karnataka');

    const nameField = getFormSchemaForScheme('ignwps')!.sections[0].fields.find(
      (f) => f.shared_key === 'fullName'
    )!;
    expect(
      parseFormFieldValue(nameField, 'my name is lakshmi devi and I live in Hosakote').value
    ).toBe('Lakshmi Devi');
    expect(
      parseFormFieldValue(nameField, 'full name one by one Kishan Patil').value
    ).toBe('Kishan Patil');
    expect(parseSpelledLetters('full name one by one Kishan Patil')).toBe('Kishan Patil');
  });
});

import { describe, expect, it } from 'vitest';
import { SAMPLE_DOCUMENT_SETS } from '../../data/sampleDocs';
import { persistSettings } from '../../state/store';
import { buildPreparedCopyMessage } from '../copyMessage';
import { getFormSchemaForScheme } from '../formParsers';
import { computeVerifyCounts, detectOCRFieldConflicts } from '../previewVerify';
import { evaluateSchemes } from '../rules';
import { buildFollowUpIcs, computeFollowUpSchedule } from '../tracker';

describe('Preview verify, after-apply tracker, send-a-copy, and themes', () => {
  it('computes right, wrong, unchecked counts and unlock rule accurately', () => {
    const form = getFormSchemaForScheme('nfsa_ration')!;
    const allFields = form.sections.flatMap((s) => s.fields);
    const reqFields = allFields.filter((f) => f.required);

    // Initially unchecked -> locked
    const init = computeVerifyCounts(form, {}, false);
    expect(init.uncheckedCount).toBe(allFields.length);
    expect(init.rightCount).toBe(0);
    expect(init.wrongCount).toBe(0);
    expect(init.unlocked).toBe(false);

    // Mark all required right -> unlocked (unless red doc issue exists)
    const verified: Record<string, 'right' | 'wrong' | 'unchecked'> = {};
    for (const rf of reqFields) {
      verified[rf.id] = 'right';
    }
    const unlockedState = computeVerifyCounts(form, verified, false);
    expect(unlockedState.rightCount).toBe(reqFields.length);
    expect(unlockedState.unlocked).toBe(true);

    // Red doc issue blocks unlock even when fields are Right
    const blockedByDoc = computeVerifyCounts(form, verified, true);
    expect(blockedByDoc.unlocked).toBe(false);

    // Optimistic mode with profile: filled required fields unlock automatically without clicking Right
    const filledProfile = {
      fullName: 'Lakshmi Devi',
      age: 62,
      sex: 'female' as const,
      maritalStatus: 'widow' as const,
      state: 'Karnataka',
      address: 'Ward 4 Hosakote',
      householdSize: 3,
      annualIncomeInr: 48000,
      rationCardNumber: 'KA-BPL-9981'
    };
    const optimistic = computeVerifyCounts(form, {}, false, filledProfile);
    expect(optimistic.wrongCount).toBe(0);
    expect(optimistic.unlocked).toBe(true);

    // Marking even one field "wrong" blocks unlock until fixed
    const firstReqId = reqFields[0].id;
    const flaggedWrong = computeVerifyCounts(form, { [firstReqId]: 'wrong' }, false, filledProfile);
    expect(flaggedWrong.wrongCount).toBe(1);
    expect(flaggedWrong.unlocked).toBe(false);
  });

  it('detects OCR vs spoken disagreements on form fields', () => {
    const form = getFormSchemaForScheme('ignwps')!;
    const docs = SAMPLE_DOCUMENT_SETS.find((s) => s.id === 'lakshmi_mismatch')!.documents;
    const conflicts = detectOCRFieldConflicts(
      form,
      { fullName: 'Laxmi Devi K', dob: '1964-04-12', address: 'Ward 4 Hosakote' },
      docs
    );
    expect(conflicts.length).toBeGreaterThanOrEqual(1);
    expect(conflicts[0].sharedKey).toBe('fullName');
    expect(conflicts[0].ocrValue).toBe('Lakshmi Devi');
  });

  it('uses "varies" fallback cleanly without inventing days, and calculates sourced follow-ups', () => {
    const ignwps = getFormSchemaForScheme('ignwps')!;
    const variesSchedule = computeFollowUpSchedule('2026-11-29', ignwps.typical_wait, 'en-IN');
    expect(variesSchedule.usesVariesFallback).toBe(true);
    expect(variesSchedule.windowStart).toBeNull();
    expect(variesSchedule.summaryText).toContain('Timing differs by state');
    expect(variesSchedule.followUpDate).toBe('2026-12-29');

    const sourcedSchedule = computeFollowUpSchedule(
      '2026-11-01',
      {
        ...ignwps.typical_wait,
        confidence: 'sourced',
        min_days: 15,
        max_days: 30
      },
      'en-IN'
    );
    expect(sourcedSchedule.usesVariesFallback).toBe(false);
    expect(sourcedSchedule.windowStart).toBe('2026-11-16');
    expect(sourcedSchedule.windowEnd).toBe('2026-12-01');
    expect(sourcedSchedule.followUpDate).toBe('2026-12-08');

    const ics = buildFollowUpIcs({
      schemeName: 'Widow Pension',
      followUpDateIso: '2026-12-29',
      office: 'Gram Panchayat',
      saathiRef: 'SAATHI-IGN-1234',
      whatToDo: 'Ask at office'
    });
    expect(ics).toContain('BEGIN:VCALENDAR');
    expect(ics).toContain('DTSTART;VALUE=DATE:20261229');
    expect(ics).toContain('SAATHI-IGN-1234');
  });

  it('composes copy message with masked IDs, "prepared" wording, and non-govt ref', () => {
    const profile = {
      age: 62,
      sex: 'female' as const,
      maritalStatus: 'widow' as const,
      landAcres: 1,
      annualIncomeInr: 72000,
      hasBankAccount: true,
      fullName: 'Lakshmi Devi',
      aadhaarNumber: '123456789012',
      bankAccountNumber: '998877665544'
    };
    const evalRes = evaluateSchemes(profile, 'en-IN');
    const docs = SAMPLE_DOCUMENT_SETS[0].documents;
    const msg = buildPreparedCopyMessage({
      language: 'en-IN',
      profile,
      matchedSchemes: evalRes.matches,
      requiredDocs: ['aadhaar', 'bank_passbook'],
      documents: docs,
      trackedApps: [],
      saathiRef: 'SAATHI-IGN-4321'
    });

    expect(msg).toContain('prepared');
    expect(msg.toLowerCase()).not.toContain('successfully submitted');
    expect(msg).toContain('SAATHI-IGN-4321');
    expect(msg).toContain('NOT a government number');
    expect(msg).toContain('XXXX-XXXX-9012');
    expect(msg).not.toContain('123456789012');
    expect(msg).not.toContain('998877665544');
  });

  it('persists theme and voice settings locally when updated', () => {
    const storeMap = new Map<string, string>();
    (globalThis as unknown as { window: unknown }).window = {
      localStorage: {
        setItem: (k: string, v: string) => storeMap.set(k, v),
        getItem: (k: string) => storeMap.get(k) ?? null
      }
    };
    persistSettings({
      theme: 'night',
      voiceName: 'Lekha',
      voicePreset: 'slow',
      textSize: 'large',
      soundCues: false,
      hapticsEnabled: true,
      onboardingSeen: true
    });
    const saved = JSON.parse(storeMap.get('voice-scheme-saathi-settings-v1') || '{}');
    expect(saved.theme).toBe('night');
    expect(saved.voicePreset).toBe('slow');
    expect(saved.textSize).toBe('large');
  });
});

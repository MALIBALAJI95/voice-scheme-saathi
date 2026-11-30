import rawSchemes from '../data/schemes.json';
import type {
  CommonProfile,
  LanguageCode,
  LocalizedText,
  MatchedScheme,
  Scheme
} from '../types';

export const SCHEMES: Scheme[] = rawSchemes as Scheme[];

export interface EvaluationSummary {
  matches: MatchedScheme[];
  confirmedMatches: MatchedScheme[];
  likelyMatches: MatchedScheme[];
  confirmedAnnualCashInr: number;
  totalAnnualCashInr: number;
  hasConfirmedHealthCover: boolean;
  hasHealthCover: boolean;
  hasUncertainIncome: boolean;
}

function ltxt(en: string, hi: string, kn: string): LocalizedText {
  return { 'en-IN': en, 'hi-IN': hi, 'kn-IN': kn };
}

function formatIncome(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`;
}

/**
 * Deterministic eligibility evaluator. The LLM never decides eligibility.
 * Rules match official central eligibility conditions; confirmedAnnualCashInr counts
 * ONLY confirmed (`matched`) schemes so unconfirmed (`likely`) items are never overpromised.
 */
export function evaluateSchemes(
  profile: CommonProfile,
  lang: LanguageCode = 'en-IN'
): EvaluationSummary {
  const matches: MatchedScheme[] = [];

  for (const scheme of SCHEMES) {
    const { rules } = scheme;
    const reasons: LocalizedText[] = [];
    const uncertain: LocalizedText[] = [];
    let hardFail = false;

    // 0. State-specific rules (KA, MH, TN, MP, etc.)
    if (rules.requiredStates?.length) {
      if (!profile.state || !rules.requiredStates.includes(profile.state)) {
        hardFail = true;
      } else {
        reasons.push(
          ltxt(
            `State scheme for ${profile.state}`,
            `${profile.state} राज्य की योजना`,
            `${profile.state} ರಾಜ್ಯದ ಯೋಜನೆ`
          )
        );
      }
    }

    // 1. Age rules
    if (rules.minAge !== undefined) {
      if (profile.age === undefined) {
        uncertain.push(
          ltxt(
            'Age is not filled yet',
            'उम्र अभी नहीं भरी गई है',
            'ವಯಸ್ಸು ಇನ್ನೂ ತಿಳಿಸಿಲ್ಲ'
          )
        );
      } else if (profile.age < rules.minAge) {
        hardFail = true;
      } else {
        reasons.push(
          ltxt(
            `Age ${profile.age} years meets ${rules.minAge}+ rule`,
            `उम्र ${profile.age} साल (${rules.minAge}+ पात्र)`,
            `ವಯಸ್ಸು ${profile.age} ವರ್ಷ (${rules.minAge}+ ಅರ್ಹ)`
          )
        );
      }
    }
    if (rules.maxAge !== undefined && profile.age !== undefined && profile.age > rules.maxAge) {
      hardFail = true;
    }

    // 2. Sex & marital status
    if (rules.requiredMaritalStatus?.length) {
      if (!profile.maritalStatus || !rules.requiredMaritalStatus.includes(profile.maritalStatus)) {
        hardFail = true;
      } else {
        reasons.push(
          ltxt(
            'For widow women',
            'विधवा महिलाओं के लिए सहायता',
            'ವಿಧವಾ ಮಹಿಳೆಯರಿಗೆ ನೆರವು'
          )
        );
      }
    }

    if (rules.requiredSex?.length) {
      const effectiveSex = profile.sex || (profile.maritalStatus === 'widow' ? 'female' : undefined);
      if (!effectiveSex || !rules.requiredSex.includes(effectiveSex)) {
        hardFail = true;
      } else {
        reasons.push(
          ltxt(
            'For adult woman in household',
            'परिवार की महिला मुखिया के लिए',
            'ಕುಟುಂಬದ ಮಹಿಳೆಗಾಗಿ'
          )
        );
      }
    }

    // 3. Farmer / landholding rules (double-bracket bug fixed here)
    if (rules.requiresFarmerOrLand) {
      const hasLand = (profile.landAcres ?? 0) >= (rules.minLandAcres ?? 0.01);
      const isFarmer = profile.occupation === 'farmer';
      if ((!hasLand && !isFarmer) || profile.landAcres === 0) {
        hardFail = true;
      } else if (hasLand) {
        reasons.push(
          ltxt(
            `Has ${profile.landAcres} acres of farmland`,
            `${profile.landAcres} एकड़ खेती की ज़मीन है`,
            `${profile.landAcres} ಎಕರೆ ಕೃಷಿ ಭೂಮಿ ಇದೆ`
          )
        );
      } else {
        reasons.push(
          ltxt(
            'Works as a farmer',
            'किसान के रूप में काम करते हैं',
            'ರೈತರಾಗಿ ಕೆಲಸ ಮಾಡುತ್ತಿದ್ದಾರೆ'
          )
        );
        uncertain.push(
          ltxt(
            'Check land paper size',
            'ज़मीन के कागज़ में रकबा जांचें',
            'ಭೂ ದಾಖಲೆ ವಿಸ್ತೀರ್ಣ ಪರಿಶೀಲಿಸಿ'
          )
        );
      }
    }

    // 4. Children / student scholarship rules
    let isUpToAmount = false;
    if (rules.requiresChildrenOrStudents) {
      const studentCount = profile.studentsCount;
      const childCount = profile.childrenCount ?? 0;
      const householdStudentCount = (profile.householdMembers || []).filter((m) => m.isStudent).length;
      const effectiveCount = studentCount ?? (householdStudentCount || childCount);

      if (effectiveCount <= 0) {
        hardFail = true;
      } else if (studentCount !== undefined && studentCount > 0) {
        isUpToAmount = true;
        reasons.push(
          ltxt(
            `${studentCount} school-going children in family`,
            `घर में ${studentCount} बच्चे स्कूल में पढ़ते हैं`,
            `ಮನೆಯಲ್ಲಿ ${studentCount} ಶಾಲಾ ಮಕ್ಕಳಿದ್ದಾರೆ`
          )
        );
      } else if (householdStudentCount > 0) {
        isUpToAmount = true;
        reasons.push(
          ltxt(
            `${householdStudentCount} school-going children in family`,
            `घर में ${householdStudentCount} बच्चे स्कूल में पढ़ते हैं`,
            `ಮನೆಯಲ್ಲಿ ${householdStudentCount} ಶಾಲಾ ಮಕ್ಕಳಿದ್ದಾರೆ`
          )
        );
      } else {
        reasons.push(
          ltxt(
            `Has ${childCount} children at home`,
            `घर में ${childCount} बच्चे हैं`,
            `ಮನೆಯಲ್ಲಿ ${childCount} ಮಕ್ಕಳಿದ್ದಾರೆ`
          )
        );
        uncertain.push(
          ltxt(
            'Confirm if children go to school',
            'पक्का करें कि बच्चे स्कूल जाते हैं',
            'ಮಕ್ಕಳು ಶಾಲೆಗೆ ಹೋಗುತ್ತಾರೆಯೇ ಎಂದು ಖಚಿತಪಡಿಸಿ'
          )
        );
      }
    }

    // 5. Income rules
    if (rules.maxAnnualIncomeInr !== undefined) {
      const isVulnerable =
        profile.maritalStatus === 'widow' ||
        (profile.age !== undefined && profile.age >= 60) ||
        profile.bplOrRationCard === true;

      if (profile.incomeUnknown || profile.annualIncomeInr == null) {
        if (rules.vulnerableOrBplEligible && isVulnerable) {
          reasons.push(
            ltxt(
              'Priority for widow, senior, or ration-card family',
              'विधवा, बुज़ुर्ग या राशन कार्ड परिवार को प्राथमिकता',
              'ವಿಧವೆ, ಹಿರಿಯರು ಅಥವಾ ರೇಷನ್ ಕಾರ್ಡ್ ಕುಟುಂಬಕ್ಕೆ ಆದ್ಯತೆ'
            )
          );
        }
        uncertain.push(
          ltxt(
            `Yearly family income must be under ${formatIncome(rules.maxAnnualIncomeInr)}`,
            `परिवार की सालाना कमाई ${formatIncome(rules.maxAnnualIncomeInr)} से कम होनी चाहिए`,
            `ಕುಟುಂಬದ ವಾರ್ಷಿಕ ಆದಾಯ ${formatIncome(rules.maxAnnualIncomeInr)} ಕ್ಕಿಂತ ಕಡಿಮೆ ಇರಬೇಕು`
          )
        );
      } else if (profile.annualIncomeInr > rules.maxAnnualIncomeInr) {
        hardFail = true;
      } else {
        reasons.push(
          ltxt(
            `Yearly income ${formatIncome(profile.annualIncomeInr)} is within limit`,
            `सालाना कमाई ${formatIncome(profile.annualIncomeInr)} सीमा के भीतर है`,
            `ವಾರ್ಷಿಕ ಆದಾಯ ${formatIncome(profile.annualIncomeInr)} ಮಿತಿಯಲ್ಲಿದೆ`
          )
        );
      }
    }

    // 6. Bank account requirement for direct transfer schemes
    if (rules.prefersBankAccount) {
      if (profile.hasBankAccount === false) {
        uncertain.push(
          ltxt(
            'Needs a bank account for money transfer',
            'पैसे सीधे खाते में आने के लिए बैंक खाता चाहिए',
            'ಹಣ ಬರಲು ಬ್ಯಾಂಕ್ ಖಾತೆ ಅಗತ್ಯವಿದೆ'
          )
        );
      } else if (profile.hasBankAccount === undefined) {
        uncertain.push(
          ltxt(
            'Confirm bank account for payout',
            'बैंक खाता होना पक्का करें',
            'ಬ್ಯಾಂಕ್ ಖಾತೆ ಇರುವುದನ್ನು ಖಚಿತಪಡಿಸಿ'
          )
        );
      }
    }

    if (hardFail) continue;

    let annualValue = scheme.annual_value_inr ?? 0;
    const memberBreakdown: { label: string; annualValueInr: number }[] = [];

    if (scheme.id === 'nsp_scholarship' && scheme.annual_value_inr) {
      const householdStudents = (profile.householdMembers || []).filter((m) => m.isStudent);
      const confirmedStudentCount =
        profile.studentsCount !== undefined && profile.studentsCount > 0
          ? profile.studentsCount
          : householdStudents.length;

      if (confirmedStudentCount > 0) {
        annualValue = scheme.annual_value_inr * confirmedStudentCount;
        memberBreakdown.push({
          label: `${confirmedStudentCount}`,
          annualValueInr: annualValue
        });
      } else {
        // Unconfirmed whether kids are school students: do NOT assign fixed cash total
        annualValue = 0;
      }
    } else if (annualValue > 0) {
      memberBreakdown.push({
        label: scheme.benefit_type,
        annualValueInr: annualValue
      });
    }

    if (scheme.id === 'ignoaps' && profile.maritalStatus === 'widow') {
      uncertain.push(
        ltxt(
          'Usually only one pension (Widow or Old Age) is given',
          'आमतौर पर विधवा या वृद्धावस्था में से एक ही पेंशन मिलती है',
          'ಸಾಮಾನ್ಯವಾಗಿ ವಿಧವಾ ಅಥವಾ ವೃದ್ಧಾಪ್ಯ ಪಿಂಚಣಿಯಲ್ಲಿ ಒಂದೇ ಸಿಗುತ್ತದೆ'
        )
      );
    }

    void lang;

    matches.push({
      scheme,
      status: uncertain.length > 0 ? 'likely' : 'matched',
      reasons: reasons.length
        ? reasons
        : [ltxt('Meets basic rules', 'जरूरी शर्तें पूरी हैं', 'ಮೂಲ ನಿಯಮಗಳಿಗೆ ಅರ್ಹ')],
      uncertain,
      annualValueInr: annualValue,
      isUpToAmount,
      memberBreakdown
    });
  }

  const confirmedMatches = matches.filter((m) => m.status === 'matched');
  const likelyMatches = matches.filter((m) => m.status === 'likely');

  // Honest total: sum ONLY confirmed (`matched`) schemes, avoiding double-counting central pensions
  let pensionCounted = false;
  let confirmedAnnualCashInr = 0;
  for (const m of confirmedMatches) {
    if (m.scheme.id === 'ignwps' || m.scheme.id === 'ignoaps') {
      if (pensionCounted) continue;
      pensionCounted = true;
    }
    confirmedAnnualCashInr += m.annualValueInr;
  }

  return {
    matches,
    confirmedMatches,
    likelyMatches,
    confirmedAnnualCashInr,
    totalAnnualCashInr: confirmedAnnualCashInr,
    hasConfirmedHealthCover: confirmedMatches.some((m) => m.scheme.id === 'ayushman_pmjay'),
    hasHealthCover: matches.some((m) => m.scheme.id === 'ayushman_pmjay'),
    hasUncertainIncome: Boolean(profile.incomeUnknown || profile.annualIncomeInr == null)
  };
}

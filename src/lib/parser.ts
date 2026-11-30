import type {
  FollowUpField,
  FollowUpQuestion,
  Occupation,
  ParsedExtraction,
  UserProfile
} from '../types';
import { getEnhancedConfig } from './speech';

// Number dictionaries covering English, Hindi/Hinglish, Devanagari, and Kannada/Kanglish.
const NUMBER_WORDS: Record<string, number> = {
  zero: 0,
  no: 0,
  none: 0,
  nahi: 0,
  illa: 0,
  half: 0.5,
  aadha: 0.5,
  adha: 0.5,
  ardha: 0.5,
  dedh: 1.5,
  dhai: 2.5,
  one: 1,
  ek: 1,
  एक: 1,
  ondu: 1,
  ಒಂದು: 1,
  two: 2,
  do: 2,
  दो: 2,
  eradu: 2,
  ಎರಡು: 2,
  three: 3,
  teen: 3,
  तीन: 3,
  mooru: 3,
  ಮೂರು: 3,
  four: 4,
  char: 4,
  chaar: 4,
  चार: 4,
  naalku: 4,
  ನಾಲಕ್ಕು: 4,
  five: 5,
  paanch: 5,
  panch: 5,
  पांच: 5,
  aidu: 5,
  ಐದು: 5,
  six: 6,
  chhah: 6,
  cheh: 6,
  छह: 6,
  aaru: 6,
  ಆರು: 6,
  seven: 7,
  saat: 7,
  सात: 7,
  elu: 7,
  ಏಳು: 7,
  eight: 8,
  aath: 8,
  आठ: 8,
  entu: 8,
  ಎಂಟು: 8,
  nine: 9,
  nau: 9,
  नौ: 9,
  ombattu: 9,
  ಒಂಬತ್ತು: 9,
  ten: 10,
  das: 10,
  दस: 10,
  hattu: 10,
  ಹತ್ತು: 10,
  twenty: 20,
  bees: 20,
  ippattu: 20,
  thirty: 30,
  tees: 30,
  muvattu: 30,
  forty: 40,
  chaalis: 40,
  nalavattu: 40,
  fifty: 50,
  pachaas: 50,
  aivattu: 50,
  sixty: 60,
  saath: 60,
  aravattu: 60,
  seventy: 70,
  sattar: 70,
  eppattu: 70,
  eighty: 80,
  assi: 80,
  embattu: 80,
  ninety: 90,
  nabbe: 90,
  tombattu: 90
};

const MULTIPLIERS: Record<string, number> = {
  hundred: 100,
  sau: 100,
  nooru: 100,
  thousand: 1000,
  hazaar: 1000,
  hazar: 1000,
  saavira: 1000,
  lakh: 100000,
  lac: 100000,
  lakhs: 100000,
  laksha: 100000
};

const STATE_KEYWORDS: Array<{ pattern: RegExp; state: string }> = [
  { pattern: /\b(karnataka|karnatak|bengaluru|bangalore|mysuru|mysore|hubballi|ka\s+state)\b|ಕರ್ನಾಟಕ|ಬೆಂಗಳೂರು|कर्नाटक/i, state: 'Karnataka' },
  { pattern: /\b(maharashtra|mh|mumbai|pune|nagpur|nashik)\b|महाराष्ट्र|ಮಹಾರಾಷ್ಟ್ರ/i, state: 'Maharashtra' },
  { pattern: /\b(uttar\s+pradesh|up|lucknow|varanasi|kanpur|agra)\b|यूपी|उत्तर\s+प्रदेश/i, state: 'Uttar Pradesh' },
  { pattern: /\b(bihar|patna|gaya|muzaffarpur)\b|बिहार/i, state: 'Bihar' },
  { pattern: /\b(tamil\s+nadu|tamilnadu|tn|chennai|madurai|coimbatore)\b|தமிழ்நாடு|तमिलनाडु|ತಮಿಳುನಾಡು/i, state: 'Tamil Nadu' },
  { pattern: /\b(rajasthan|jaipur|udaipur|jodhpur)\b|राजस्थान/i, state: 'Rajasthan' },
  { pattern: /\b(madhya\s+pradesh|mp|bhopal|indore|jabalpur)\b|मध्य\s+प्रदेश|ಮಧ್ಯ\s+ಪ್ರದೇಶ/i, state: 'Madhya Pradesh' },
  { pattern: /\b(telangana|hyderabad|warangal)\b|तेलंगाना/i, state: 'Telangana' },
  { pattern: /\b(andhra\s+pradesh|vijayawada|visakhapatnam)\b/i, state: 'Andhra Pradesh' },
  { pattern: /\b(odisha|orissa|bhubaneswar|cuttack)\b/i, state: 'Odisha' },
  { pattern: /\b(west\s+bengal|kolkata|siliguri)\b/i, state: 'West Bengal' },
  { pattern: /\b(gujarat|ahmedabad|surat|vadodara)\b/i, state: 'Gujarat' }
];

const OCCUPATION_KEYWORDS: Array<{ pattern: RegExp; occupation: Occupation }> = [
  {
    pattern: /\b(farmer|farming|kisan|kisaan|kheti|krishi|cultivator|raita|ryot)\b|किसान|खेती|ರೈತ/i,
    occupation: 'farmer'
  },
  {
    pattern: /\b(daily\s+wage|labour|labor|mazdoor|majdoor|coolie|kooli|worker|nrega|mgnrega)\b|मजदूर|ಕೂಲಿ/i,
    occupation: 'daily_wage'
  },
  {
    pattern: /\b(homemaker|housewife|grihini|mane\s+kelasa)\b|गृहिणी/i,
    occupation: 'homemaker'
  },
  {
    pattern: /\b(retired|pensioner)\b/i,
    occupation: 'retired'
  },
  {
    pattern: /\b(student|vidyarthi|college|school\s+student)\b|विद्यार्थी|ವಿದ್ಯಾರ್ಥಿ/i,
    occupation: 'student'
  },
  {
    pattern: /\b(shop|tailor|vendor|auto\s+driver|self\s+employed|business)\b/i,
    occupation: 'self_employed'
  },
  {
    pattern: /\b(unemployed|no\s+job|kaam\s+nahi|kelasa\s+illa)\b/i,
    occupation: 'unemployed'
  }
];

const SCAM_KEYWORDS_RE =
  /\b(agent|broker|dalal|middleman|commission|bribe|rishwat|paisa\s+maang|paise\s+maang|fee\s+deni|fees\s+for\s+form|agent\s+fees)\b|दलाल|रिश्वत|ಏಜೆಂಟ್/i;

const DEVANAGARI_DIGITS = '०१२३४५६७८९';
const KANNADA_DIGITS = '೦೧೨೩೪೫೬೭೮೯';

export function normalizeDigitsAndText(raw: string): string {
  let out = raw.normalize('NFKC');
  out = out.replace(/[०-९]/g, (ch) => String(DEVANAGARI_DIGITS.indexOf(ch)));
  out = out.replace(/[೦-೯]/g, (ch) => String(KANNADA_DIGITS.indexOf(ch)));
  return out.replace(/\s+/g, ' ').trim();
}

  // Spoken Hindi/Kannada/English number token map exported for field-level number parsing
export function parseNumericToken(token: string): number | null {
  const cleaned = token.toLowerCase().trim();
  if (/^\d+(\.\d+)?$/.test(cleaned)) {
    return Number(cleaned);
  }
  if (cleaned in NUMBER_WORDS) {
    return NUMBER_WORDS[cleaned];
  }
  return null;
}

function extractAge(text: string): number | undefined {
  // Explicit age phrasing first: "age 62", "62 years", "umar 62", "62 saal", "62 varsha"
  const explicitPatterns = [
    /\b(?:age|umar|umra|vayasu|vayassu)\s*(?:is|hai|:)?\s*(\d{1,3})\b/i,
    /\b(\d{1,3})\s*(?:years?\s*old|yrs?\s*old|years?|yrs?|saal|sal|varsha|varsh)\b/i,
    /(\d{1,3})\s*(?:साल|वर्ष|ವರ್ಷ)/i
  ];
  for (const re of explicitPatterns) {
    const m = text.match(re);
    if (m) {
      const val = Number(m[1]);
      if (val >= 1 && val <= 110) return val;
    }
  }

  // Standalone realistic adult age after comma/pronoun: "I'm a widow, 62, ..." or "62, farmer"
  const standalone = text.match(/(?:^|[,;]\s*|\bi(?:'m| am)\s+(?:a\s+)?(?:widow|man|woman|farmer|elderly)?[,\s]+)(\d{2})(?=\s*(?:,|years|yrs|saal|$))/i);
  if (standalone) {
    const val = Number(standalone[1]);
    if (val >= 14 && val <= 105) return val;
  }

  // Word-based age like "sixty two years" or "baasath saal" (tens + unit or dictionary)
  const wordAge = text.match(/\b(twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|bees|tees|chaalis|pachaas|saath|sattar|assi|nabbe|aravattu|epattu|aivattu)(?:\s+(one|two|three|four|five|six|seven|eight|nine))?\s*(?:years?|yrs?|saal|varsha)\b/i);
  if (wordAge) {
    const tens = NUMBER_WORDS[wordAge[1].toLowerCase()] || 0;
    const ones = wordAge[2] ? NUMBER_WORDS[wordAge[2].toLowerCase()] || 0 : 0;
    const total = tens + ones;
    if (total >= 14 && total <= 105) return total;
  }

  return undefined;
}

export function extractLandAcres(text: string): number | undefined {
  if (/\b(no\s+land|landless|bhoomiheen|zameen\s+nahi|bhoomi\s+illa)\b|जमीन\s+नहीं|ಭೂಮಿ\s+ಇಲ್ಲ/i.test(text)) {
    return 0;
  }

  const numWordList = Object.keys(NUMBER_WORDS).join('|');
  const landRe = new RegExp(
    `(\\d+(?:\\.\\d+)?|${numWordList})\\s*(acres?|acre|ekad|ekare|एकड़|ಎಕರೆ|gunthas?|guntha|gunta|ಗುಂಟೆ|hectares?|hectare|हेक्टेयर)`,
    'i'
  );
  const match = text.match(landRe);
  if (!match) return undefined;

  const qty = parseNumericToken(match[1]);
  if (qty === null) return undefined;

  const unit = match[2].toLowerCase();
  if (unit.startsWith('gunth') || unit.startsWith('gunt') || unit.includes('ಗುಂಟೆ')) {
    return Number((qty / 40).toFixed(2));
  }
  if (unit.startsWith('hect') || unit.includes('हेक्टेयर')) {
    return Number((qty * 2.471).toFixed(2));
  }
  return Number(qty.toFixed(2));
}

function extractChildrenAndStudents(text: string): {
  childrenCount?: number;
  childrenAges?: number[];
  studentsCount?: number;
} {
  const numWordList = Object.keys(NUMBER_WORDS).join('|');
  const childRe = new RegExp(
    `(\\d+|${numWordList})\\s*(?:school[- ]?going\\s+)?(kids?|children|child|bachche|bachhe|bache|beti|beta|sons?|daughters?|makkalu|ಮಕ್ಕಳು|बच्चे)`,
    'i'
  );

  let childrenCount: number | undefined;
  const m = text.match(childRe);
  if (m) {
    const val = parseNumericToken(m[1]);
    if (val !== null && val >= 0 && val <= 12) {
      childrenCount = Math.round(val);
    }
  } else if (/\b(no\s+kids|no\s+children|bachche\s+nahi|makkalu\s+illa)\b/i.test(text)) {
    childrenCount = 0;
  }

  const childrenAges: number[] = [];
  const ageGroupRe = /\b(?:aged|ages)\s+((?:\d{1,2})(?:\s*(?:,|and|&|aur)\s*\d{1,2})*)/gi;
  for (const am of text.matchAll(ageGroupRe)) {
    const nums = am[1].match(/\d{1,2}/g) || [];
    for (const rawNum of nums) {
      const ageNum = Number(rawNum);
      if (ageNum >= 1 && ageNum <= 24) {
        childrenAges.push(ageNum);
      }
    }
  }

  let studentsCount: number | undefined;
  const studentRe = new RegExp(
    `(\\d+|${numWordList})\\s*(?:school|college|studying|students?|padhte|padhai|ಓದುತ್ತಿದ್ದಾರೆ|पढ़ते)`,
    'i'
  );
  const sm = text.match(studentRe);
  if (sm) {
    const val = parseNumericToken(sm[1]);
    if (val !== null && val >= 0 && val <= 12) {
      studentsCount = Math.round(val);
    }
  } else if (
    childrenCount &&
    childrenCount > 0 &&
    /\b(school|college|studying|class\s+\d+|padh|vidyarthi|student)\b/i.test(text)
  ) {
    studentsCount = childrenCount;
  }

  return {
    childrenCount,
    childrenAges: childrenAges.length ? childrenAges : undefined,
    studentsCount
  };
}

function extractHouseholdSize(text: string): number | undefined {
  const numWordList = Object.keys(NUMBER_WORDS).join('|');
  const re = new RegExp(
    `(?:family\\s+of|household\\s+of|parivar\\s+mein|ghar\\s+mein|manealli|परिवार\\s+में|ಕುಟುಂಬದಲ್ಲಿ)\\s*(\\d+|${numWordList})|(\\d+|${numWordList})\\s*(?:members|people|log|jan|jana|लोग|जन|ಜನ|ಸದಸ್ಯರು)(?=$|[\\s.,;])`,
    'i'
  );
  const m = text.match(re);
  if (!m) return undefined;
  const raw = m[1] || m[2];
  const val = parseNumericToken(raw);
  return val !== null && val >= 1 && val <= 20 ? Math.round(val) : undefined;
}

export function extractIncome(text: string): { annualIncomeInr?: number | null; incomeUnknown?: boolean } {
  if (
    /\b(don'?t\s+know|do\s+not\s+know|not\s+sure|pata\s+nahi|maloom\s+nahi|gottilla|gothilla)\b|पता\s+नहीं|ಗೊತ್ತಿಲ್ಲ/i.test(
      text
    )
  ) {
    return { annualIncomeInr: null, incomeUnknown: true };
  }

  const numWordList = Object.keys(NUMBER_WORDS).join('|');
  const multList = Object.keys(MULTIPLIERS).join('|');

  // Match monthly or annual income expressions like "6000 per month", "50 hazaar", "1.2 lakh"
  const incomeRe = new RegExp(
    `(?:rs\\.?|inr|₹|income|kamai|salary|earn|aadaya|aamadani)?\\s*(\\d+(?:\\.\\d+)?|${numWordList})\\s*(${multList})?\\s*(?:rupees?|rs|inr)?\\s*(per\\s+month|monthly|mahina|mahine|tingalu|per\\s+year|yearly|annual|saalana|saal|varshika)?`,
    'gi'
  );

  for (const match of text.matchAll(incomeRe)) {
    const rawNum = match[1];
    const multWord = match[2]?.toLowerCase();
    const period = match[3]?.toLowerCase() || '';
    const fullSpan = match[0].toLowerCase();

    // Require an income signal (currency, multiplier >= 1000, income keyword, or period) so age/kids aren't misread as income.
    const hasSignal =
      /(rs|inr|₹|income|kamai|salary|earn|aadaya|aamadani|rupees|per\s+month|monthly|mahina|yearly|annual|saalana|varshika)/i.test(
        fullSpan
      ) || Boolean(multWord && MULTIPLIERS[multWord] >= 1000);

    if (!hasSignal) continue;

    const base = parseNumericToken(rawNum);
    if (base === null) continue;

    const factor = multWord ? MULTIPLIERS[multWord] || 1 : 1;
    let amount = Math.round(base * factor);
    if (amount <= 0) continue;

    if (/(month|mahin|tingal)/i.test(period)) {
      amount *= 12;
    }

    if (amount >= 1000 && amount <= 5000000) {
      return { annualIncomeInr: amount, incomeUnknown: false };
    }
  }

  return {};
}

function toCleanTitleCase(rawName: string): string {
  return rawName
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => {
      if (/^[a-zA-Z][a-zA-Z'.-]*$/.test(word)) {
        return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
      }
      return word;
    })
    .join(' ');
}

/**
 * Extract only a person's name from natural/dictated phrases ("my full name is ...", "mera naam ...", "nanna hesaru ...")
 * stopping cleanly before commas, connectors ("and", "aur", "mattu"), or trailing profile details.
 */
export function extractCleanName(rawTranscript: string): string | undefined {
  const text = normalizeDigitsAndText(rawTranscript);
  if (!text) return undefined;

  const introPatterns = [
    /(?:say\s+the\s+letters\s+of\s+)?(?:my\s+full\s+name\s+(?:is\s+)?|my\s+name\s+(?:is\s+)?|full\s+name\s+(?:is\s+|one\s+by\s+one\s+)?|name\s+is\s+|i\s+am\s+called\s+)(.+)/i,
    /(?:one\s+by\s+one\s+)(.+)/i,
    /(?:mera\s+(?:poora\s+)?naam|मेरा\s+(?:पूरा\s+)?नाम|मेरा\s+नाम)\s*(?:hai|है|:)?\s+(.+)/i,
    /(?:nanna\s+(?:poorna\s+)?hesaru|ನನ್ನ\s+(?:ಪೂರ್ಣ\s+)?ಹೆಸರು)\s+(.+)/i
  ];

  let candidate = '';
  for (const re of introPatterns) {
    const m = text.match(re);
    if (m && m[1]) {
      candidate = m[1];
      break;
    }
  }
  if (!candidate) return undefined;

  // Strip any lingering prompt echo prefixes (e.g. "one by one Kishan Patil")
  candidate = candidate
    .replace(/^(?:say\s+the\s+letters\s+of|full\s+name|one\s+by\s+one|is)\b[:\s]*/gi, '')
    .replace(/^(?:one\s+by\s+one|is)\b[:\s]*/gi, '')
    .trim();

  // Truncate at punctuation, digits, or spoken clause boundaries
  const stopRe =
    /(?:[,.;।?!]|\d|\b(?:and|aur|mattu|or|who|with|having|from|live|stay|age|umar|umra|years?|yrs?|saal|varsha|acre|acres|land|zameen|kids?|children|bachche|makkalu|bank|income|kamai|earn|aadaya|widow|vidhwa|married|single|farmer|kisan|hai|hoon|hu|idde|agide)\b|और|ಮತ್ತು|उम्र|साल|एकड़|बच्चे|ಮಕ್ಕಳು|ವರ್ಷ|विधवा|ವಿಧವೆ)/i;
  const idx = candidate.search(stopRe);
  if (idx >= 0) {
    candidate = candidate.slice(0, idx);
  }

  // Strip trailing Hindi/Kannada copulas if attached at end without space trigger
  candidate = candidate.replace(/\s+(?:hai|hoon|hu|he|ide|ahe)$/i, '').trim();
  // Reject non-letter/number-heavy junk
  candidate = candidate.replace(/[0-9]/g, ' ').replace(/\s+/g, ' ').trim();
  const words = candidate.split(/\s+/).filter(Boolean).slice(0, 5);
  if (words.length === 0) return undefined;

  const joined = toCleanTitleCase(words.join(' '));
  const letterCount = (joined.match(/[\p{L}]/gu) || []).length;
  return letterCount >= 2 ? joined : undefined;
}

/**
 * Rule-based deterministic parser for code-mixed English / Hindi / Kannada transcripts.
 */
export function parseTranscriptToProfile(rawTranscript: string): ParsedExtraction {
  const text = normalizeDigitsAndText(rawTranscript);
  const detectedTokens: string[] = [];
  const profile: Partial<UserProfile> = {};

  if (!text) {
    return { profile, confidence: 0, detectedTokens, scamKeywordTriggered: false };
  }

  const scamKeywordTriggered = SCAM_KEYWORDS_RE.test(text);

  const fullName = extractCleanName(text);
  if (fullName) {
    profile.fullName = fullName;
    detectedTokens.push(`name:${fullName}`);
  }

  const age = extractAge(text);
  if (age !== undefined) {
    profile.age = age;
    detectedTokens.push(`age:${age}`);
  }

  // Sex and marital status
  if (
    /\b(widow|vidhwa|vidhava|vidhwaa|husband\s+(?:died|passed\s+away|no\s+more)|pati\s+nahi\s+rahe|ganda\s+illa)\b|विधवा|ವಿಧವೆ/i.test(
      text
    )
  ) {
    profile.maritalStatus = 'widow';
    profile.sex = 'female';
    detectedTokens.push('widow');
  } else if (/\b(married|shaadi\s*shuda|maduve)\b|विवाहित/i.test(text)) {
    profile.maritalStatus = 'married';
    detectedTokens.push('married');
  } else if (/\b(single|unmarried)\b/i.test(text)) {
    profile.maritalStatus = 'single';
    detectedTokens.push('single');
  }

  if (!profile.sex) {
    if (/\b(woman|female|mahila|aurat|mother|mom|lady|mahile|hengasu)\b|महिला|औरत|ಮಹಿಳೆ/i.test(text)) {
      profile.sex = 'female';
      detectedTokens.push('female');
    } else if (/\b(man|male|aadmi|purush|father|gentleman|gandasu|elderly\s+man)\b|आदमी|पुरुष|ಗಂಡಸು/i.test(text)) {
      profile.sex = 'male';
      detectedTokens.push('male');
    }
  }

  for (const entry of OCCUPATION_KEYWORDS) {
    if (entry.pattern.test(text)) {
      profile.occupation = entry.occupation;
      detectedTokens.push(`occupation:${entry.occupation}`);
      break;
    }
  }

  const landAcres = extractLandAcres(text);
  if (landAcres !== undefined) {
    profile.landAcres = landAcres;
    if (!profile.occupation && landAcres > 0) {
      profile.occupation = 'farmer';
    }
    detectedTokens.push(`land:${landAcres}ac`);
  }

  const { childrenCount, childrenAges, studentsCount } = extractChildrenAndStudents(text);
  if (childrenCount !== undefined) {
    profile.childrenCount = childrenCount;
    detectedTokens.push(`kids:${childrenCount}`);
  }
  if (childrenAges) {
    profile.childrenAges = childrenAges;
  }
  if (studentsCount !== undefined) {
    profile.studentsCount = studentsCount;
    detectedTokens.push(`students:${studentsCount}`);
  }

  const householdSize = extractHouseholdSize(text);
  if (householdSize !== undefined) {
    profile.householdSize = householdSize;
    detectedTokens.push(`household:${householdSize}`);
  }

  for (const item of STATE_KEYWORDS) {
    if (item.pattern.test(text)) {
      profile.state = item.state;
      detectedTokens.push(`state:${item.state}`);
      break;
    }
  }

  const income = extractIncome(text);
  if (income.incomeUnknown) {
    profile.incomeUnknown = true;
    profile.annualIncomeInr = null;
    detectedTokens.push('income:unknown');
  } else if (income.annualIncomeInr !== undefined && income.annualIncomeInr !== null) {
    profile.annualIncomeInr = income.annualIncomeInr;
    profile.incomeUnknown = false;
    detectedTokens.push(`income:${income.annualIncomeInr}`);
  }

  if (/\b(bpl|ration\s+card|below\s+poverty|garib|antyodaya)\b/i.test(text)) {
    profile.bplOrRationCard = true;
    detectedTokens.push('bpl_ration');
  }

  if (
    /\b(no\s+bank\s+account|don'?t\s+have\s+a?\s*bank|bank\s+khata\s+nahi|account\s+nahi|khata\s+nahi|bank\s+account\s+illa|khate\s+illa)\b|बैंक\s+खाता\s+नहीं|ಖಾತೆ\s+ಇಲ್ಲ/i.test(
      text
    )
  ) {
    profile.hasBankAccount = false;
    detectedTokens.push('bank:no');
  } else if (
    /\b(have\s+a?\s*bank\s+account|bank\s+account|bank\s+khata|passbook|jan\s*dhan|jandhan|bank\s+khate)\b|बैंक\s+खाता|पासबुक|ಬ್ಯಾಂಕ್\s+ಖಾತೆ/i.test(
      text
    )
  ) {
    profile.hasBankAccount = true;
    detectedTokens.push('bank:yes');
  }

  // Heuristic confidence based on how many actionable fields were extracted
  const fieldCount = Object.keys(profile).length;
  const confidence = fieldCount === 0 ? 0.15 : Math.min(0.98, 0.45 + fieldCount * 0.12);

  return { profile, confidence, detectedTokens, scamKeywordTriggered };
}

export const FOLLOW_UP_QUESTIONS: Record<FollowUpField, FollowUpQuestion> = {
  age: {
    field: 'age',
    prompt: {
      'en-IN': 'How old are you?',
      'hi-IN': 'आपकी उम्र कितनी है?',
      'kn-IN': 'ನಿಮ್ಮ ವಯಸ್ಸು ಎಷ್ಟು?'
    },
    sampleUtterance: {
      'en-IN': 'I am 62 years old',
      'hi-IN': 'Meri umar 62 saal hai',
      'kn-IN': 'Nanna vayassu 62 varsha'
    },
    options: [
      {
        label: { 'en-IN': '18 – 39 years', 'hi-IN': '18 – 39 साल', 'kn-IN': '18 – 39 ವರ್ಷ' },
        patch: { age: 32 }
      },
      {
        label: { 'en-IN': '40 – 59 years', 'hi-IN': '40 – 59 साल', 'kn-IN': '40 – 59 ವರ್ಷ' },
        patch: { age: 48 }
      },
      {
        label: { 'en-IN': '60+ years', 'hi-IN': '60+ साल', 'kn-IN': '60+ ವರ್ಷ' },
        patch: { age: 62 }
      }
    ]
  },
  maritalStatus: {
    field: 'maritalStatus',
    prompt: {
      'en-IN': 'Are you married, single, or a widow?',
      'hi-IN': 'क्या आप विवाहित हैं, अविवाहित हैं, या विधवा हैं?',
      'kn-IN': 'ನೀವು ವಿವಾಹಿತರೇ, ಅವಿವಾಹಿತರೇ ಅಥವಾ ವಿಧವೆಯೇ?'
    },
    sampleUtterance: {
      'en-IN': 'I am a widow',
      'hi-IN': 'Main vidhwa hoon',
      'kn-IN': 'Naanu vidhave'
    },
    options: [
      {
        label: { 'en-IN': 'Widow', 'hi-IN': 'विधवा', 'kn-IN': 'ವಿಧವೆ' },
        patch: { maritalStatus: 'widow', sex: 'female' }
      },
      {
        label: { 'en-IN': 'Married', 'hi-IN': 'विवाहित', 'kn-IN': 'ವಿವಾಹಿತ' },
        patch: { maritalStatus: 'married' }
      },
      {
        label: { 'en-IN': 'Single', 'hi-IN': 'अविवाहित', 'kn-IN': 'ಅವಿವಾಹಿತ' },
        patch: { maritalStatus: 'single' }
      }
    ]
  },
  occupation: {
    field: 'occupation',
    prompt: {
      'en-IN': 'What work do you do?',
      'hi-IN': 'आप क्या काम करते हैं?',
      'kn-IN': 'ನೀವು ಏನು ಕೆಲಸ ಮಾಡುತ್ತೀರಿ?'
    },
    sampleUtterance: {
      'en-IN': 'I am a small farmer',
      'hi-IN': 'Main kisan hoon',
      'kn-IN': 'Naanu raita'
    },
    options: [
      {
        label: { 'en-IN': 'Farmer', 'hi-IN': 'किसान', 'kn-IN': 'ರೈತ' },
        patch: { occupation: 'farmer' }
      },
      {
        label: { 'en-IN': 'Daily wage worker', 'hi-IN': 'मज़दूरी', 'kn-IN': 'ದಿನಗೂಲಿ' },
        patch: { occupation: 'daily_wage' }
      },
      {
        label: { 'en-IN': 'Homemaker / Retired', 'hi-IN': 'गृहिणी / बुज़ुर्ग', 'kn-IN': 'ಗೃಹಿಣಿ / ನಿವೃತ್ತ' },
        patch: { occupation: 'homemaker' }
      }
    ]
  },
  landAcres: {
    field: 'landAcres',
    prompt: {
      'en-IN': 'How much farmland does your family have?',
      'hi-IN': 'आपके परिवार के पास कितनी खेती की ज़मीन है?',
      'kn-IN': 'ನಿಮ್ಮ ಕುಟುಂಬದಲ್ಲಿ ಎಷ್ಟು ಕೃಷಿ ಭೂಮಿ ಇದೆ?'
    },
    sampleUtterance: {
      'en-IN': 'One acre of land',
      'hi-IN': 'Ek acre zameen hai',
      'kn-IN': 'Ondu ekare bhoomi ide'
    },
    options: [
      {
        label: { 'en-IN': 'No land', 'hi-IN': 'ज़मीन नहीं', 'kn-IN': 'ಭೂಮಿ ಇಲ್ಲ' },
        patch: { landAcres: 0 }
      },
      {
        label: { 'en-IN': '1 acre', 'hi-IN': '1 एकड़', 'kn-IN': '1 ಎಕರೆ' },
        patch: { landAcres: 1 }
      },
      {
        label: { 'en-IN': '2.5 acres', 'hi-IN': '2.5 एकड़', 'kn-IN': '2.5 ಎಕರೆ' },
        patch: { landAcres: 2.5 }
      }
    ]
  },
  childrenCount: {
    field: 'childrenCount',
    prompt: {
      'en-IN': 'How many children are in your household?',
      'hi-IN': 'आपके घर में कितने बच्चे हैं?',
      'kn-IN': 'ನಿಮ್ಮ ಮನೆಯಲ್ಲಿ ಎಷ್ಟು ಮಕ್ಕಳಿದ್ದಾರೆ?'
    },
    sampleUtterance: {
      'en-IN': 'Two children',
      'hi-IN': 'Mere do bachche hain',
      'kn-IN': 'Nammalli eradu makkalu iddare'
    },
    options: [
      {
        label: { 'en-IN': 'None', 'hi-IN': 'कोई नहीं', 'kn-IN': 'ಇಲ್ಲ' },
        patch: { childrenCount: 0, studentsCount: 0 }
      },
      {
        label: { 'en-IN': '1 child', 'hi-IN': '1 बच्चा', 'kn-IN': '1 ಮಗು' },
        patch: { childrenCount: 1 }
      },
      {
        label: { 'en-IN': '2 children', 'hi-IN': '2 बच्चे', 'kn-IN': '2 ಮಕ್ಕಳು' },
        patch: { childrenCount: 2 }
      },
      {
        label: { 'en-IN': '3+ children', 'hi-IN': '3+ बच्चे', 'kn-IN': '3+ ಮಕ್ಕಳು' },
        patch: { childrenCount: 3 }
      }
    ]
  },
  studentsCount: {
    field: 'studentsCount',
    prompt: {
      'en-IN': 'How many of your children go to school?',
      'hi-IN': 'इनमें से कितने बच्चे स्कूल जाते हैं?',
      'kn-IN': 'ಇವರಲ್ಲಿ ಎಷ್ಟು ಮಕ್ಕಳು ಶಾಲೆಗೆ ಹೋಗುತ್ತಾರೆ?'
    },
    sampleUtterance: {
      'en-IN': 'Two kids go to school',
      'hi-IN': 'Do bachche school jaate hain',
      'kn-IN': 'Eradu makkalu shaalege hoguttare'
    },
    options: [
      {
        label: { 'en-IN': 'None', 'hi-IN': 'कोई नहीं', 'kn-IN': 'ಯಾರೂ ಇಲ್ಲ' },
        patch: { studentsCount: 0 }
      },
      {
        label: { 'en-IN': '1 child in school', 'hi-IN': '1 बच्चा स्कूल में', 'kn-IN': '1 ಶಾಲಾ ಮಗು' },
        patch: { studentsCount: 1 }
      },
      {
        label: { 'en-IN': '2 children in school', 'hi-IN': '2 बच्चे स्कूल में', 'kn-IN': '2 ಶಾಲಾ ಮಕ್ಕಳು' },
        patch: { studentsCount: 2 }
      }
    ]
  },
  annualIncomeInr: {
    field: 'annualIncomeInr',
    prompt: {
      'en-IN': 'Roughly what is your yearly family income?',
      'hi-IN': 'आपके परिवार की सालाना कमाई लगभग कितनी है?',
      'kn-IN': 'ನಿಮ್ಮ ಕುಟುಂಬದ ವಾರ್ಷಿಕ ಆದಾಯ ಅಂದಾಜು ಎಷ್ಟು?'
    },
    sampleUtterance: {
      'en-IN': 'Around 60 thousand per year',
      'hi-IN': 'Saalana 60 hazaar ke aaspaas',
      'kn-IN': 'Varshakke 60 saavira aagbahudu'
    },
    options: [
      {
        label: { 'en-IN': 'Under ₹1 Lakh', 'hi-IN': '₹1 लाख से कम', 'kn-IN': '₹1 ಲಕ್ಷದೊಳಗೆ' },
        patch: { annualIncomeInr: 72000, incomeUnknown: false }
      },
      {
        label: { 'en-IN': '₹1L – ₹2.5L', 'hi-IN': '₹1 से ₹2.5 लाख', 'kn-IN': '₹1 – ₹2.5 ಲಕ್ಷ' },
        patch: { annualIncomeInr: 150000, incomeUnknown: false }
      },
      {
        label: { 'en-IN': "I don't know", 'hi-IN': 'पता नहीं', 'kn-IN': 'ಗೊತ್ತಿಲ್ಲ' },
        patch: { annualIncomeInr: null, incomeUnknown: true }
      }
    ]
  },
  hasBankAccount: {
    field: 'hasBankAccount',
    prompt: {
      'en-IN': 'Do you have a bank account?',
      'hi-IN': 'क्या आपके पास बैंक खाता है?',
      'kn-IN': 'ನಿಮ್ಮಲ್ಲಿ ಬ್ಯಾಂಕ್ ಖಾತೆ ಇದೆಯೇ?'
    },
    sampleUtterance: {
      'en-IN': 'Yes, I have a bank account',
      'hi-IN': 'Haan, mera bank khata hai',
      'kn-IN': 'Houdu, nanna bank khate ide'
    },
    options: [
      {
        label: { 'en-IN': 'Yes', 'hi-IN': 'हाँ', 'kn-IN': 'ಹೌದು' },
        patch: { hasBankAccount: true }
      },
      {
        label: { 'en-IN': 'No', 'hi-IN': 'नहीं', 'kn-IN': 'ಇಲ್ಲ' },
        patch: { hasBankAccount: false }
      }
    ]
  },
  state: {
    field: 'state',
    prompt: {
      'en-IN': 'Which state do you live in?',
      'hi-IN': 'आप किस राज्य में रहते हैं?',
      'kn-IN': 'ನೀವು ಯಾವ ರಾಜ್ಯದಲ್ಲಿ ವಾಸಿಸುತ್ತೀರಿ?'
    },
    sampleUtterance: {
      'en-IN': 'I live in Karnataka',
      'hi-IN': 'Main Karnataka mein rehti hoon',
      'kn-IN': 'Naanu Karnatakadalli iruttene'
    },
    options: [
      {
        label: { 'en-IN': 'Karnataka (KA)', 'hi-IN': 'कर्नाटक (KA)', 'kn-IN': 'ಕರ್ನಾಟಕ (KA)' },
        patch: { state: 'Karnataka' }
      },
      {
        label: { 'en-IN': 'Maharashtra (MH)', 'hi-IN': 'महाराष्ट्र (MH)', 'kn-IN': 'ಮಹಾರಾಷ್ಟ್ರ (MH)' },
        patch: { state: 'Maharashtra' }
      },
      {
        label: { 'en-IN': 'Tamil Nadu (TN)', 'hi-IN': 'तमिलनाडु (TN)', 'kn-IN': 'ತಮಿಳುನಾಡು (TN)' },
        patch: { state: 'Tamil Nadu' }
      },
      {
        label: { 'en-IN': 'Madhya Pradesh (MP)', 'hi-IN': 'मध्य प्रदेश (MP)', 'kn-IN': 'ಮಧ್ಯ ಪ್ರದೇಶ (MP)' },
        patch: { state: 'Madhya Pradesh' }
      }
    ]
  }
};

/**
 * Ask only for missing fields that scheme eligibility rules depend on, one at a time.
 */
export function getNextMissingQuestion(profile: UserProfile): FollowUpQuestion | null {
  if (profile.age === undefined) return FOLLOW_UP_QUESTIONS.age;
  if (profile.annualIncomeInr === undefined && !profile.incomeUnknown) {
    return FOLLOW_UP_QUESTIONS.annualIncomeInr;
  }
  if (profile.landAcres === undefined && profile.occupation === 'farmer') {
    return FOLLOW_UP_QUESTIONS.landAcres;
  }
  if (profile.childrenCount && profile.childrenCount > 0 && profile.studentsCount === undefined) {
    return FOLLOW_UP_QUESTIONS.studentsCount;
  }
  if (profile.hasBankAccount === undefined) {
    return FOLLOW_UP_QUESTIONS.hasBankAccount;
  }
  if (profile.landAcres === undefined && profile.occupation === undefined) {
    return FOLLOW_UP_QUESTIONS.occupation;
  }
  return null;
}

export function getQuestionForField(field: FollowUpField): FollowUpQuestion {
  return FOLLOW_UP_QUESTIONS[field];
}

export function applyFieldSpecificAnswer(
  field: FollowUpField,
  transcript: string
): Partial<UserProfile> {
  const normalized = normalizeDigitsAndText(transcript);
  const parsed = parseTranscriptToProfile(normalized).profile;

  if (field === 'age' && parsed.age === undefined) {
    const bareNum = normalized.match(/\b(\d{1,3})\b/);
    if (bareNum) {
      const val = Number(bareNum[1]);
      if (val >= 1 && val <= 110) return { age: val };
    }
  }
  if (field === 'childrenCount' && parsed.childrenCount === undefined) {
    const bare = parseNumericToken(normalized);
    if (bare !== null && bare >= 0 && bare <= 12) return { childrenCount: Math.round(bare) };
  }
  if (field === 'studentsCount' && parsed.studentsCount === undefined) {
    const bare = parseNumericToken(normalized);
    if (bare !== null && bare >= 0 && bare <= 12) return { studentsCount: Math.round(bare) };
  }
  if (field === 'landAcres' && parsed.landAcres === undefined) {
    const bare = parseNumericToken(normalized);
    if (bare !== null && bare >= 0 && bare <= 100) return { landAcres: bare };
  }
  if (field === 'annualIncomeInr' && parsed.annualIncomeInr === undefined && !parsed.incomeUnknown) {
    const bareNum = normalized.match(/\b(\d{4,7})\b/);
    if (bareNum) return { annualIncomeInr: Number(bareNum[1]), incomeUnknown: false };
  }
  if (field === 'hasBankAccount' && parsed.hasBankAccount === undefined) {
    if (/\b(yes|haan|ha|ji|houdu|ide|hai)\b|हाँ|ಹೌದು/i.test(normalized)) {
      return { hasBankAccount: true };
    }
    if (/\b(no|nahi|nahin|illa)\b|नहीं|ಇಲ್ಲ/i.test(normalized)) {
      return { hasBankAccount: false };
    }
  }

  return parsed;
}

/**
 * Optional Enhanced Mode helper: uses VITE_LLM_API_KEY if present,
 * validates against UserProfile schema, and falls back to deterministic parser.
 */
export async function extractProfileWithOptionalLLM(
  transcript: string
): Promise<{ extraction: ParsedExtraction; usedLLM: boolean }> {
  const deterministic = parseTranscriptToProfile(transcript);
  const { llmKey, llmBaseUrl, llmModel } = getEnhancedConfig();
  if (!llmKey || !transcript.trim()) {
    return { extraction: deterministic, usedLLM: false };
  }

  try {
    const res = await fetch(`${llmBaseUrl.replace(/\/$/, '')}/chat/completions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${llmKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: llmModel,
        temperature: 0,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content:
              'Extract a JSON object with optional fields: age (number), sex ("female"|"male"|"other"), maritalStatus ("widow"|"married"|"single"), occupation ("farmer"|"daily_wage"|"homemaker"|"self_employed"|"unemployed"|"retired"|"student"), landAcres (number), childrenCount (number), studentsCount (number), householdSize (number), state (string), annualIncomeInr (number|null), incomeUnknown (boolean). Only include fields stated.'
          },
          { role: 'user', content: transcript }
        ]
      })
    });

    if (!res.ok) {
      return { extraction: deterministic, usedLLM: false };
    }
    const data = await res.json();
    const rawJson = JSON.parse(data?.choices?.[0]?.message?.content || '{}');
    const validated: Partial<UserProfile> = { ...deterministic.profile };

    if (typeof rawJson.age === 'number' && rawJson.age >= 1 && rawJson.age <= 110) {
      validated.age = Math.round(rawJson.age);
    }
    if (rawJson.sex === 'female' || rawJson.sex === 'male' || rawJson.sex === 'other') {
      validated.sex = rawJson.sex;
    }
    if (
      rawJson.maritalStatus === 'widow' ||
      rawJson.maritalStatus === 'married' ||
      rawJson.maritalStatus === 'single'
    ) {
      validated.maritalStatus = rawJson.maritalStatus;
    }
    if (typeof rawJson.landAcres === 'number' && rawJson.landAcres >= 0) {
      validated.landAcres = Number(rawJson.landAcres.toFixed(2));
    }
    if (typeof rawJson.childrenCount === 'number' && rawJson.childrenCount >= 0) {
      validated.childrenCount = Math.round(rawJson.childrenCount);
    }
    if (typeof rawJson.studentsCount === 'number' && rawJson.studentsCount >= 0) {
      validated.studentsCount = Math.round(rawJson.studentsCount);
    }
    if (typeof rawJson.annualIncomeInr === 'number' && rawJson.annualIncomeInr > 0) {
      validated.annualIncomeInr = Math.round(rawJson.annualIncomeInr);
      validated.incomeUnknown = false;
    } else if (rawJson.incomeUnknown === true) {
      validated.incomeUnknown = true;
      validated.annualIncomeInr = null;
    }

    return {
      extraction: {
        ...deterministic,
        profile: validated,
        confidence: Math.max(deterministic.confidence, 0.9)
      },
      usedLLM: true
    };
  } catch {
    return { extraction: deterministic, usedLLM: false };
  }
}

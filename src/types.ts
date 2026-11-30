export type LanguageCode = 'en-IN' | 'hi-IN' | 'kn-IN';

export type AppScreen =
  | 'welcome'
  | 'talk'
  | 'schemes'
  | 'forms'
  | 'check'
  | 'preview'
  | 'take'
  | 'applications'
  | 'settings'
  | 'about';

export type ThemeId = 'sunrise' | 'harvest' | 'night' | 'high_contrast';
export type VoicePreset = 'slow' | 'normal' | 'friendly';
export type VoicePackId =
  | 'saathi_warm'
  | 'asha_didi'
  | 'ka_south'
  | 'mh_west'
  | 'tn_clear'
  | 'mp_heartland';
export type TextSizePreset = 'normal' | 'large';
export type VoiceOrbState = 'idle' | 'listening' | 'thinking' | 'speaking';

export type Sex = 'female' | 'male' | 'other';
export type MaritalStatus = 'widow' | 'married' | 'single';
export type Occupation =
  | 'farmer'
  | 'daily_wage'
  | 'homemaker'
  | 'self_employed'
  | 'unemployed'
  | 'retired'
  | 'student';

export interface HouseholdMember {
  id: string;
  relation: string;
  age: number;
  sex?: Sex;
  isStudent?: boolean;
  occupation?: Occupation;
}

/**
 * Single common profile serving as the source of truth across Talk, Schemes, Forms, and Preview.
 */
export interface CommonProfile {
  age?: number;
  sex?: Sex;
  maritalStatus?: MaritalStatus;
  occupation?: Occupation;
  landAcres?: number;
  childrenCount?: number;
  childrenAges?: number[];
  studentsCount?: number;
  householdSize?: number;
  state?: string;
  annualIncomeInr?: number | null;
  incomeUnknown?: boolean;
  hasBankAccount?: boolean;
  bplOrRationCard?: boolean;
  householdMembers?: HouseholdMember[];

  fullName?: string;
  dob?: string;
  phone?: string;
  address?: string;
  district?: string;
  pincode?: string;
  aadhaarNumber?: string;
  rationCardNumber?: string;
  bankAccountNumber?: string;
  bankIfsc?: string;
  surveyOrKhataNumber?: string;
  schoolName?: string;
  lpgConsumerOrAgency?: string;
  widowCertNumber?: string;
}

export type UserProfile = CommonProfile;

export interface ParsedExtraction {
  profile: Partial<CommonProfile>;
  confidence: number;
  detectedTokens: string[];
  scamKeywordTriggered: boolean;
}

export type FollowUpField =
  | 'age'
  | 'maritalStatus'
  | 'occupation'
  | 'landAcres'
  | 'childrenCount'
  | 'studentsCount'
  | 'annualIncomeInr'
  | 'hasBankAccount'
  | 'state';

export interface FollowUpOption {
  label: Record<LanguageCode, string>;
  patch: Partial<CommonProfile>;
}

export interface FollowUpQuestion {
  field: FollowUpField;
  prompt: Record<LanguageCode, string>;
  sampleUtterance: Record<LanguageCode, string>;
  options: FollowUpOption[];
}

export interface LocalizedText {
  'en-IN': string;
  'hi-IN': string;
  'kn-IN': string;
}

export interface SchemeRuleSet {
  minAge?: number;
  maxAge?: number;
  requiredMaritalStatus?: MaritalStatus[];
  requiredSex?: Sex[];
  requiredOccupations?: Occupation[];
  minLandAcres?: number;
  maxLandAcres?: number;
  requiresFarmerOrLand?: boolean;
  requiresChildrenOrStudents?: boolean;
  maxAnnualIncomeInr?: number;
  vulnerableOrBplEligible?: boolean;
  prefersBankAccount?: boolean;
  requiredStates?: string[];
}

export interface Scheme {
  id: string;
  stateCode?: 'ALL' | 'KA' | 'MH' | 'TN' | 'MP';
  name: LocalizedText;
  benefit_type: 'pension' | 'food' | 'farmer_income' | 'scholarship' | 'health' | 'lpg_energy';
  annual_value_inr: number | null;
  coverage_note?: LocalizedText;
  rules: SchemeRuleSet;
  required_documents: DocumentType[];
  office_to_visit: LocalizedText;
  source_url: string;
  last_checked_date: string;
  todo_note?: string;
  note: LocalizedText;
}

export interface MatchedScheme {
  scheme: Scheme;
  status: 'matched' | 'likely';
  reasons: LocalizedText[];
  uncertain: LocalizedText[];
  annualValueInr: number;
  isUpToAmount?: boolean;
  memberBreakdown: { label: string; annualValueInr: number }[];
}

export type DocumentType =
  | 'aadhaar'
  | 'ration_card'
  | 'bank_passbook'
  | 'land_record'
  | 'widow_certificate'
  | 'income_certificate'
  | 'school_bonafide';

export interface DocumentEntry {
  type: DocumentType;
  label: string;
  present: boolean;
  holderName: string;
  dob: string;
  address: string;
  maskedId: string;
  ocrConfidence?: number;
  rawOcrText?: string;
  unreadableWarning?: string;
  previewUrl?: string;
}

export interface SampleDocumentSet {
  id: string;
  title: LocalizedText;
  subtitle: LocalizedText;
  documents: Record<DocumentType, DocumentEntry>;
}

export interface DocumentIssue {
  id: string;
  severity: 'error' | 'warning';
  code: 'name_mismatch' | 'dob_conflict' | 'address_conflict' | 'missing_document' | 'unreadable_doc';
  field: string;
  title: string;
  message: string;
  fix: string;
  affectedSchemes: string[];
}

export interface DocumentCheckSummary {
  issues: DocumentIssue[];
  passedChecks: string[];
  readyCount: number;
  totalRequired: number;
}

export type FormFieldType = 'text' | 'number' | 'date' | 'phone' | 'choice' | 'sensitive';

export interface FormFieldChoice {
  value: string;
  label: LocalizedText;
}

export interface FormFieldDef {
  id: string;
  shared_key: keyof CommonProfile;
  label: LocalizedText;
  voice_question: LocalizedText;
  type: FormFieldType;
  required: boolean;
  sensitive?: boolean;
  source_doc?: DocumentType;
  choices?: FormFieldChoice[];
}

export interface FormSectionDef {
  id: 'personal' | 'family' | 'land' | 'bank' | 'documents';
  title: LocalizedText;
  fields: FormFieldDef[];
}

export interface TypicalWaitInfo {
  min_days: number | null;
  max_days: number | null;
  range_text: LocalizedText;
  wait_note: LocalizedText;
  what_to_do_if_delayed: LocalizedText;
  confidence: 'sourced' | 'varies';
  todo?: string;
}

export interface SchemeFormSchema {
  scheme_id: string;
  sheet_title: LocalizedText;
  source_url: string;
  last_checked_date: string;
  model_note: string;
  typical_wait: TypicalWaitInfo;
  sections: FormSectionDef[];
}

export type ReadinessColor = 'green' | 'amber' | 'red';

export interface SchemeReadiness {
  schemeId: string;
  percent: number;
  color: ReadinessColor;
  filledRequired: number;
  totalRequired: number;
  missingFieldLabels: string[];
  docIssues: DocumentIssue[];
  reasons: string[];
}

export type VerifyStatus = 'unchecked' | 'right' | 'wrong';

export interface VerifyCounts {
  total: number;
  rightCount: number;
  wrongCount: number;
  uncheckedCount: number;
  unlocked: boolean;
}

export interface OCRFieldConflict {
  fieldId: string;
  sharedKey: keyof CommonProfile;
  spokenValue: string;
  ocrValue: string;
  docType: DocumentType;
}

export type ApplicationStatus = 'prepared' | 'applied' | 'follow_up' | 'done';

export interface TrackedApplication {
  schemeId: string;
  schemeName: string;
  status: ApplicationStatus;
  saathiRef: string;
  appliedDate?: string;
  expectedWindowStart?: string;
  expectedWindowEnd?: string;
  followUpDate?: string;
  office: string;
  updatedAt: string;
}

export interface TeachBackEvaluation {
  matched: boolean;
  userAnswer: string;
  feedback: string;
}

import { createContext, useContext, useReducer, type Dispatch, type ReactNode } from 'react';
import { SAMPLE_DOCUMENT_SETS } from '../data/sampleDocs';
import type {
  AppScreen,
  ApplicationStatus,
  CommonProfile,
  DocumentEntry,
  DocumentType,
  FollowUpField,
  LanguageCode,
  TeachBackEvaluation,
  TextSizePreset,
  ThemeId,
  TrackedApplication,
  VerifyStatus,
  VoiceOrbState,
  VoicePackId,
  VoicePreset
} from '../types';

const STORAGE_KEY = 'voice-scheme-saathi-saved-v3';
const SETTINGS_KEY = 'voice-scheme-saathi-settings-v1';

export interface AppSettings {
  theme: ThemeId;
  voiceName: string;
  voicePreset: VoicePreset;
  voicePack?: VoicePackId;
  textSize: TextSizePreset;
  soundCues: boolean;
  hapticsEnabled: boolean;
  onboardingSeen: boolean;
}

export interface AppState extends AppSettings {
  screen: AppScreen;
  returnScreen: AppScreen;
  language: LanguageCode;
  languageChosen: boolean;
  muted: boolean;
  helperMode: boolean;
  micUnavailable: boolean;
  missingVoiceNotifiedFor: LanguageCode[];
  orbState: VoiceOrbState;
  spokenWordIndex: number;
  transcript: string;
  saathiMessage: string;
  profile: CommonProfile;
  profileHistory: CommonProfile[];
  pendingConfirmKeys: (keyof CommonProfile)[];
  reaskingField: FollowUpField | null;
  speechFailCount: number;
  forceTapMode: boolean;
  scamAlertVisible: boolean;
  activeFormSchemeId: string;
  previewFieldReturnTo: string | null;
  justFilledNotice: { key: keyof CommonProfile; schemeIds: string[] } | null;
  verifiedFields: Record<string, VerifyStatus>;
  selectedDocSetId: string;
  documents: Record<DocumentType, DocumentEntry>;
  teachBackResult: TeachBackEvaluation | null;
  trackedApplications: TrackedApplication[];
  hasSavedSession: boolean;
  saveBannerMessage: string;
}

function cloneDocs(docs: Record<DocumentType, DocumentEntry>): Record<DocumentType, DocumentEntry> {
  return JSON.parse(JSON.stringify(docs)) as Record<DocumentType, DocumentEntry>;
}

const DEFAULT_DOC_SET = SAMPLE_DOCUMENT_SETS[0];

function defaultSettings(): AppSettings {
  return {
    theme: 'sunrise',
    voiceName: '',
    voicePreset: 'normal',
    voicePack: 'saathi_warm',
    textSize: 'normal',
    soundCues: false,
    hapticsEnabled: true,
    onboardingSeen: false
  };
}

function loadSettings(): AppSettings {
  const base = defaultSettings();
  if (typeof window === 'undefined') return base;
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (!raw) return base;
    return { ...base, ...(JSON.parse(raw) as Partial<AppSettings>) };
  } catch {
    return base;
  }
}

export function persistSettings(settings: AppSettings): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}

function buildDefaultState(): AppState {
  const settings = loadSettings();
  return {
    ...settings,
    screen: 'welcome',
    returnScreen: 'talk',
    language: 'en-IN',
    languageChosen: false,
    muted: false,
    helperMode: false,
    micUnavailable: false,
    missingVoiceNotifiedFor: [],
    orbState: 'idle',
    spokenWordIndex: -1,
    transcript: '',
    saathiMessage: '',
    profile: {},
    profileHistory: [],
    pendingConfirmKeys: [],
    reaskingField: null,
    speechFailCount: 0,
    forceTapMode: false,
    scamAlertVisible: false,
    activeFormSchemeId: 'ignwps',
    previewFieldReturnTo: null,
    justFilledNotice: null,
    verifiedFields: {},
    selectedDocSetId: DEFAULT_DOC_SET.id,
    documents: cloneDocs(DEFAULT_DOC_SET.documents),
    teachBackResult: null,
    trackedApplications: [],
    hasSavedSession: false,
    saveBannerMessage: ''
  };
}

function loadInitialState(): AppState {
  const base = buildDefaultState();
  if (typeof window === 'undefined') return base;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return base;
    const saved = JSON.parse(raw) as Partial<AppState>;
    return {
      ...base,
      ...saved,
      hasSavedSession: true
    };
  } catch {
    return base;
  }
}

export type AppAction =
  | { type: 'CHOOSE_LANGUAGE_AND_START'; language: LanguageCode; greeting: string }
  | { type: 'SET_LANGUAGE'; language: LanguageCode }
  | { type: 'DISMISS_ONBOARDING' }
  | { type: 'UPDATE_SETTINGS'; patch: Partial<AppSettings> }
  | { type: 'NAVIGATE'; screen: AppScreen }
  | { type: 'OPEN_SUBSCREEN'; screen: 'about' | 'settings' | 'applications' }
  | { type: 'CLOSE_SUBSCREEN' }
  | { type: 'TOGGLE_MUTE' }
  | { type: 'TOGGLE_HELPER_MODE' }
  | { type: 'SET_MIC_UNAVAILABLE'; unavailable: boolean }
  | { type: 'MARK_VOICE_NOTIFIED'; language: LanguageCode }
  | { type: 'SET_ORB_STATE'; orbState: VoiceOrbState }
  | { type: 'SET_SPOKEN_WORD'; wordIndex: number }
  | { type: 'SET_TRANSCRIPT'; transcript: string }
  | { type: 'SET_SAATHI_MESSAGE'; message: string }
  | {
      type: 'MERGE_PROFILE';
      patch: Partial<CommonProfile>;
      requireConfirmKeys?: (keyof CommonProfile)[];
    }
  | { type: 'CONFIRM_PENDING_FACTS' }
  | { type: 'REJECT_FIELD'; field: FollowUpField }
  | { type: 'UNDO_PROFILE' }
  | { type: 'SET_REASK_FIELD'; field: FollowUpField | null }
  | { type: 'RECORD_SPEECH_FAILURE' }
  | { type: 'RESET_SPEECH_FAILURE' }
  | { type: 'TRIGGER_SCAM_ALERT'; visible: boolean }
  | { type: 'SET_ACTIVE_FORM_SCHEME'; schemeId: string }
  | {
      type: 'SET_FORM_FIELD';
      key: keyof CommonProfile;
      value: CommonProfile[keyof CommonProfile];
      affectedSchemes: string[];
    }
  | { type: 'CLEAR_JUST_FILLED' }
  | { type: 'SET_FIELD_VERIFY'; fieldId: string; status: VerifyStatus }
  | { type: 'SET_PREVIEW_RETURN'; fieldId: string | null }
  | { type: 'SELECT_DOC_SET'; docSetId: string }
  | { type: 'UPDATE_DOC_ENTRY'; docType: DocumentType; patch: Partial<DocumentEntry> }
  | { type: 'SET_TEACHBACK_RESULT'; evaluation: TeachBackEvaluation }
  | { type: 'UPSERT_APPLICATION'; app: TrackedApplication }
  | { type: 'UPDATE_APPLICATION_STATUS'; schemeId: string; status: ApplicationStatus }
  | { type: 'SAVE_SESSION' }
  | { type: 'CLEAR_SAVED_SESSION' }
  | { type: 'RUN_DEMO'; language: LanguageCode }
  | { type: 'RESET_ALL' };

function extractSettings(s: AppState): AppSettings {
  return {
    theme: s.theme,
    voiceName: s.voiceName,
    voicePreset: s.voicePreset,
    voicePack: s.voicePack,
    textSize: s.textSize,
    soundCues: s.soundCues,
    hapticsEnabled: s.hapticsEnabled,
    onboardingSeen: s.onboardingSeen
  };
}

function saveSessionIfActive(next: AppState): void {
  if (!next.hasSavedSession || typeof window === 'undefined') return;
  try {
    const cleanDocs = cloneDocs(next.documents);
    for (const key of Object.keys(cleanDocs) as DocumentType[]) {
      delete cleanDocs[key].rawOcrText;
      delete cleanDocs[key].previewUrl;
    }
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        language: next.language,
        languageChosen: next.languageChosen,
        profile: next.profile,
        selectedDocSetId: next.selectedDocSetId,
        documents: cleanDocs,
        verifiedFields: next.verifiedFields,
        trackedApplications: next.trackedApplications
      })
    );
  } catch {
    // Ignore
  }
}

function reducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'CHOOSE_LANGUAGE_AND_START':
      return {
        ...state,
        language: action.language,
        languageChosen: true,
        screen: 'talk',
        saathiMessage: action.greeting
      };
    case 'SET_LANGUAGE':
      return { ...state, language: action.language, languageChosen: true };
    case 'DISMISS_ONBOARDING': {
      const next = { ...state, onboardingSeen: true };
      persistSettings(extractSettings(next));
      return next;
    }
    case 'UPDATE_SETTINGS': {
      const next = { ...state, ...action.patch };
      persistSettings(extractSettings(next));
      return next;
    }
    case 'NAVIGATE':
      return { ...state, screen: action.screen, saveBannerMessage: '' };
    case 'OPEN_SUBSCREEN':
      return {
        ...state,
        returnScreen:
          state.screen === 'about' || state.screen === 'settings' || state.screen === 'applications'
            ? state.returnScreen
            : state.screen,
        screen: action.screen
      };
    case 'CLOSE_SUBSCREEN':
      return { ...state, screen: state.returnScreen || 'talk' };
    case 'TOGGLE_MUTE':
      return { ...state, muted: !state.muted };
    case 'TOGGLE_HELPER_MODE':
      return { ...state, helperMode: !state.helperMode };
    case 'SET_MIC_UNAVAILABLE':
      return { ...state, micUnavailable: action.unavailable };
    case 'MARK_VOICE_NOTIFIED':
      if (state.missingVoiceNotifiedFor.includes(action.language)) return state;
      return {
        ...state,
        missingVoiceNotifiedFor: [...state.missingVoiceNotifiedFor, action.language]
      };
    case 'SET_ORB_STATE':
      return { ...state, orbState: action.orbState };
    case 'SET_SPOKEN_WORD':
      return { ...state, spokenWordIndex: action.wordIndex };
    case 'SET_TRANSCRIPT':
      return { ...state, transcript: action.transcript };
    case 'SET_SAATHI_MESSAGE':
      return { ...state, saathiMessage: action.message };
    case 'MERGE_PROFILE': {
      const nextProfile = { ...state.profile, ...action.patch };
      return {
        ...state,
        profileHistory: [...state.profileHistory, state.profile],
        profile: nextProfile,
        reaskingField: null,
        speechFailCount: 0,
        pendingConfirmKeys: action.requireConfirmKeys ?? state.pendingConfirmKeys
      };
    }
    case 'CONFIRM_PENDING_FACTS':
      return { ...state, pendingConfirmKeys: [] };
    case 'REJECT_FIELD': {
      const nextProfile = { ...state.profile };
      delete nextProfile[action.field];
      return {
        ...state,
        profileHistory: [...state.profileHistory, state.profile],
        profile: nextProfile,
        reaskingField: action.field,
        pendingConfirmKeys: state.pendingConfirmKeys.filter((k) => k !== action.field)
      };
    }
    case 'UNDO_PROFILE': {
      if (!state.profileHistory.length) return state;
      const previous = state.profileHistory[state.profileHistory.length - 1];
      return {
        ...state,
        profile: previous,
        profileHistory: state.profileHistory.slice(0, -1),
        pendingConfirmKeys: []
      };
    }
    case 'SET_REASK_FIELD':
      return { ...state, reaskingField: action.field, screen: 'talk' };
    case 'RECORD_SPEECH_FAILURE': {
      const nextCount = state.speechFailCount + 1;
      return {
        ...state,
        speechFailCount: nextCount,
        forceTapMode: nextCount >= 2 ? true : state.forceTapMode
      };
    }
    case 'RESET_SPEECH_FAILURE':
      return { ...state, speechFailCount: 0, forceTapMode: false };
    case 'TRIGGER_SCAM_ALERT':
      return { ...state, scamAlertVisible: action.visible };
    case 'SET_ACTIVE_FORM_SCHEME':
      return { ...state, activeFormSchemeId: action.schemeId };
    case 'SET_FORM_FIELD': {
      const nextProfile = { ...state.profile, [action.key]: action.value };
      const next = {
        ...state,
        profileHistory: [...state.profileHistory, state.profile],
        profile: nextProfile,
        justFilledNotice: { key: action.key, schemeIds: action.affectedSchemes }
      };
      saveSessionIfActive(next);
      return next;
    }
    case 'CLEAR_JUST_FILLED':
      return { ...state, justFilledNotice: null };
    case 'SET_FIELD_VERIFY': {
      const next = {
        ...state,
        verifiedFields: {
          ...state.verifiedFields,
          [action.fieldId]: action.status
        }
      };
      saveSessionIfActive(next);
      return next;
    }
    case 'SET_PREVIEW_RETURN':
      return { ...state, previewFieldReturnTo: action.fieldId };
    case 'SELECT_DOC_SET': {
      const found = SAMPLE_DOCUMENT_SETS.find((s) => s.id === action.docSetId) || DEFAULT_DOC_SET;
      return {
        ...state,
        selectedDocSetId: found.id,
        documents: cloneDocs(found.documents)
      };
    }
    case 'UPDATE_DOC_ENTRY':
      return {
        ...state,
        documents: {
          ...state.documents,
          [action.docType]: {
            ...state.documents[action.docType],
            ...action.patch
          }
        }
      };
    case 'SET_TEACHBACK_RESULT':
      return { ...state, teachBackResult: action.evaluation };
    case 'UPSERT_APPLICATION': {
      const exists = state.trackedApplications.some(
        (a) => a.schemeId === action.app.schemeId
      );
      const updated = exists
        ? state.trackedApplications.map((a) =>
            a.schemeId === action.app.schemeId ? action.app : a
          )
        : [...state.trackedApplications, action.app];
      const next = { ...state, trackedApplications: updated };
      saveSessionIfActive(next);
      return next;
    }
    case 'UPDATE_APPLICATION_STATUS': {
      const updated = state.trackedApplications.map((a) =>
        a.schemeId === action.schemeId
          ? { ...a, status: action.status, updatedAt: new Date().toISOString().slice(0, 10) }
          : a
      );
      const next = { ...state, trackedApplications: updated };
      saveSessionIfActive(next);
      return next;
    }
    case 'SAVE_SESSION': {
      const next = {
        ...state,
        hasSavedSession: true,
        saveBannerMessage: 'Saved on this phone'
      };
      saveSessionIfActive(next);
      return next;
    }
    case 'CLEAR_SAVED_SESSION': {
      if (typeof window !== 'undefined') {
        window.localStorage.removeItem(STORAGE_KEY);
      }
      return {
        ...state,
        hasSavedSession: false,
        saveBannerMessage: 'Cleared'
      };
    }
    case 'RUN_DEMO': {
      const demoTranscript: Record<LanguageCode, string> = {
        'en-IN':
          'My name is Lakshmi Devi, I am a widow, 62, farmer with 1 acre land, two school children, income 36000, I have a bank account.',
        'hi-IN':
          'मेरा नाम लक्ष्मी देवी है, मैं विधवा हूँ, उम्र 62 साल, 1 एकड़ ज़मीन, 2 स्कूल जाने वाले बच्चे, सालाना आय 36000 रुपये और बैंक खाता है।',
        'kn-IN':
          'ನನ್ನ ಹೆಸರು ಲಕ್ಷ್ಮಿ ದೇವಿ, ನಾನು ವಿಧವೆ, ವಯಸ್ಸು 62, 1 ಎಕರೆ ಭೂಮಿ, ಶಾಲೆಗೆ ಹೋಗುವ 2 ಮಕ್ಕಳು, ವಾರ್ಷಿಕ ಆದಾಯ 36000, ಬ್ಯಾಂಕ್ ಖಾತೆ ಇದೆ.'
      };
      const demoMsg: Record<LanguageCode, string> = {
        'en-IN': 'Sample household loaded (Lakshmi Devi, 62). Tap See my schemes to view matches and forms.',
        'hi-IN': 'नमूना परिवार जानकारी लोड हो गई है (लक्ष्मी देवी, 62)। योजनाएं और फ़ॉर्म देखने के लिए नीचे दबाएं।',
        'kn-IN': 'ಮಾದರಿ ಕುಟುಂಬ ವಿವರ ಲೋಡ್ ಆಗಿದೆ (ಲಕ್ಷ್ಮಿ ದೇವಿ, 62). ಯೋಜನೆಗಳು ಮತ್ತು ಅರ್ಜಿಗಳನ್ನು ನೋಡಲು ಕೆಳಗೆ ಒತ್ತಿ.'
      };
      return {
        ...state,
        language: action.language,
        languageChosen: true,
        onboardingSeen: true,
        screen: 'talk',
        transcript: demoTranscript[action.language],
        saathiMessage: demoMsg[action.language],
        profile: {
          fullName: 'Lakshmi Devi',
          age: 62,
          sex: 'female',
          maritalStatus: 'widow',
          occupation: 'farmer',
          landAcres: 1,
          childrenCount: 2,
          studentsCount: 2,
          householdSize: 3,
          annualIncomeInr: 36000,
          hasBankAccount: true,
          state: 'Karnataka',
          district: 'Bengaluru Rural',
          address: 'Ward 4, Hosakote Taluk, Bengaluru Rural',
          phone: '9876543210',
          dob: '1964-04-12'
        },
        pendingConfirmKeys: [],
        reaskingField: null,
        selectedDocSetId: DEFAULT_DOC_SET.id,
        documents: cloneDocs(DEFAULT_DOC_SET.documents),
        verifiedFields: {},
        activeFormSchemeId: 'ignwps'
      };
    }
    case 'RESET_ALL': {
      if (typeof window !== 'undefined') {
        window.localStorage.removeItem(STORAGE_KEY);
      }
      return buildDefaultState();
    }
    default:
      return state;
  }
}

const StoreContext = createContext<{ state: AppState; dispatch: Dispatch<AppAction> } | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, loadInitialState);
  return <StoreContext.Provider value={{ state, dispatch }}>{children}</StoreContext.Provider>;
}

export function useAppStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useAppStore must be used inside AppProvider');
  return ctx;
}

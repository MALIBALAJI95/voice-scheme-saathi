import type { DocumentType, LanguageCode } from '../types';

export const NATIVE_LANGUAGE_BUTTONS: Array<{
  code: LanguageCode;
  nativeLabel: string;
  greeting: string;
}> = [
  {
    code: 'hi-IN',
    nativeLabel: 'हिन्दी',
    greeting: 'नमस्ते, मैं साथी हूँ। अपने परिवार के बारे में बताइए।'
  },
  {
    code: 'kn-IN',
    nativeLabel: 'ಕನ್ನಡ',
    greeting: 'ನಮಸ್ತೆ, ನಾನು ಸಾಥಿ. ನಿಮ್ಮ ಕುಟುಂಬದ ಬಗ್ಗೆ ಹೇಳಿ.'
  },
  {
    code: 'en-IN',
    nativeLabel: 'English',
    greeting: 'Namaste, I am Saathi. Tell me about your family.'
  }
];

export const DOC_TYPE_LABELS: Record<DocumentType, Record<LanguageCode, string>> = {
  aadhaar: { 'en-IN': 'Aadhaar Card', 'hi-IN': 'आधार कार्ड', 'kn-IN': 'ಆಧಾರ್ ಕಾರ್ಡ್' },
  ration_card: { 'en-IN': 'Ration Card', 'hi-IN': 'राशन कार्ड', 'kn-IN': 'ರೇಷನ್ ಕಾರ್ಡ್' },
  bank_passbook: { 'en-IN': 'Bank Passbook', 'hi-IN': 'बैंक पासबुक', 'kn-IN': 'ಬ್ಯಾಂಕ್ ಪಾಸ್‌ಬುಕ್' },
  land_record: {
    'en-IN': 'Land Record (RTC / Khatauni)',
    'hi-IN': 'ज़मीन के कागज़ (खतौनी / RTC)',
    'kn-IN': 'ಭೂ ದಾಖಲೆ (RTC / ಪಹಣಿ)'
  },
  widow_certificate: {
    'en-IN': 'Widow / Death Certificate',
    'hi-IN': 'विधवा / मृत्यु प्रमाण पत्र',
    'kn-IN': 'ವಿಧವಾ / ಮರಣ ಪ್ರಮಾಣಪತ್ರ'
  },
  income_certificate: {
    'en-IN': 'Income Certificate',
    'hi-IN': 'आय प्रमाण पत्र',
    'kn-IN': 'ಆದಾಯ ಪ್ರಮಾಣಪತ್ರ'
  },
  school_bonafide: {
    'en-IN': 'School Bonafide / ID',
    'hi-IN': 'स्कूल बोनाफाइड',
    'kn-IN': 'ಶಾಲಾ ಬೋನಾಫೈಡ್'
  }
};

export const UI_STRINGS = {
  appName: {
    'en-IN': 'Voice Scheme Saathi',
    'hi-IN': 'वॉइस स्कीम साथी',
    'kn-IN': 'ವಾಯ್ಸ್ ಸ್ಕೀಮ್ ಸಾಥಿ'
  },
  welcomeGreeting: {
    'en-IN': 'Namaste, I am Saathi. Tell me about your family.',
    'hi-IN': 'नमस्ते, मैं साथी हूँ। अपने परिवार के बारे में बताइए।',
    'kn-IN': 'ನಮಸ್ತೆ, ನಾನು ಸಾಥಿ. ನಿಮ್ಮ ಕುಟುಂಬದ ಬಗ್ಗೆ ಹೇಳಿ.'
  },
  welcomeSubtitle: {
    'en-IN': 'Choose your language to begin',
    'hi-IN': 'शुरू करने के लिए अपनी भाषा चुनें',
    'kn-IN': 'ಪ್ರಾರಂಭಿಸಲು ನಿಮ್ಮ ಭಾಷೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ'
  },
  back: {
    'en-IN': 'Back',
    'hi-IN': 'पीछे',
    'kn-IN': 'ಹಿಂದಕ್ಕೆ'
  },
  about: {
    'en-IN': 'About',
    'hi-IN': 'जानकारी',
    'kn-IN': 'ಮಾಹಿತಿ'
  },
  tapAndSpeak: {
    'en-IN': 'Tap and speak',
    'hi-IN': 'टैप करके बोलें',
    'kn-IN': 'ಟ್ಯಾಪ್ ಮಾಡಿ ಮಾತನಾಡಿ'
  },
  listeningAutoStop: {
    'en-IN': 'Listening... pause when finished',
    'hi-IN': 'सुन रही हूँ... रुकने पर अपने आप बंद होगा',
    'kn-IN': 'ಕೇಳುತ್ತಿದ್ದೇನೆ... ನಿಲ್ಲಿಸಿದಾಗ ತಾನಾಗಿಯೇ ಮುಗಿಯುತ್ತದೆ'
  },
  typeInstead: {
    'en-IN': 'Type instead',
    'hi-IN': 'लिखकर बताएं',
    'kn-IN': 'ಟೈಪ್ ಮಾಡಿ'
  },
  send: {
    'en-IN': 'Send',
    'hi-IN': 'भेजें',
    'kn-IN': 'ಕಳುಹಿಸಿ'
  },
  listen: {
    'en-IN': 'Listen',
    'hi-IN': 'सुनें',
    'kn-IN': 'ಕೇಳಿ'
  },
  replay: {
    'en-IN': 'Listen again',
    'hi-IN': 'फिर से सुनें',
    'kn-IN': 'ಮತ್ತೆ ಕೇಳಿ'
  },
  yes: {
    'en-IN': 'Yes',
    'hi-IN': 'हाँ',
    'kn-IN': 'ಹೌದು'
  },
  no: {
    'en-IN': 'No',
    'hi-IN': 'नहीं',
    'kn-IN': 'ಇಲ್ಲ'
  },
  undo: {
    'en-IN': 'Undo',
    'hi-IN': 'वापस लें',
    'kn-IN': 'ಹಿಂದಿನದು'
  },
  didIUnderstand: {
    'en-IN': 'Did I understand?',
    'hi-IN': 'क्या मैंने सही समझा?',
    'kn-IN': 'ನಾನು ಸರಿಯಾಗಿ ಅರ್ಥಮಾಡಿಕೊಂಡೆನಾ?'
  },
  couldNotHear: {
    'en-IN': 'I could not hear you. Please try again or type.',
    'hi-IN': 'मैं साफ़ सुन नहीं पाई। कृपया फिर से बोलें या टाइप करें।',
    'kn-IN': 'ನನಗೆ ಸ್ಪಷ್ಟವಾಗಿ ಕೇಳಿಸಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಹೇಳಿ ಅಥವಾ ಟೈಪ್ ಮಾಡಿ.'
  },
  micUnavailable: {
    'en-IN': 'Microphone is off here. Tap the keyboard icon or buttons below.',
    'hi-IN': 'यहाँ माइक बंद है। नीचे कीबोर्ड बटन या विकल्प चुनें।',
    'kn-IN': 'ಇಲ್ಲಿ ಮೈಕ್ ಆಫ್ ಆಗಿದೆ. ಕೆಳಗಿನ ಕೀಬೋರ್ಡ್ ಅಥವಾ ಬಟನ್ ಬಳಸಿ.'
  },
  talkStarterPrompt: {
    'en-IN': 'Tell me your age, work, land, or children.',
    'hi-IN': 'अपनी उम्र, काम, ज़मीन या बच्चों के बारे में बताएं।',
    'kn-IN': 'ನಿಮ್ಮ ವಯಸ್ಸು, ಕೆಲಸ, ಭೂಮಿ ಅಥವಾ ಮಕ್ಕಳ ಬಗ್ಗೆ ಹೇಳಿ.'
  },
  seeMySchemes: {
    'en-IN': 'See my schemes',
    'hi-IN': 'मेरी योजनाएं देखें',
    'kn-IN': 'ನನ್ನ ಯೋಜನೆಗಳನ್ನು ನೋಡಿ'
  },
  aboutPerYearPrefix: {
    'en-IN': 'About',
    'hi-IN': 'लगभग',
    'kn-IN': 'ಸುಮಾರು'
  },
  perYear: {
    'en-IN': 'per year',
    'hi-IN': 'सालाना',
    'kn-IN': 'ವರ್ಷಕ್ಕೆ'
  },
  upTo: {
    'en-IN': 'Up to',
    'hi-IN': 'अधिकतम',
    'kn-IN': 'ಗರಿಷ್ಠ'
  },
  confirmedTotalTitle: {
    'en-IN': 'Confirmed yearly help you can get',
    'hi-IN': 'पक्की योजनाओं से सालाना मदद',
    'kn-IN': 'ಖಚಿತ ಯೋಜನೆಗಳಿಂದ ವಾರ್ಷಿಕ ನೆರವು'
  },
  maybeCheckThese: {
    'en-IN': 'Maybe, check these',
    'hi-IN': 'ये भी मिल सकती हैं, जांचें',
    'kn-IN': 'ಇವುಗಳನ್ನೂ ಪರಿಶೀಲಿಸಿ'
  },
  fillMyForm: {
    'en-IN': 'Fill my form',
    'hi-IN': 'मेरा फ़ॉर्म भरें',
    'kn-IN': 'ನನ್ನ ಅರ್ಜಿ ತುಂಬಿ'
  },
  myFormsTitle: {
    'en-IN': 'Saathi Application Sheet',
    'hi-IN': 'साथी आवेदन पत्र',
    'kn-IN': 'ಸಾಥಿ ಅರ್ಜಿ ಪತ್ರ'
  },
  helperMode: {
    'en-IN': 'Helper mode',
    'hi-IN': 'सहायक मोड',
    'kn-IN': 'ಸಹಾಯಕ ಮೋಡ್'
  },
  sensitiveWarn: {
    'en-IN': 'People near you may hear this. Scan or type if you prefer.',
    'hi-IN': 'आसपास के लोग यह नंबर सुन सकते हैं। चाहें तो स्कैन करें या टाइप करें।',
    'kn-IN': 'ಹತ್ತಿರದವರು ಇದನ್ನು ಕೇಳಬಹುದು. ಬೇಕಾದರೆ ಸ್ಕ್ಯಾನ್ ಅಥವಾ ಟೈಪ್ ಮಾಡಿ.'
  },
  spellIt: {
    'en-IN': 'Spell it',
    'hi-IN': 'अक्षर बोलें',
    'kn-IN': 'ಅಕ್ಷರ ಹೇಳಿ'
  },
  scanFromId: {
    'en-IN': 'Scan from my ID',
    'hi-IN': 'कार्ड से स्कैन करें',
    'kn-IN': 'ಕಾರ್ಡ್ ಸ್ಕ್ಯಾನ್ ಮಾಡಿ'
  },
  checkFormsBtn: {
    'en-IN': 'Check before applying',
    'hi-IN': 'आवेदन से पहले जांचें',
    'kn-IN': 'ಸಲ್ಲಿಸುವ ಮೊದಲು ಪರಿಶೀಲಿಸಿ'
  },
  scamShield: {
    'en-IN': 'Applying is free. Do not pay anyone.',
    'hi-IN': 'आवेदन बिल्कुल मुफ़्त है। किसी को पैसे न दें।',
    'kn-IN': 'ಅರ್ಜಿ ಸಲ್ಲಿಸುವುದು ಉಚಿತ. ಯಾರಿಗೂ ಹಣ ನೀಡಬೇಡಿ.'
  },
  scamShieldWarn: {
    'en-IN': 'Applying is free. Never pay any agent, middleman, or extra fees.',
    'hi-IN': 'आवेदन बिल्कुल मुफ़्त है। किसी एजेंट या दलाल को कोई फीस या पैसे न दें।',
    'kn-IN': 'ಅರ್ಜಿ ಉಚಿತ. ಯಾವುದೇ ಏಜೆಂಟ್ ಅಥವಾ ಮಧ್ಯವರ್ತಿಗೆ ಹಣ ಕೊಡಬೇಡಿ.'
  },
  takeWithMeBtn: {
    'en-IN': 'Take with me',
    'hi-IN': 'साथ ले जाएं (प्रिंट / शेयर)',
    'kn-IN': 'ಜೊತೆಗೆ ತೆಗೆದುಕೊಳ್ಳಿ'
  },
  printSheets: {
    'en-IN': 'Print / Save PDF',
    'hi-IN': 'प्रिंट / PDF सहेजें',
    'kn-IN': 'ಪ್ರಿಂಟ್ / PDF ಉಳಿಸಿ'
  },
  shareWhatsApp: {
    'en-IN': 'Share on WhatsApp',
    'hi-IN': 'WhatsApp पर भेजें',
    'kn-IN': 'WhatsApp ನಲ್ಲಿ ಹಂಚಿ'
  },
  listenChecklist: {
    'en-IN': 'Listen to checklist',
    'hi-IN': 'सूची सुनें',
    'kn-IN': 'ಪಟ್ಟಿಯನ್ನು ಕೇಳಿ'
  },
  whatToSayTitle: {
    'en-IN': '3 simple lines to say at the counter',
    'hi-IN': 'काउंटर पर बोलने के लिए 3 आसान बातें',
    'kn-IN': 'ಕೌಂಟರ್‌ನಲ್ಲಿ ಹೇಳಲು 3 ಸರಳ ಮಾತುಗಳು'
  },
  counterLines: {
    'en-IN': [
      'Namaste, I have filled my details on this sheet. Please help me submit it.',
      'Please check my documents and tell me if anything needs correction.',
      'Please give me my free acknowledgement receipt number.'
    ],
    'hi-IN': [
      'नमस्ते, मैंने अपनी सारी जानकारी इस कागज़ पर भर ली है। कृपया मेरा आवेदन जमा कर दें।',
      'कृपया मेरे कागज़ देख लें कि कहीं नाम या तारीख में अंतर तो नहीं है।',
      'कृपया मुझे आवेदन जमा होने की मुफ़्त रसीद नंबर दे दें।'
    ],
    'kn-IN': [
      'ನಮಸ್ತೆ, ನನ್ನ ಎಲ್ಲಾ ವಿವರಗಳನ್ನು ಈ ಹಾಳೆಯಲ್ಲಿ ತುಂಬಿದ್ದೇನೆ. ದಯವಿಟ್ಟು ಅರ್ಜಿ ಸಲ್ಲಿಸಲು ಸಹಾಯ ಮಾಡಿ.',
      'ದಯವಿಟ್ಟು ನನ್ನ ದಾಖಲೆಗಳಲ್ಲಿ ಹೆಸರು ಅಥವಾ ದಿನಾಂಕ ತಪ್ಪಿದೆಯೇ ಎಂದು ಪರಿಶೀಲಿಸಿ.',
      'ದಯವಿಟ್ಟು ನನಗೆ ಉಚಿತ ಸ್ವೀಕೃತಿ ರಸೀದಿ ಸಂಖ್ಯೆ ಕೊಡಿ.'
    ]
  },
  teachBackPrompt: {
    'en-IN': 'Please tell me your age and land in your own words.',
    'hi-IN': 'कृपया अपने शब्दों में अपनी उम्र और ज़मीन बताएं।',
    'kn-IN': 'ದಯವಿಟ್ಟು ನಿಮ್ಮ ವಯಸ್ಸು ಮತ್ತು ಭೂಮಿಯನ್ನು ನಿಮ್ಮ ಮಾತುಗಳಲ್ಲಿ ಹೇಳಿ.'
  },
  trySampleSentence: {
    'en-IN': 'Try sample',
    'hi-IN': 'नमूना बोलें',
    'kn-IN': 'ಮಾದರಿ ಪ್ರಯತ್ನಿಸಿ'
  }
} as const;

export function t(
  entry: Record<LanguageCode, string>,
  lang: LanguageCode
): string {
  return entry[lang] || entry['en-IN'];
}

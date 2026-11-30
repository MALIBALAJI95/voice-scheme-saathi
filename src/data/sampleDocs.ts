import type { DocumentEntry, DocumentType, SampleDocumentSet } from '../types';

function makeEmptyDoc(type: DocumentType, label: string): DocumentEntry {
  return {
    type,
    label,
    present: false,
    holderName: '',
    dob: '',
    address: '',
    maskedId: ''
  };
}

export const SAMPLE_DOCUMENT_SETS: SampleDocumentSet[] = [
  {
    id: 'lakshmi_mismatch',
    title: {
      'en-IN': 'Lakshmi Devi — Name Mismatch',
      'hi-IN': 'लक्ष्मी देवी — नाम में अंतर',
      'kn-IN': 'ಲಕ್ಷ್ಮಿ ದೇವಿ — ಹೆಸರು ವ್ಯತ್ಯಾಸ'
    },
    subtitle: {
      'en-IN': 'Aadhaar says "Lakshmi Devi", Ration Card says "Laxmi Devi K"',
      'hi-IN': 'आधार में "Lakshmi Devi", राशन कार्ड में "Laxmi Devi K"',
      'kn-IN': 'ಆಧಾರ್‌ನಲ್ಲಿ "Lakshmi Devi", ರೇಷನ್ ಕಾರ್ಡ್‌ನಲ್ಲಿ "Laxmi Devi K"'
    },
    documents: {
      aadhaar: {
        type: 'aadhaar',
        label: 'Aadhaar Card',
        present: true,
        holderName: 'Lakshmi Devi',
        dob: '1964-04-12',
        address: 'Ward 4, Hosakote Taluk, Bengaluru Rural, Karnataka',
        maskedId: 'XXXX-XXXX-4821'
      },
      ration_card: {
        type: 'ration_card',
        label: 'Ration Card',
        present: true,
        holderName: 'Laxmi Devi K',
        dob: '1964-04-12',
        address: 'Ward 4, Hosakote, Bengaluru Rural, Karnataka',
        maskedId: 'XXXX-2014'
      },
      bank_passbook: {
        type: 'bank_passbook',
        label: 'Bank Passbook',
        present: true,
        holderName: 'Lakshmi Devi',
        dob: '1964-04-12',
        address: 'Hosakote, Bengaluru Rural, Karnataka',
        maskedId: 'XXXX-7730'
      },
      land_record: {
        type: 'land_record',
        label: 'Land Record (RTC)',
        present: true,
        holderName: 'Lakshmi Devi',
        dob: '1964',
        address: 'Sy No 42/2, Hosakote, Bengaluru Rural',
        maskedId: 'XXXX-BLR'
      },
      widow_certificate: {
        type: 'widow_certificate',
        label: 'Widow / Death Certificate',
        present: true,
        holderName: 'Lakshmi Devi',
        dob: '1964-04-12',
        address: 'Hosakote, Karnataka',
        maskedId: 'XXXX-1084'
      },
      income_certificate: {
        type: 'income_certificate',
        label: 'Income Certificate',
        present: true,
        holderName: 'Lakshmi Devi',
        dob: '1964',
        address: 'Hosakote, Karnataka',
        maskedId: 'XXXX-8832'
      },
      school_bonafide: {
        type: 'school_bonafide',
        label: 'School Bonafide',
        present: true,
        holderName: 'Lakshmi Devi (Guardian)',
        dob: '2012-06-10',
        address: 'Govt High School, Hosakote',
        maskedId: 'XXXX-0319'
      }
    }
  },
  {
    id: 'ramesh_farmer_mismatch',
    title: {
      'en-IN': 'Ramesh Gowda — Farmer Record Mismatch',
      'hi-IN': 'रमेश गौड़ा — भूमि रिकॉर्ड अंतर',
      'kn-IN': 'ರಮೇಶ್ ಗೌಡ — ಭೂ ದಾಖಲೆ ವ್ಯತ್ಯಾಸ'
    },
    subtitle: {
      'en-IN': 'Land RTC has initials "Ramesh B G" & DOB year differs',
      'hi-IN': 'खतौनी में नाम "Ramesh B G" और जन्म वर्ष अलग है',
      'kn-IN': 'RTC ಯಲ್ಲಿ "Ramesh B G" ಮತ್ತು ಜನ್ಮ ವರ್ಷದಲ್ಲಿ ವ್ಯತ್ಯಾಸವಿದೆ'
    },
    documents: {
      aadhaar: {
        type: 'aadhaar',
        label: 'Aadhaar Card',
        present: true,
        holderName: 'Ramesh Gowda',
        dob: '1980-08-19',
        address: 'Kerehalli Village, Mandya, Karnataka',
        maskedId: 'XXXX-XXXX-6190'
      },
      ration_card: {
        type: 'ration_card',
        label: 'Ration Card',
        present: true,
        holderName: 'Ramesh Gowda',
        dob: '1980-08-19',
        address: 'Kerehalli, Mandya, Karnataka',
        maskedId: 'XXXX-0198'
      },
      bank_passbook: {
        type: 'bank_passbook',
        label: 'Bank Passbook',
        present: true,
        holderName: 'Ramesh Gowda',
        dob: '1980-08-19',
        address: 'Mandya, Karnataka',
        maskedId: 'XXXX-5512'
      },
      land_record: {
        type: 'land_record',
        label: 'Land Record (RTC)',
        present: true,
        holderName: 'Ramesh B G',
        dob: '1977-01-01',
        address: 'Old Colony, Hassan, Karnataka',
        maskedId: 'XXXX-MDY'
      },
      widow_certificate: makeEmptyDoc('widow_certificate', 'Widow / Death Certificate'),
      income_certificate: {
        type: 'income_certificate',
        label: 'Income Certificate',
        present: true,
        holderName: 'Ramesh Gowda',
        dob: '1980',
        address: 'Mandya, Karnataka',
        maskedId: 'XXXX-2290'
      },
      school_bonafide: makeEmptyDoc('school_bonafide', 'School Bonafide')
    }
  },
  {
    id: 'mohan_missing_paper',
    title: {
      'en-IN': 'Mohan Lal — Missing Required Papers',
      'hi-IN': 'मोहन लाल — ज़रूरी कागज़ गायब हैं',
      'kn-IN': 'ಮೋಹನ್ ಲಾಲ್ — ಅಗತ್ಯ ದಾಖಲೆಗಳು ಇಲ್ಲ'
    },
    subtitle: {
      'en-IN': 'Missing Ration Card and Income Certificate',
      'hi-IN': 'राशन कार्ड और आय प्रमाण पत्र उपलब्ध नहीं है',
      'kn-IN': 'ರೇಷನ್ ಕಾರ್ಡ್ ಮತ್ತು ಆದಾಯ ಪ್ರಮಾಣಪತ್ರ ಇಲ್ಲ'
    },
    documents: {
      aadhaar: {
        type: 'aadhaar',
        label: 'Aadhaar Card',
        present: true,
        holderName: 'Mohan Lal',
        dob: '1958-03-04',
        address: 'Mohalla Ramnagar, Sitapur, Uttar Pradesh',
        maskedId: 'XXXX-XXXX-3104'
      },
      ration_card: makeEmptyDoc('ration_card', 'Ration Card'),
      bank_passbook: {
        type: 'bank_passbook',
        label: 'Bank Passbook',
        present: true,
        holderName: 'Mohan Lal',
        dob: '1958-03-04',
        address: 'Sitapur, Uttar Pradesh',
        maskedId: 'XXXX-9081'
      },
      land_record: makeEmptyDoc('land_record', 'Land Record (RTC)'),
      widow_certificate: makeEmptyDoc('widow_certificate', 'Widow / Death Certificate'),
      income_certificate: makeEmptyDoc('income_certificate', 'Income Certificate'),
      school_bonafide: makeEmptyDoc('school_bonafide', 'School Bonafide')
    }
  },
  {
    id: 'clean_verified_set',
    title: {
      'en-IN': 'Sunita Verma — All Papers Clean',
      'hi-IN': 'सुनीता वर्मा — सभी कागज़ सही हैं',
      'kn-IN': 'ಸುನೀತಾ ವರ್ಮಾ — ಎಲ್ಲಾ ದಾಖಲೆಗಳು ಸರಿಯಾಗಿವೆ'
    },
    subtitle: {
      'en-IN': 'Names, dates, and addresses match across all papers',
      'hi-IN': 'सभी कागज़ों में नाम, जन्मतिथि और पता मेल खाता है',
      'kn-IN': 'ಎಲ್ಲಾ ದಾಖಲೆಗಳಲ್ಲಿ ಹೆಸರು, ದಿನಾಂಕ ಮತ್ತು ವಿಳಾಸ ಸರಿಯಾಗಿದೆ'
    },
    documents: {
      aadhaar: {
        type: 'aadhaar',
        label: 'Aadhaar Card',
        present: true,
        holderName: 'Sunita Verma',
        dob: '1965-11-20',
        address: 'Village Rampur, Barabanki, Uttar Pradesh',
        maskedId: 'XXXX-XXXX-7742'
      },
      ration_card: {
        type: 'ration_card',
        label: 'Ration Card',
        present: true,
        holderName: 'Sunita Verma',
        dob: '1965-11-20',
        address: 'Rampur, Barabanki, Uttar Pradesh',
        maskedId: 'XXXX-1029'
      },
      bank_passbook: {
        type: 'bank_passbook',
        label: 'Bank Passbook',
        present: true,
        holderName: 'Sunita Verma',
        dob: '1965-11-20',
        address: 'Rampur, Barabanki, Uttar Pradesh',
        maskedId: 'XXXX-1190'
      },
      land_record: {
        type: 'land_record',
        label: 'Land Record',
        present: true,
        holderName: 'Sunita Verma',
        dob: '1965',
        address: 'Rampur, Barabanki',
        maskedId: 'XXXX-19UP'
      },
      widow_certificate: {
        type: 'widow_certificate',
        label: 'Widow Certificate',
        present: true,
        holderName: 'Sunita Verma',
        dob: '1965-11-20',
        address: 'Rampur, Barabanki, Uttar Pradesh',
        maskedId: 'XXXX-0903'
      },
      income_certificate: {
        type: 'income_certificate',
        label: 'Income Certificate',
        present: true,
        holderName: 'Sunita Verma',
        dob: '1965',
        address: 'Rampur, Barabanki, Uttar Pradesh',
        maskedId: 'XXXX-0441'
      },
      school_bonafide: {
        type: 'school_bonafide',
        label: 'School Bonafide',
        present: true,
        holderName: 'Sunita Verma (Guardian)',
        dob: '2013-02-14',
        address: 'Govt Primary School, Rampur',
        maskedId: 'XXXX-0072'
      }
    }
  }
];

import {
  SCHEMES,
  SUPPORTED_LANGUAGES,
  formatRequiredDocsForSpeech,
  getAllFieldsForScheme,
  getNextMissingField,
  getSchemeById,
  normalizeLanguageCode,
} from '../data/schemes.js';
import { evaluateSchemeEligibility } from '../utils/eligibilityRules.js';

export const GEMINI_STORAGE_KEY = 'gov_assistant_gemini_key';

export const CONTINUOUS_LANGUAGE_SWITCH_GREETINGS = {
  'en-IN':
    'Sure, I will speak in English from now on. I can help you apply for PM Vidyalaxmi, PM-KISAN, PM Ujjwala, PM Jan Dhan, Ayushman Bharat, or PM Awas Yojana.',
  'hi-IN':
    'जी बिल्कुल, अब से मैं हिंदी में बात करूँगी। आप पीएम विद्यालक्ष्मी, पीएम किसान, उज्ज्वला योजना, जन धन योजना, आयुष्मान भारत, या पीएम आवास योजना में से किसका फ़ॉर्म भरना चाहते हैं?',
  'mr-IN':
    'हो नक्कीच, आतापासून मी मराठीत बोलेन. तुम्हाला पीएम विद्यालक्ष्मी, पीएम किसान, उज्ज्वला योजना, जन धन योजना, आयुष्मान भारत, की पीएम आवास योजना यापैकी कोणता अर्ज भरायचा आहे?',
  bh: 'प्रणाम! अब हम भोजपुरी में बात करब। रउआ पीएम विद्यालक्ष्मी, पीएम किसान, उज्ज्वला योजना, जन धन योजना, आयुष्मान भारत, या पीएम आवास योजना में से कौन योजना खातिर आवेदन करे के चाहत बानी?',
};

export function getContinuousLanguageSwitchGreeting(lang) {
  const normalized = normalizeLanguageCode(lang);
  return CONTINUOUS_LANGUAGE_SWITCH_GREETINGS[normalized] || CONTINUOUS_LANGUAGE_SWITCH_GREETINGS['en-IN'];
}

try {
  if (typeof localStorage !== 'undefined' && !localStorage.getItem(GEMINI_STORAGE_KEY)) {
    const legacyKey = localStorage.getItem('janvaani_gemini_key');
    if (legacyKey) localStorage.setItem(GEMINI_STORAGE_KEY, legacyKey);
  }
} catch {
  // Ignore localStorage migration errors
}

const PRIMARY_MODEL = 'gemini-3.6-flash';
const FALLBACK_MODEL = 'gemini-3.5-flash-lite';

function getGeminiEndpoint(modelName) {
  return `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent`;
}

const RESPONSE_JSON_SCHEMA = {
  type: 'object',
  properties: {
    detected_language: {
      type: 'string',
      enum: ['hi-IN', 'mr-IN', 'bh', 'en-IN'],
    },
    intent: {
      type: 'string',
      enum: [
        'select_scheme',
        'fill_fields',
        'command',
        'confirm_submit',
        'check_status',
        'general_help',
      ],
    },
    scheme_id: {
      type: ['string', 'null'],
      enum: [
        'pm_vidyalaxmi',
        'pm_kisan',
        'pm_ujjwala',
        'pm_jandhan',
        'ayushman_bharat',
        'pm_awas',
        null,
      ],
    },
    field_updates: {
      type: 'object',
      additionalProperties: { type: 'string' },
    },
    command: {
      type: 'string',
      enum: [
        'none',
        'repeat',
        'speak_slower',
        'speak_faster',
        'undo_last',
        'next_page',
        'prev_page',
        'switch_language',
        'go_home',
        'toggle_large_text',
      ],
    },
    tracking_id_query: {
      type: ['string', 'null'],
    },
    spoken_reply: {
      type: 'string',
    },
  },
  required: [
    'detected_language',
    'intent',
    'scheme_id',
    'field_updates',
    'command',
    'tracking_id_query',
    'spoken_reply',
  ],
};

let latestVerifiedModelVersion = null;

export function getLatestModelVersion() {
  return latestVerifiedModelVersion;
}

export function clearLatestModelVersion() {
  latestVerifiedModelVersion = null;
}

export function resolveGeminiApiKey() {
  try {
    if (typeof localStorage !== 'undefined') {
      const localKey = localStorage.getItem(GEMINI_STORAGE_KEY)?.trim();
      if (localKey) return localKey;
    }
  } catch {
    // Ignore localStorage read errors
  }
  return import.meta.env?.VITE_GEMINI_API_KEY?.trim() || '';
}

export function getGeminiKeySource() {
  try {
    if (typeof localStorage !== 'undefined') {
      const localKey = localStorage.getItem(GEMINI_STORAGE_KEY)?.trim();
      if (localKey) return 'localStorage';
    }
  } catch {
    // Ignore localStorage read errors
  }
  if (import.meta.env?.VITE_GEMINI_API_KEY?.trim()) return 'env';
  return 'none';
}

const INDIAN_STATES = [
  { canonical: 'Andhra Pradesh', aliases: ['andhra pradesh', 'andhra', 'आंध्र प्रदेश', 'ஆந்திரா'] },
  { canonical: 'Arunachal Pradesh', aliases: ['arunachal pradesh', 'arunachal'] },
  { canonical: 'Assam', aliases: ['assam', 'असम'] },
  { canonical: 'Bihar', aliases: ['bihar', 'बिहार', 'பீகார்'] },
  { canonical: 'Chhattisgarh', aliases: ['chhattisgarh', 'छत्तीसगढ़'] },
  { canonical: 'Delhi', aliases: ['delhi', 'new delhi', 'दिल्ली', 'नई दिल्ली', 'டெல்லி'] },
  { canonical: 'Goa', aliases: ['goa', 'गोवा'] },
  { canonical: 'Gujarat', aliases: ['gujarat', 'गुजरात', 'குஜராத்'] },
  { canonical: 'Haryana', aliases: ['haryana', 'हरियाणा'] },
  { canonical: 'Himachal Pradesh', aliases: ['himachal pradesh', 'himachal', 'हिमाचल प्रदेश'] },
  { canonical: 'Jammu and Kashmir', aliases: ['jammu and kashmir', 'jammu', 'kashmir'] },
  { canonical: 'Jharkhand', aliases: ['jharkhand', 'झारखंड'] },
  { canonical: 'Karnataka', aliases: ['karnataka', 'कर्नाटक', 'கர்நாடகா'] },
  { canonical: 'Kerala', aliases: ['kerala', 'केरल', 'கேரளா'] },
  { canonical: 'Madhya Pradesh', aliases: ['madhya pradesh', 'mp', 'मध्य प्रदेश'] },
  { canonical: 'Maharashtra', aliases: ['maharashtra', 'महाराष्ट्र', 'மகாராஷ்டிரா'] },
  { canonical: 'Manipur', aliases: ['manipur'] },
  { canonical: 'Meghalaya', aliases: ['meghalaya'] },
  { canonical: 'Mizoram', aliases: ['mizoram'] },
  { canonical: 'Nagaland', aliases: ['nagaland'] },
  { canonical: 'Odisha', aliases: ['odisha', 'orissa', 'ओडिशा'] },
  { canonical: 'Punjab', aliases: ['punjab', 'पंजाब', 'பஞ்சாப்'] },
  { canonical: 'Rajasthan', aliases: ['rajasthan', 'राजस्थान', 'ராஜஸ்தான்'] },
  { canonical: 'Sikkim', aliases: ['sikkim'] },
  { canonical: 'Tamil Nadu', aliases: ['tamil nadu', 'tamilnadu', 'तमिलनाडु', 'தமிழ்நாடு', 'தமிழ் நாடு'] },
  { canonical: 'Telangana', aliases: ['telangana', 'तेलंगाना', 'தெலுங்கானா'] },
  { canonical: 'Tripura', aliases: ['tripura'] },
  { canonical: 'Uttar Pradesh', aliases: ['uttar pradesh', 'up', 'उत्तर प्रदेश', 'உத்தர பிரதேசம்'] },
  { canonical: 'Uttarakhand', aliases: ['uttarakhand', 'उत्तराखंड'] },
  { canonical: 'West Bengal', aliases: ['west bengal', 'bengal', 'पश्चिम बंगाल'] },
  { canonical: 'Puducherry', aliases: ['puducherry', 'pondicherry', 'புதுச்சேரி'] },
  { canonical: 'Chandigarh', aliases: ['chandigarh', 'चंडीगढ़'] },
];

const BANK_ALIASES = [
  { canonical: 'State Bank of India', patterns: [/\bsbi\b/i, /state\s*bank/i, /स्टेट\s*बैंक/i, /स्टेट\s*बँक/i] },
  { canonical: 'Punjab National Bank', patterns: [/\bpnb\b/i, /punjab\s*national/i, /पंजाब\s*नेशनल/i, /पंजाब\s*नॅशनल/i] },
  { canonical: 'Bank of Baroda', patterns: [/\bbob\b/i, /bank\s*of\s*baroda/i, /बैंक\s*ऑफ\s*बड़ौदा/i, /बँक\s*ऑफ\s*बडोदा/i] },
  { canonical: 'Bank of Maharashtra', patterns: [/\bbom\b/i, /bank\s*of\s*maharashtra/i, /बँक\s*ऑफ\s*महाराष्ट्र/i] },
  {
    canonical: 'India Post Payments Bank',
    patterns: [
      /india\s*post/i,
      /post\s*office(?:\s*bank)?/i,
      /\bippb\b/i,
      /\bdak\b/i,
      /payments?\s*bank/i,
      /इंडिया\s*पोस्ट/i,
      /पोस्ट\s*ऑफिस/i,
      /डाक/i,
    ],
  },
  { canonical: 'HDFC Bank', patterns: [/\bhdfc\b/i, /एचडीएफसी/i] },
  { canonical: 'ICICI Bank', patterns: [/\bicici\b/i, /आईसीआईसीआई/i] },
  { canonical: 'Axis Bank', patterns: [/\baxis\b/i, /एक्सिस/i] },
  { canonical: 'Canara Bank', patterns: [/canara/i, /केनरा/i] },
  { canonical: 'Union Bank of India', patterns: [/union\s*bank/i, /यूनियन\s*बैंक/i, /युनियन\s*बँक/i] },
  { canonical: 'Bank of India', patterns: [/\bboi\b/i, /bank\s*of\s*india/i] },
  { canonical: 'Indian Bank', patterns: [/indian\s*bank/i, /इंडियन\s*बैंक/i, /இந்தியன்\s*வங்கி/i] },
  { canonical: 'Central Bank of India', patterns: [/central\s*bank/i] },
  { canonical: 'Kotak Mahindra Bank', patterns: [/kotak/i] },
  { canonical: 'Gramin Bank', patterns: [/gramin/i, /ग्रामीण/i] },
];

const NUMBER_WORDS = {
  zero: 0, shunya: 0, 'शून्य': 0,
  half: 0.5, aadha: 0.5, 'आधा': 0.5,
  one: 1, ek: 1, eka: 1, ego: 1, 'एक': 1, 'एगो': 1, '१': 1,
  sava: 1.25, sawa: 1.25, 'सवा': 1.25,
  dedh: 1.5, 'डेढ़': 1.5, 'दीड': 1.5,
  two: 2, do: 2, don: 2, du: 2, dugo: 2, 'दो': 2, 'दोन': 2, 'दू': 2, 'दूगो': 2, '२': 2,
  dhai: 2.5, adhai: 2.5, aadhai: 2.5, adich: 2.5, 'ढाई': 2.5, 'अढ़ाई': 2.5, 'आढ़ाई': 2.5, 'अडीच': 2.5,
  three: 3, teen: 3, tin: 3, teengo: 3, 'तीन': 3, 'तीनगो': 3, '३': 3,
  four: 4, char: 4, chaar: 4, chargo: 4, 'चार': 4, '४': 4,
  five: 5, paanch: 5, panch: 5, paach: 5, panchgo: 5, 'पाँच': 5, 'पांच': 5, 'पाच': 5, '५': 5,
  six: 6, chhe: 6, che: 6, chhaw: 6, saha: 6, 'छह': 6, 'छव': 6, 'सहा': 6, '६': 6,
  seven: 7, saat: 7, sat: 7, 'सात': 7, '७': 7,
  eight: 8, aath: 8, aat: 8, 'आठ': 8, '८': 8,
  nine: 9, nau: 9, nav: 9, 'नौ': 9, 'नऊ': 9, '९': 9,
  ten: 10, das: 10, daha: 10, 'दस': 10, 'दहा': 10, '१०': 10,
  eleven: 11, gyarah: 11, akra: 11,
  twelve: 12, barah: 12, bara: 12,
  fifteen: 15, pandrah: 15, pandhra: 15,
  eighteen: 18, atharah: 18, athra: 18,
  nineteen: 19, unnis: 19, ekonis: 19,
  twenty: 20, bees: 20, vis: 20, 'बीस': 20, 'वीस': 20,
  twentyfive: 25, pachchis: 25, panchvis: 25,
  thirty: 30, tees: 30, tis: 30, 'तीस': 30,
  thirtyfive: 35, paintis: 35, pastis: 35,
  forty: 40, chalis: 40, chaalis: 40, 'चालीस': 40, 'चाळीस': 40,
  fortyfive: 45, paintalis: 45, panchechalis: 45,
  fifty: 50, pachas: 50, pannas: 50, 'पचास': 50, 'पन्नास': 50,
  sixty: 60, saath: 60, saathe: 60, 'साठ': 60,
  seventy: 70, sattar: 70, 'सत्तर': 70,
  eighty: 80, assi: 80, ainshi: 80, 'अस्सी': 80,
  ninety: 90, nabbe: 90, navvad: 90, 'नब्बे': 90,
  hundred: 100, sau: 100, shambhar: 100, 'सौ': 100,
};

const UPPERCASE_ACRONYMS = new Set(['IIT', 'NIT', 'IIIT', 'COEP', 'VJTI', 'VNIT', 'AIIMS', 'IIM', 'MBBS', 'SBI', 'PNB', 'BOB']);

function toTitleCase(str) {
  return str
    .trim()
    .replace(/\s+/g, ' ')
    .split(' ')
    .map((word) => {
      if (!word) return '';
      if (/^[A-Z0-9]{2,}$/.test(word)) return word;
      if (UPPERCASE_ACRONYMS.has(word.toUpperCase())) return word.toUpperCase();
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    })
    .join(' ');
}

function normalizeSpokenDigits(text) {
  // Replace Devanagari digits and Tamil digits with ASCII digits
  const devMap = { '०': '0', '१': '1', '२': '2', '३': '3', '४': '4', '५': '5', '६': '6', '७': '7', '८': '8', '९': '9' };
  const tamMap = { '௦': '0', '௧': '1', '௨': '2', '௩': '3', '௪': '4', '௫': '5', '௬': '6', '௭': '7', '௮': '8', '௯': '9' };
  let out = text.replace(/[०-९]/g, (d) => devMap[d] || d).replace(/[௦-௯]/g, (d) => tamMap[d] || d);

  // Convert standalone number words when they appear next to digits or in numeric contexts
  return out;
}

function resolveNumberToken(token) {
  const clean = (token || '').trim();
  if (!clean) return NaN;
  if (/^\d+(?:\.\d+)?$/.test(clean)) return parseFloat(clean);
  return NUMBER_WORDS[clean] !== undefined ? NUMBER_WORDS[clean] : NaN;
}

function parseIndianNumber(raw) {
  let normalized = normalizeSpokenDigits(raw)
    .toLowerCase()
    .replace(/,/g, '')
    .replace(/\btwo\s+(?:and\s+a\s+half|point\s+five)\b/gi, '2.5')
    .replace(/\bone\s+(?:and\s+a\s+half|point\s+five)\b/gi, '1.5')
    .replace(/\bthree\s+(?:and\s+a\s+half|point\s+five)\b/gi, '3.5')
    .replace(/\blacs?\b/gi, 'lakh');

  // Expand "paune <word|num>" (e.g., "paune do" -> "1.75", "paune teen" -> "2.75", "paune lakh" -> "0.75 lakh")
  normalized = normalized.replace(
    /\b(?:paune|pauna|pavne|पौने|पावणे)\s+(\d+|[a-z\u0900-\u097f]+)\b/gi,
    (full, token) => {
      if (/^(?:lakh|lakhs|lac|lacs|thousand|hazaar|hazar|hajar|acre|acres|ekad|ekar|लाख|हज़ार|हजार|एकड़)$/i.test(token)) {
        return `0.75 ${token}`;
      }
      const base = resolveNumberToken(token);
      return !Number.isNaN(base) ? String(Math.max(0.75, base - 0.25)) : full;
    }
  );

  // Expand "sawa/sava <word|num>" (e.g., "sawa teen" -> "3.25", "sawa do" -> "2.25", "sawa lakh" -> "1.25 lakh")
  normalized = normalized.replace(
    /\b(?:sawa|sava|सवा)\s+(\d+|[a-z\u0900-\u097f]+)\b/gi,
    (full, token) => {
      if (/^(?:lakh|lakhs|lac|lacs|thousand|hazaar|hazar|hajar|acre|acres|ekad|ekar|लाख|हज़ार|हजार|एकड़)$/i.test(token)) {
        return `1.25 ${token}`;
      }
      const base = resolveNumberToken(token);
      return !Number.isNaN(base) ? String(base + 0.25) : full;
    }
  );

  // Expand "sadhe <word|num>" (e.g., "sadhe teen" -> "3.5")
  normalized = normalized.replace(
    /\b(?:sadhe|saadhe|sade|साढ़े)\s+(\d+|[a-z\u0900-\u097f]+)\b/gi,
    (full, token) => {
      const base = resolveNumberToken(token);
      return !Number.isNaN(base) ? String(base + 0.5) : full;
    }
  );

  // Check compound "<num|word> lakh <num|word> thousand/hazaar" (e.g., "do lakh pachas hazar" -> "250000")
  const compoundLakhThou = normalized.match(
    /(\d+(?:\.\d+)?|[a-z\u0900-\u097f]+)\s*(?:lakh|lakhs|lac|lacs|लाख|लक्ष)\s+(?:and\s+|aur\s+|आ\s+)?(\d+(?:\.\d+)?|[a-z\u0900-\u097f]+)\s*(?:thousand|hazaar|hazar|hajar|हज़ार|हजार|k)(?![a-z0-9_\u0900-\u097f])/i
  );
  if (compoundLakhThou) {
    const lakhNum = resolveNumberToken(compoundLakhThou[1]);
    const thouNum = resolveNumberToken(compoundLakhThou[2]);
    if (!Number.isNaN(lakhNum) && !Number.isNaN(thouNum)) {
      return String(Math.round(lakhNum * 100000 + thouNum * 1000));
    }
  }

  // Check for "<num> lakh/lac" or "<word> lakh"
  const lakhMatch = normalized.match(
    /(\d+(?:\.\d+)?|[a-z\u0900-\u097f]+)\s*(lakh|lakhs|lac|lacs|लाख|लक्ष)(?![a-z0-9_\u0900-\u097f])/i
  );
  if (lakhMatch) {
    const num = resolveNumberToken(lakhMatch[1]);
    if (!Number.isNaN(num)) {
      return String(Math.round(num * 100000));
    }
  }

  // Check for "<num> thousand / hazaar / hazar / hajar / k"
  const thousandMatch = normalized.match(
    /(\d+(?:\.\d+)?|[a-z\u0900-\u097f]+)\s*(thousand|hazaar|hazar|hajar|हज़ार|हजार|k)(?![a-z0-9_\u0900-\u097f])/i
  );
  if (thousandMatch) {
    const num = resolveNumberToken(thousandMatch[1]);
    if (!Number.isNaN(num)) {
      return String(Math.round(num * 1000));
    }
  }

  // Check for direct number (with possible decimal like 2.5 acres)
  const digitMatch = normalized.match(/\b\d+(?:\.\d+)?\b/);
  if (digitMatch) {
    return digitMatch[0];
  }

  // Check single number words
  const tokens = normalized.split(/\s+/);
  for (const token of tokens) {
    const clean = token.replace(/[^a-z\u0900-\u097f\u0b80-\u0bff]/g, '');
    if (NUMBER_WORDS[clean] !== undefined) {
      return String(NUMBER_WORDS[clean]);
    }
  }

  return null;
}

function resolveSelfCorrections(transcript) {
  // Handle messy self-corrections like:
  // "Mera naam Ramesh hai, nahi nahi Suresh Kumar hai" -> keeps "Suresh Kumar hai"
  // "naam galat hai, Aarav nahi Rohan hai" -> keeps "Rohan hai"
  const markers = [
    /\b(?:nahi\s+nahi|naahi\s+naahi|no\s+no|nahi\s+ruko|ruko|sorry|actually|wait|i\s+mean|correction|nahi\s+matlab|matlab|galat\s+ho\s+gaya|galat\s+hai|galat|galti\s+se\s+bol\s+diya|galti\s+se|change\s+karo|badal\s+do|badlo)\b/ig,
    /(?:नहीं\s+नहीं|नहीं\s+रुको|नहीं\s+रुकिए|रुको|माफ़\s+करना|माफ\s+करना|गलत\s+हो\s+गया|गलती\s+से|नाही\s+नाही|थांबा|चुकून|இல்லை\s+இல்லை)/g,
  ];

  let cleaned = transcript.trim();
  let cutIndex = -1;
  for (const regex of markers) {
    for (const m of cleaned.matchAll(regex)) {
      if (m.index !== undefined) {
        const endPos = m.index + m[0].length;
        const candidate = cleaned.slice(endPos).replace(/^[,.\s\-:]+/, '').trim();
        if (candidate.length >= 2 && endPos > cutIndex) {
          cutIndex = endPos;
        }
      }
    }
  }
  if (cutIndex > 0) {
    cleaned = cleaned.slice(cutIndex).replace(/^[,.\s\-:]+/, '').trim();
  }

  // Check inline "Aarav nahi Rohan hai" / "Aarav nahi, Rohan hai"
  const inlineCorrection = cleaned.match(/^(.+?)\s+(?:nahi|naahi|not|illa|नहीं|नाही|இல்லை)[,\s]+(.+)$/i);
  if (inlineCorrection && inlineCorrection[2].trim().length >= 2) {
    // Avoid breaking "I do not have" style negatives
    const before = inlineCorrection[1].trim();
    const after = inlineCorrection[2].trim();
    if (before.split(/\s+/).length <= 5 && !/\b(do|have|want|need|know)\b/i.test(before)) {
      cleaned = after;
    }
  }

  return cleaned;
}

export function detectLanguageFromText(text, currentLang = 'en-IN') {
  const lower = text.toLowerCase();

  // Explicit language switch requests
  if (
    /\b(speak\s+in\s+hindi|hindi\s+me(?:in)?(?:\s+baat\s+karo)?|in\s+hindi|hindi\s+please|hindi\s+bolo|hindi\s+boliye|use\s+hindi)\b/i.test(
      lower
    ) ||
    /(हिंदी\s*(?:में|मे|मध्ये)|हिंदीत\s*बोला)/i.test(text)
  ) {
    return { lang: 'hi-IN', explicitSwitch: true };
  }
  if (
    /\b(speak\s+in\s+marathi|marathi\s+madhe|marathi\s+mein|in\s+marathi|marathi\s+please|marathi\s+bola|marathit|use\s+marathi)\b/i.test(lower) ||
    /मराठी(त|मध्ये|\s*में)/i.test(text)
  ) {
    return { lang: 'mr-IN', explicitSwitch: true };
  }
  if (
    /\b(speak\s+in\s+bhojpuri|bhojpuri\s+mein|bhojpuri\s+me|bhojpuri\s+mein\s+boli|in\s+bhojpuri|bhojpuri\s+please|use\s+bhojpuri)\b/i.test(lower) ||
    /भोजपुरी\s*(में|मे)/i.test(text)
  ) {
    return { lang: 'bh', explicitSwitch: true };
  }
  if (
    /\b(speak\s+in\s+english|in\s+english|english\s+please|angrezi\s+mein|use\s+english)\b/i.test(lower) ||
    /(इंग्लिश|अंग्रेजी)\s*(में|मध्ये)/i.test(text)
  ) {
    return { lang: 'en-IN', explicitSwitch: true };
  }

  // Script-based detection
  const safeCurrent = normalizeLanguageCode(currentLang);
  if (/[\u0900-\u097F]/.test(text)) {
    const marathiScriptRegex =
      /(?:^|[\s,।?!])(मला|माझा|माझी|माझे|माझं|तुम्ही|तुला|तुमचे|तुमच्या|तुमचं|आम्ही|आमचे|आहे|नाही|होय|हो|पुढे|मागे|हळू|बोला|शेतकरी|गाव|जिल्हा|पाहिजे|करा|करायचा|करायची|करायचे|हवा|हवी|हवे|सांगा|पुन्हा|सातबारा|राशन|गॅस|रक्कम|उत्पन्न|घरकुल|शिक्षण|कर्ज|खाते|खातं|नको|बरं|भरलं|योजनेसाठी)(?=$|[\s,।?!])/;
    if (marathiScriptRegex.test(text)) {
      return { lang: 'mr-IN', explicitSwitch: false };
    }
    const bhojpuriScriptRegex =
      /(?:^|[\s,।?!])(बा|बानी|बाड़े|बाड़न|बाड़ी|रउआ|राउर|हमार|तोहार|हमरा|खातिर|नइखे|चाहीं|कहीं|करीं|जाईं|बनावे|बनवावे|खोले|भरीं|बतायीं|लइका|बाबूजी|दादाजी|पइसा|महतारी|कतना|कवनो|एह|देहल|सभे|बड़का|अढ़ाई|आढ़ाई|पाछे|हँ)(?=$|[\s,।?!])/;
    if (bhojpuriScriptRegex.test(text)) {
      return { lang: 'bh', explicitSwitch: false };
    }
    if (safeCurrent === 'mr-IN') {
      return { lang: 'mr-IN', explicitSwitch: false };
    }
    const strongHindiOnlyRegex =
      /(?:^|[\s,।?!])(मुझे|मेरा|मेरी|मेरे|हूँ|हैं|चाहिए|करना|बताइए|बताओ|बोलिए|आगे|पीछे)(?=$|[\s,।?!])/;
    if (safeCurrent === 'bh' && !strongHindiOnlyRegex.test(text)) {
      return { lang: 'bh', explicitSwitch: false };
    }
    return { lang: 'hi-IN', explicitSwitch: false };
  }

  // Romanized Bhojpuri
  if (
    /\b(raua|raur|hamar|tohar|hamra|khatir|naikhe|chahin|karin|jain|banwawe|banwaye|badan|bade|bani|thik\s+ba|sahi\s+ba|ka\s+ba|kauno|laika|babuji|dadaji|batayin|bataeen|pachhe)\b/i.test(
      lower
    )
  ) {
    return { lang: 'bh', explicitSwitch: false };
  }

  // Romanized Marathi
  if (
    /\b(majha|maza|majhe|mazha|aahe|naahi|halu|pudhe|mage|punha|sanga|shetkari|satbara|pahije|hoy|kiti|kothe|kuthe|karaycha|bola)\b/i.test(
      lower
    )
  ) {
    return { lang: 'mr-IN', explicitSwitch: false };
  }

  // Romanized Hinglish (avoid scheme proper nouns like kisan/awas so selected Bhojpuri/Marathi/English is preserved)
  if (
    /\b(mera|meri|mere|naam|hai|hain|hoon|hun|dheere|dhire|bolo|padhai|chahiye|haan|haa|nahi|aage|piche|gaon|umar|saal|kitna|kitne|batao|jama|karo|dobara|phir|se|krpya|kripya|kaha|kahan|khata|kholna|bima|karna|banwana|makaan|makan|kachcha|kacha)\b/i.test(
      lower
    )
  ) {
    return { lang: 'hi-IN', explicitSwitch: false };
  }

  // Strong English grammar markers (only switch to en-IN if user clearly speaks an English sentence)
  if (
    /\b(my\s+name\s+is|i\s+want\s+to|apply\s+for|speak\s+slower|speak\s+faster|next\s+page|go\s+back|previous|please\s+repeat|check\s+status|what\s+is)\b/i.test(
      lower
    )
  ) {
    return { lang: 'en-IN', explicitSwitch: false };
  }

  return { lang: safeCurrent, explicitSwitch: false };
}

function detectCommand(text) {
  const lower = text.toLowerCase();

  if (
    /\b(speak\s+slower|slower|slow\s+down|dheere\s+bolo|dhire\s+bolo|dheere\s+bolin|aaram\s+se\s+bolo|halu\s+bola|slowly)\b/i.test(
      lower
    ) ||
    /(धीरे\s*बोलो|धीरे\s*बोलिए|धीरे\s*बोलीं|तनी\s*धीरे|हळू\s*बोला)/.test(text)
  ) {
    return 'speak_slower';
  }

  if (
    /\b(speak\s+faster|faster|normal\s+speed|tez\s+bolo|tez\s+bolin|patkan\s+bola)\b/i.test(lower) ||
    /(तेज़\s*बोलो|तेज\s*बोलीं|पटकन\s*बोला)/.test(text)
  ) {
    return 'speak_faster';
  }

  if (
    /\b(repeat|say\s+again|pardon|come\s+again|phir\s+se\s+bolo|phir\s+se\s+bolin|dobara\s+bolo|dobara\s+kahin|fir\s+se\s+kaho|punha\s+sanga)\b/i.test(
      lower
    ) ||
    /(फिर\s*से\s*बोलो|फिर\s*से\s*बोलीं|दोबारा\s*बोलो|दोबारा\s*कहीं|पुन्हा\s*सांगा)/.test(text)
  ) {
    return 'repeat';
  }

  if (
    /\b(undo|undo\s+last|clear\s+last|change\s+(?:my\s+)?last(?:\s+answer)?|correct\s+(?:my\s+)?last(?:\s+answer)?|revert\s+last|galti\s+ho\s+gayi|pichla\s+hatao|hatain|mitain|pichla\s+jawab\s+badlo|mitao|wapas\s+lo|mage\s+ghya)\b/i.test(
      lower
    ) ||
    /(हटाओ|हटाईं|मिटाओ|मिटाईं|पिछला\s*बदलो|पिछला\s*बदलीं|चूक\s*झाली|मागे\s*घ्या)/.test(text)
  ) {
    return 'undo_last';
  }

  if (
    /\b(go\s+home|main\s+menu|home\s+page|cancel\s+application|start\s+over|exit\s+form)\b/i.test(lower) ||
    /(होम\s*पेज|मुख्य\s*पृष्ठ|मुख्य\s*पेज|मुखपृष्ठ)/.test(text)
  ) {
    return 'go_home';
  }

  if (
    /\b(next\s+page|next\s+step|aage\s+badho|aage\s+badhin|aage\s+chalo|pudhe\s+chala)\b/i.test(
      lower
    ) ||
    /^(next|aage|pudhe)$/i.test(lower.trim()) ||
    /(आगे\s*बढ़ो|आगे\s*बढ़ीं|आगे\s*चलो|अगिला\s*पेज|पुढे\s*चला)/.test(text)
  ) {
    return 'next_page';
  }

  if (
    /\b(previous\s+page|prev\s+page|go\s+back|piche\s+jao|pachhe\s+jain|pichle\s+page|mage\s+jaa)\b/i.test(lower) ||
    /^(back|previous|piche|pachhe|mage)$/i.test(lower.trim()) ||
    /(पीछे\s*जाओ|पाछे\s*जाईं|पिछला\s*पेज|मागे\s*जा)/.test(text)
  ) {
    return 'prev_page';
  }

  if (
    /\b(make\s+text\s+bigger|bigger\s+text|large\s+text|larger\s+text|increase\s+font|senior\s+mode|bada\s+dikhao|badka\s+akshar|akshar\s+bade\s+karo|motha\s+dakhva)\b/i.test(
      lower
    ) ||
    /(बड़ा\s*दिखाओ|बड़\s*दिखाईं|बड़का\s*अक्षर|अक्षर\s*बड़े\s*करो|मोठं\s*दाखवा|मोठे\s*दाखवा)/.test(text)
  ) {
    return 'toggle_large_text';
  }

  return 'none';
}

function detectScheme(text) {
  const lower = text.toLowerCase();
  if (
    /\b(vidyalaxmi|vidya\s*laxmi|vidya\s*lakshmi|education\s*loan|engineering\s*loan|medical\s*loan|management\s*loan|diploma\s*loan|student\s*loan|study\s*loan|college\s*loan|padhai|padhai\s*loan|shiksha\s*loan|laika\s*ke\s*padhai|shiksha)\b/i.test(
      lower
    ) ||
    /(विद्यालक्ष्मी|शिक्षा\s*ऋण|शिक्षा\s*लोन|शैक्षणिक\s*कर्ज|शिक्षण\s*कर्ज|पढ़ाई|पढाई|लइका\s*के\s*पढ़ाई|एजुकेशन\s*लोन|कॉलेज\s*लोन|छात्र\s*ऋण)/.test(text)
  ) {
    return 'pm_vidyalaxmi';
  }
  if (
    /\b(kisan|kishan|pm[\s\-]*kisan|pm[\s\-]*kishan|farmer|kheti|fasal|shetkari)\b/i.test(lower) ||
    /(किसान|किसान\s*निधि|खेती|शेतकरी|किसान\s*सम्मान)/.test(text)
  ) {
    return 'pm_kisan';
  }
  if (
    /\b(ujjwala|ujwala|lpg|gas\s*subsidy|gas\s*connection|cylinder|rasoi\s*gas|chulha)\b/i.test(lower) ||
    /(उज्ज्वला|गैस|गॅस|रसोई\s*गैस|चूल्हा|सिलेंडर|सिलेण्डर)/.test(text)
  ) {
    return 'pm_ujjwala';
  }
  if (
    /\b(jan\s*dhan|jandhan|pmjd|bank\s*account|bank\s*khata|khata|khata\s*kholna|zero\s*balance|rupay|savings\s*account|khate\s*ughadayche|bank\s*khate)\b/i.test(
      lower
    ) ||
    /(जन\s*धन|जनधन|बैंक\s*खाता|खाता\s*खोलना|खाता\s*खोले|जीरो\s*बैलेंस|बँक\s*खाते|खाते\s*उघडायचे)/.test(
      text
    )
  ) {
    return 'pm_jandhan';
  }
  if (
    /\b(ayushman|aayushman|ayusman|pm[\s\-]*jay|pmjy|health\s*card|health\s*insurance|health\s*cover|medical\s*insurance|hospital\s*bima|ilaaj|ilaj|arogya\s*bima|dawai|babuji|dadaji)\b/i.test(
      lower
    ) ||
    /\b(insurance|bima)\b/i.test(lower) ||
    /(70\s*\+|70\s*(?:plus|saal|years?|varsh)|seventy\s*plus|sattar\s*saal|72\s*saal)/i.test(lower) &&
      /(health|cover|card|bima|insurance|hospital|senior|ilaaj|ilaj|arogya|ayushman|swasthya|स्वास्थ्य|आरोग्य|बीमा|इलाज|कार्ड|दवाई)/i.test(
        text
      ) ||
    /(आयुष्मान|स्वास्थ्य\s*(?:बीमा|कार्ड)|इलाज\s*कार्ड|हेल्थ\s*कार्ड|दवाई|बाबूजी|दादाजी|आरोग्य\s*विमा|इलाज|अस्पताल\s*बीमा)/.test(
      text
    )
  ) {
    return 'ayushman_bharat';
  }
  if (
    /\b(awas|aawas|pm[\s\-]*ay|pmay|housing\s*(?:scheme|support|loan|subsidy)?|home\s*(?:scheme|subsidy|loan)?|first\s*(?:pucca\s*)?house|pucca\s*house|ghar\s*(?:banana|banwana|banawe|ke\s*liye|chahiye)|makaan|makan|gharkul)\b/i.test(
      lower
    ) ||
    /(आवास|प्रधानमंत्री\s*आवास|घर\s*योजना|घरकुल|पक्का\s*घर|मकान)/.test(
      text
    )
  ) {
    return 'pm_awas';
  }
  return null;
}

function extractTrackingId(text) {
  const expanded = spokenDigitsToCharString(normalizeSpokenDigits(text));
  const compact = expanded
    .toUpperCase()
    .replace(/\bDASH\b|\bHYPHEN\b/g, '-')
    .replace(/\s+/g, '');
  const fullMatch = compact.match(/(PMVL|PMKS|PMUJ|PMJD|PMJY|PMAY)-?(\d{4})-?(\d{4})/);
  if (fullMatch) {
    return `${fullMatch[1]}-${fullMatch[2]}-${fullMatch[3]}`;
  }
  const suffixMatch = compact.match(/(PMVL|PMKS|PMUJ|PMJD|PMJY|PMAY)-?(\d{4})(?!\d)/);
  if (suffixMatch) {
    return `${suffixMatch[1]}-2026-${suffixMatch[2]}`;
  }
  return null;
}

function matchDropdownOption(field, text, isTargetedField = false) {
  const lower = text.toLowerCase();
  if (field.key === 'courseName') {
    if (/\b(engineering|btech|b\.tech|be|b\.e|computer|mechanical|civil|electrical|it|polytech)\b/i.test(lower) || /इंजीनियरिंग|इंजिनिअरिंग/.test(text)) {
      return 'Engineering';
    }
    if (/\b(medical|mbbs|bds|doctor|nursing|pharmacy|bams|bhms)\b/i.test(lower) || /मेडिकल/.test(text)) {
      return 'Medical';
    }
    if (/\b(management|mba|bba|pgdm|business)\b/i.test(lower) || /मैनेजमेंट|मॅनेजमेंट/.test(text)) {
      return 'Management';
    }
    if (/\b(arts|science|bsc|b\.sc|ba|b\.a|bcom|b\.com|commerce)\b/i.test(lower) || /आर्ट्स|सायन्स|साइंस/.test(text)) {
      return 'Arts & Science';
    }
    if (/\b(diploma|iti|polytechnic)\b/i.test(lower) || /डिप्लोमा/.test(text)) {
      return 'Diploma';
    }
  }
  if (field.key === 'cropType') {
    if (/\b(wheat|gehu|gehun|gahu)\b/i.test(lower) || /गेहूँ|गेहूं|गहू/.test(text)) return 'Wheat';
    if (/\b(rice|paddy|chawal|dhaan|dhan|taandul|tandul|bhat)\b/i.test(lower) || /चावल|धान|भात|तांदूळ/.test(text)) return 'Rice';
    if (/\b(cotton|kapas|kaapus)\b/i.test(lower) || /कपास|कापूस/.test(text)) return 'Cotton';
    if (/\b(sugarcane|sugar\s*cane|ganna|ookh|oos|us)\b/i.test(lower) || /गन्ना|ऊख|ऊस/.test(text)) return 'Sugarcane';
    if (/\b(vegetable|vegetables|sabzi|sabji|bhaji|bhajipala)\b/i.test(lower) || /सब्ज़ी|सब्जी|भाजी/.test(text)) return 'Vegetables';
  }
  if (field.key === 'gasDistributor') {
    if (/\b(indane|indian\s*oil|indain)\b/i.test(lower) || /इंडेन/.test(text)) return 'Indane';
    if (/\b(bharat|bharat\s*gas)\b/i.test(lower) || /भारत\s*(गैस|गॅस)/.test(text)) return 'Bharat Gas';
    if (/\b(hp|hp\s*gas|hindustan)\b/i.test(lower) || /एचपी/.test(text)) return 'HP Gas';
  }
  if (field.key === 'rationCardType') {
    if (/\b(bpl|below\s*poverty|gareeb|garib)\b/i.test(lower) || /बीपीएल|बी\s*पी\s*एल/.test(text)) return 'BPL';
    if (/\b(antyodaya|antodaya|aay)\b/i.test(lower) || /अंत्योदय/.test(text)) return 'Antyodaya';
    if (/\b(priority|phh|household|prathmik|pradhanya)\b/i.test(lower) || /प्रायोरिटी|प्राधान्य|प्राथमिकता/.test(text)) return 'Priority Household';
  }
  if (field.key === 'occupation') {
    if (/\b(daily\s*wage|wage\s*worker|mazdoor|majdoor|labour|labor|dihadi|majur)\b/i.test(lower) || /मज़दूर|मजदूर|दिहाड़ी|मजूर|कामगार/.test(text)) {
      return 'Daily Wage Worker';
    }
    if (/\b(farmer|kisan|kheti|shetkari)\b/i.test(lower) || /किसान|शेतकरी|खेती/.test(text)) {
      return 'Farmer';
    }
    if (/\b(homemaker|housewife|house\s*wife|grihini|gharelu)\b/i.test(lower) || /गृहिणी|घरकाम/.test(text)) {
      return 'Homemaker';
    }
    if (/\b(self[\s\-]*employed|business|shop|dukaan|vyapari|swarojgar|merchant)\b/i.test(lower) || /दुकान|व्यापार|स्वरोजगार|स्वयंरोजगार/.test(text)) {
      return 'Self-Employed';
    }
    if (/\b(student|studying|padhai|vidyarthi|college)\b/i.test(lower) || /विद्यार्थी|छात्र/.test(text)) {
      return 'Student';
    }
    if (/\b(senior\s*citizen|retired|pensioner|elderly|buzurg|vriddha)\b/i.test(lower) || /वरिष्ठ|ज्येष्ठ|बुजुर्ग/.test(text)) {
      return 'Senior Citizen';
    }
  }
  if (field.key === 'preferredBank') {
    if (/\b(sbi|state\s*bank)\b/i.test(lower) || /स्टेट\s*बैंक|स्टेट\s*बँक/.test(text)) return 'State Bank of India';
    if (/\b(bob|bank\s*of\s*baroda|baroda)\b/i.test(lower) || /बड़ौदा|बडोदा/.test(text)) return 'Bank of Baroda';
    if (/\b(pnb|punjab\s*national)\b/i.test(lower) || /पंजाब\s*नेशनल|पंजाब\s*नॅशनल/.test(text)) return 'Punjab National Bank';
    if (/\b(union|union\s*bank)\b/i.test(lower) || /यूनियन|युनियन/.test(text)) return 'Union Bank of India';
    if (/\b(india\s*post|post\s*office|ippb|dak|payments?\s*bank)\b/i.test(lower) || /इंडिया\s*पोस्ट|पोस्ट\s*ऑफिस|डाक/.test(text)) {
      return 'India Post Payments Bank';
    }
  }
  if (field.key === 'areaType') {
    if (
      /\b(rural|gramin|grameen|village|gaon|gav|dehat|kheda)\b/i.test(lower) ||
      /(ग्रामीण|गाँव|खेडेगाव|देहात)/.test(text)
    ) {
      return 'Rural (Gramin)';
    }
    if (
      /\b(urban|shahri|shahari|shahar|city|town|metro|nagar)\b/i.test(lower) ||
      /(शहरी|शहर|नगर)/.test(text)
    ) {
      return 'Urban (Shahri)';
    }
  }
  if (field.key === 'ownsPuccaHouse') {
    const mentionsHouse =
      /\b(house|home|pucca|pakka|kacha|kachcha|ghar|makaan|makan|already|own)\b/i.test(
        lower
      ) || /(घर|मकान|पक्का|कच्चा)/.test(text);
    if (
      /\b(kacha|kachcha|no\s*pucca|dont\s*have|don't\s*have|nahi\s*hai|naikhe)\b/i.test(lower) ||
      /(कच्चा|घर\s*नहीं|पक्का\s*नहीं|नइखे|नाही)/.test(text)
    ) {
      return 'No';
    }
    if (
      /\b(already\s*own|pucca\s*(?:house|ghar)|yes\s*(?:i\s*)?own)\b/i.test(lower) ||
      /(पक्का\s*घर\s*(?:है|बा)|आधीपासून\s*घर)/.test(text)
    ) {
      return 'Yes';
    }
    if (isTargetedField || mentionsHouse) {
      if (
        /\b(no|na|nahi|naahi|naikhe|nako|none|never|dont|don't)\b/i.test(lower) ||
        /(ना|नहीं|नइखे|नाही|नको)/.test(text)
      ) {
        return 'No';
      }
      if (
        /\b(yes|han|haan|haa|ha|hoy|thik\s*ba|sahi\s*ba)\b/i.test(lower) ||
        /(हँ|हाँ|होय|ठीक\s*बा)/.test(text)
      ) {
        return 'Yes';
      }
    }
    return null;
  }
  if (field.key === 'rupayCardRequired') {
    const mentionsCard = /\b(rupay|debit|card|atm)\b|कार्ड|रुपे/i.test(text);
    if (isTargetedField || mentionsCard) {
      if (/\b(yes|han|haan|haa|ha|chahiye|chahin|sure|ok|okay|hoy|pahije|thik\s*ba)\b/i.test(lower) || /(हँ|हाँ|चाहिए|चाहीं|होय|पाहिजे)/.test(text)) {
        return 'Yes';
      }
      if (/\b(no|na|nahi|naahi|naikhe|mat|nako|dont|don't)\b/i.test(lower) || /(ना|नहीं|नइखे|नाही|नको)/.test(text)) {
        return 'No';
      }
    }
    return null;
  }
  if (field.key === 'nomineeRelation') {
    if (/\b(spouse|wife|husband|patni|pati|biwi|bayko|navra)\b/i.test(lower) || /(पत्नी|पति|जीवनसाथी|बायको|नवरा)/.test(text)) {
      return 'Spouse';
    }
    if (/\b(son|beta|mulga|putra)\b/i.test(lower) || /(बेटा|मुलगा)/.test(text)) {
      return 'Son';
    }
    if (/\b(daughter|beti|mulgi|putri)\b/i.test(lower) || /(बेटी|मुलगी)/.test(text)) {
      return 'Daughter';
    }
    if (/\b(father|dad|papa|pita|babuji|vadil)\b/i.test(lower) || /(पिता|बाबूजी|वडील)/.test(text)) {
      return 'Father';
    }
    if (/\b(mother|mom|maa|mata|mahtari|aai)\b/i.test(lower) || /(माँ|माता|महतारी|आई)/.test(text)) {
      return 'Mother';
    }
  }
  if (field.key === 'eligibilityCategory') {
    const explicitSeniorPhrase =
      /\b(70\s*\+|70\s*(?:plus|saal|varsh|years)|seventy|sattar|senior\s*citizen|buzurg|vriddha)\b/i.test(
        lower
      ) || /(70\+|70\s*साल|वरिष्ठ|ज्येष्ठ|बुजुर्ग|सत्तर|மூத்த)/.test(text);
    if (explicitSeniorPhrase || (isTargetedField && /\b70\b/.test(lower))) {
      return 'Senior Citizen 70+';
    }
    if (/\b(bpl|below\s*poverty|gareeb|garib)\b/i.test(lower) || /बीपीएल|गरीब/.test(text)) {
      return 'BPL Family';
    }
    if (/\b(rural|village|gaon|gav|gramin)\b/i.test(lower) || /ग्रामीण|गाँव|खेडेगाव|கிராம/.test(text)) {
      return 'Rural Household';
    }
    if (/\b(urban|city|informal|shahar|worker|mazdoor)\b/i.test(lower) || /शहरी|शहर|நகர/.test(text)) {
      return 'Urban Informal Worker';
    }
  }
  if (field.key === 'preferredHospitalType') {
    if (/\b(government|govt|sarkari|civil|district)\b/i.test(lower) || /सरकारी|शासकीय|அரசு/.test(text)) {
      return 'Government Hospital';
    }
    if (/\b(private|niji|empanelled\s*private)\b/i.test(lower) || /निजी|खाजगी|தனியார்/.test(text)) {
      return 'Empanelled Private Hospital';
    }
    if (
      (isTargetedField && /\b(any|nearest|nearby|closest|paas|nazdik|kuch\s*bhi)\b/i.test(lower)) ||
      /\b(nearest\s*(?:hospital|empanelled)|any\s*nearest|paas\s*wala|nazdik)\b/i.test(lower) ||
      /(नजदीकी|पास\s*वाला|जवळचे|अருகிலுள்ள)/.test(text)
    ) {
      return 'Any Nearest Empanelled';
    }
  }

  for (const opt of field.options || []) {
    if (lower.includes(opt.toLowerCase())) return opt;
  }
  return null;
}

function matchState(text) {
  const lower = text.toLowerCase();
  for (const st of INDIAN_STATES) {
    for (const alias of st.aliases) {
      if (alias.length <= 2) {
        const re = new RegExp(`\\b${alias}\\b`, 'i');
        if (re.test(lower)) return st.canonical;
      } else if (lower.includes(alias)) {
        return st.canonical;
      }
    }
  }
  return null;
}

function matchBankName(text) {
  for (const b of BANK_ALIASES) {
    if (b.patterns.some((re) => re.test(text))) {
      return b.canonical;
    }
  }
  return null;
}

function stripConversationalFillers(text) {
  return text
    .replace(
      /^(?:my\s+name\s+is|i\s+am|this\s+is|it\s+is|the\s+name\s+is|mera\s+naam|meri\s+umar|majha\s+nav|mazha\s+nav|en\s+peyar|name\s+is|village\s+is|city\s+is|from|bank\s+is|account\s+number\s+is|ifsc\s+code\s+is|college\s+is|parent\s+name\s+is|nominee\s+is)\s+/i,
      ''
    )
    .replace(/^(?:मेरा\s+नाम|माझे\s+नाव|माझं\s+नाव|என்\s+பெயர்)\s+/i, '')
    .replace(/\s+(?:hai|hoon|hun|aahe|ahe|irukku|irukiren|है|हूँ|आहे)$/i, '')
    .replace(/[.?!।]+$/g, '')
    .trim();
}

function spokenDigitsToCharString(text) {
  const digitWordMap = {
    zero: '0', oh: '0', shunya: '0', 'शून्य': '0',
    one: '1', ek: '1', onnu: '1', ondru: '1', 'एक': '1',
    two: '2', do: '2', don: '2', rendu: '2', irandu: '2', 'दो': '2', 'दोन': '2',
    three: '3', teen: '3', moonu: '3', moondru: '3', 'तीन': '3',
    four: '4', char: '4', chaar: '4', naalu: '4', nanku: '4', 'चार': '4',
    five: '5', paanch: '5', panch: '5', paach: '5', anju: '5', aindhu: '5', 'पाँच': '5', 'पांच': '5', 'पाच': '5',
    six: '6', chhe: '6', che: '6', saha: '6', aaru: '6', 'छह': '6', 'सहा': '6',
    seven: '7', saat: '7', sat: '7', ezhu: '7', 'सात': '7',
    eight: '8', aath: '8', aat: '8', ettu: '8', 'आठ': '8',
    nine: '9', nau: '9', nav: '9', onbadhu: '9', 'नौ': '9', 'नऊ': '9',
  };

  const expandedRuns = normalizeSpokenDigits(text)
    .replace(/\b(?:double|dugni|do\s+baar)\s+([a-z0-9\u0900-\u097f]+)\b/gi, (full, tok) => {
      const d = /^\d$/.test(tok) ? tok : digitWordMap[tok.toLowerCase()];
      return d !== undefined ? `${d}${d}` : full;
    })
    .replace(/\b(?:triple|teen\s+baar)\s+([a-z0-9\u0900-\u097f]+)\b/gi, (full, tok) => {
      const d = /^\d$/.test(tok) ? tok : digitWordMap[tok.toLowerCase()];
      return d !== undefined ? `${d}${d}${d}` : full;
    });

  return expandedRuns
    .split(/\s+/)
    .map((tok) => {
      const lower = tok.toLowerCase();
      return digitWordMap[lower] !== undefined ? digitWordMap[lower] : tok;
    })
    .join(' ');
}

function detectExplicitFieldTarget(text, fieldMap) {
  if (!text || !fieldMap) return null;
  const rules = [
    ['ifscCode', /\bifsc\b|आई\s*एफ\s*एस\s*सी|आय\s*एफ\s*एस\s*सी|ஐ\s*எஃப்\s*எஸ்\s*சி/i],
    ['aadhaarLast4', /\b(?:aadhaar|aadhar)\b|आधार|ஆதார்/i],
    ['mobileNumber', /\b(?:mobile|phone|mob|contact)\b|मोबाइल|मोबाईल|फोन|மொபைல்/i],
    ['accountNumber', /\b(?:account\s*(?:number|no)|acc\s*no|khata\s*number)\b|खाता\s*नंबर|खाते\s*क्रमांक/i],
    ['parentName', /\b(?:parent|guardian|father|pita|mother|mata|palak)\b|पिता|माता|पालक|பெற்றோர்/i],
    ['nomineeRelation', /\b(?:relation|relationship|rishta|nate)\b|रिश्ता|नाते|உறவு/i],
    ['nomineeName', /\b(?:nominee|waris)\b|नॉमिनी|வாரிசு/i],
    ['collegeName', /\b(?:college|institute|institution|university)\b|कॉलेज|संस्थान|கல்லூரி/i],
    ['courseName', /\b(?:course|stream|degree)\b|कोर्स|படிப்பு/i],
    ['annualFamilyIncome', /\b(?:income|aay|kamai|utpanna|salary|varumanam)\b|आय|कमाई|उत्पन्न|வருமானம்/i],
    ['loanAmountRequired', /\b(?:loan|karj|karja|rin|amount|kadan)\b|लोन|कर्ज|கடன்/i],
    ['landAreaAcres', /\b(?:land|zameen|jamin|acre|ekad|ekar)\b|ज़मीन|जमीन|एकड़|एकर|நிலம்/i],
    ['cropType', /\b(?:crop|fasal|pik|payir)\b|फसल|पीक|பயிர்/i],
    ['khasraNumber', /\b(?:khasra|khatauni|satbara|7\/12|land\s*record)\b|खसरा|सातबारा/i],
    ['gasDistributor', /\b(?:distributor|gas\s*company|cylinder)\b|गैस|सिलेंडर|எரிவாயு/i],
    ['rationCardNumber', /\b(?:ration\s*(?:card\s*)?(?:number|no|id)|family\s*id)\b|राशन\s*कार्ड\s*नंबर/i],
    ['rationCardType', /\b(?:ration\s*card(?:\s*type)?)\b|राशन\s*कार्ड|ரேஷன்\s*கார்டு/i],
    ['familyMembersCount', /\b(?:family\s*members?|members?|sadasya|log|parivar)\b|परिवार|सदस्य|कुटुंब/i],
    ['eligibilityCategory', /\b(?:category|shreni|pirivu)\b|श्रेणी|பிரிவு/i],
    ['preferredHospitalType', /\b(?:hospital|aspatal|rugnalaya)\b|अस्पताल|रुग्णालय|மருத்துவமனை/i],
    ['occupation', /\b(?:occupation|kaam|job|vyavsay|thozhil)\b|काम|व्यवसाय|தொழில்/i],
    ['rupayCardRequired', /\b(?:rupay|debit\s*card|atm)\b|रुपे|डेबिट\s*कार्ड/i],
    ['preferredBank', /\b(?:preferred\s*bank|bank)\b|बैंक|बँक|வங்கி/i],
    ['areaType', /\b(?:area\s*type|rural|urban|gramin|shahri|shahari)\b|ग्रामीण|शहरी|इलाका|भाग/i],
    ['ownsPuccaHouse', /\b(?:pucca\s*house|pakka\s*ghar|kacha|kachcha|already\s*own)\b|पक्का\s*घर|कच्चा\s*घर/i],
    ['bankName', /\bbank\b|बैंक|बँक|வங்கி/i],
    ['villageOrCity', /\b(?:village|town|city|gaon|gav|shahar|gramam)\b|गाँव|शहर|गाव/i],
    ['state', /\b(?:state|rajya|manilam)\b|राज्य|மாநிலம்/i],
    ['age', /\b(?:age|umar|umra|vay|vayadhu)\b|उम्र|वय|வயது/i],
    ['fullName', /\b(?:full\s*name|naam|name|nav|peyar)\b|नाम|नाव|பெயர்/i],
  ];

  for (const [key, pattern] of rules) {
    if (fieldMap[key] && pattern.test(text)) {
      return key;
    }
  }
  return null;
}

function validateExtractedFields(updates, contextHints = {}) {
  const { rawText = '', digitExpanded = '', targetFieldKey = null, explicitlyMobile = false, fieldMap = {} } = contextHints;
  const validated = { ...updates };
  let validationIssue = null;

  if (fieldMap.age && (targetFieldKey === 'age' || validated.age !== undefined)) {
    const rawAge = validated.age !== undefined ? Number(validated.age) : parseIndianNumber(digitExpanded);
    if (rawAge !== null && rawAge !== '') {
      const n = Number(rawAge);
      if (Number.isFinite(n) && (n < 1 || n > 115)) {
        delete validated.age;
        validationIssue = { fieldKey: 'age', reason: 'invalid_age' };
      }
    }
  }

  if (
    fieldMap.mobileNumber &&
    (targetFieldKey === 'mobileNumber' || explicitlyMobile) &&
    validated.mobileNumber === undefined
  ) {
    const digitsOnly = digitExpanded.replace(/\D/g, '');
    if (digitsOnly.length === 12 && digitsOnly.startsWith('91')) {
      validated.mobileNumber = digitsOnly.slice(2);
    } else if (digitsOnly.length > 0 && digitsOnly.length !== 10) {
      validationIssue = { fieldKey: 'mobileNumber', reason: 'invalid_mobile' };
    }
  }

  if (
    fieldMap.aadhaarLast4 &&
    targetFieldKey === 'aadhaarLast4' &&
    validated.aadhaarLast4 === undefined
  ) {
    const digitsOnly = digitExpanded.replace(/\D/g, '');
    if (digitsOnly.length === 12) {
      validated.aadhaarLast4 = digitsOnly.slice(-4);
    } else if (digitsOnly.length > 0 && digitsOnly.length !== 4) {
      validationIssue = { fieldKey: 'aadhaarLast4', reason: 'invalid_aadhaar' };
    }
  }

  if (fieldMap.ifscCode && targetFieldKey === 'ifscCode' && validated.ifscCode === undefined) {
    const compact = digitExpanded.toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (compact.length > 0 && compact.length < 6 && rawText.trim().length > 0) {
      validationIssue = { fieldKey: 'ifscCode', reason: 'invalid_ifsc' };
    }
  }

  return { updates: validated, validationIssue };
}

function extractFieldsDeterministically(
  transcript,
  activeScheme,
  currentStep,
  formData,
  lastPromptedFieldKey,
  allowContextualFallback = true
) {
  const updates = {};
  const allFields = getAllFieldsForScheme(activeScheme);
  const fieldMap = Object.fromEntries(allFields.map((f) => [f.key, f]));
  const explicitKey = detectExplicitFieldTarget(transcript, fieldMap);
  const cleaned = resolveSelfCorrections(normalizeSpokenDigits(transcript));
  const digitExpanded = spokenDigitsToCharString(cleaned);

  // 1. State extraction (if state field exists in scheme)
  let matchedStateAlias = null;
  if (fieldMap.state) {
    const lowerCleaned = cleaned.toLowerCase();
    for (const st of INDIAN_STATES) {
      for (const alias of st.aliases) {
        const matched =
          alias.length <= 2
            ? new RegExp(`\\b${alias}\\b`, 'i').test(lowerCleaned)
            : lowerCleaned.includes(alias);
        if (matched) {
          updates.state = st.canonical;
          matchedStateAlias = alias;
          break;
        }
      }
      if (updates.state) break;
    }
  }

  // 2. Dropdown options across active scheme
  for (const field of allFields) {
    if (field.type === 'select') {
      const opt = matchDropdownOption(
        field,
        cleaned,
        field.key === lastPromptedFieldKey || field.key === explicitKey
      );
      if (opt) updates[field.key] = opt;
    }
  }

  // 3. Name extraction if explicit intro phrase
  const nameIntro = cleaned.match(
    /(?:my\s+name\s+is|mera\s+naam|majha\s+nav|mazha\s+nav|en\s+peyar|मेरा\s+नाम|माझं\s+नाव|माझे\s+नाव|என்\s+பெயர்)\s+([a-zA-Z\u0900-\u097F\u0B80-\u0BFF\s]{2,40}?)(?=$|,|\s+(?:hai|hoon|aahe|age|umar|from|se|and|\d))/i
  );
  if (nameIntro && fieldMap.fullName) {
    const val = stripConversationalFillers(nameIntro[1]);
    if (val.length >= 2) updates.fullName = toTitleCase(val);
  }

  // 4. Parent / Nominee / College extraction
  const parentIntro = cleaned.match(
    /(?:parent|father|mother|guardian|pita|papa|palak)(?:'s)?\s*(?:name)?\s*(?:is|ka\s+naam)?\s+([a-zA-Z\u0900-\u097F\u0B80-\u0BFF\s]{2,40}?)(?=$|,|\s+(?:hai|aahe|and|\d))/i
  );
  if (parentIntro && fieldMap.parentName) {
    updates.parentName = toTitleCase(stripConversationalFillers(parentIntro[1]));
  }

  const nomineeIntro = cleaned.match(
    /(?:nominee)(?:'s)?\s*(?:name)?\s*(?:is|to|as|ka\s+naam)?\s+([a-zA-Z\u0900-\u097F\u0B80-\u0BFF\s]{2,40}?)(?=$|,|\s+(?:hai|aahe|and|\d))/i
  );
  if (nomineeIntro && fieldMap.nomineeName) {
    updates.nomineeName = toTitleCase(stripConversationalFillers(nomineeIntro[1]));
  }

  const collegeIntro = cleaned.match(
    /(?:college|institution|university|institute)(?:\s+name)?\s*(?:is|to|in|at)?\s+([a-zA-Z0-9\u0900-\u097F\u0B80-\u0BFF.\-\s]{2,50}?)(?=$|,|\s+(?:hai|aahe|and))/i
  );
  if (collegeIntro && fieldMap.collegeName) {
    updates.collegeName = toTitleCase(stripConversationalFillers(collegeIntro[1]));
  }

  // 5. Age extraction
  if (fieldMap.age) {
    const ageMatch = cleaned.match(
      /(?:age|umar|umra|vay|saal|years?\s*old|aged|grandfather\s+is|grandmother\s+is|father\s+is|mother\s+is|babuji\s+\w*\s*|dadaji\s+\w*\s*|he\s+is|she\s+is|i\s+am|i'm|उम्र|वय|साल)\s*(?:is|hai|aahe|:)?\s*(\d{1,3})\b|\b(\d{1,3})\s*(?:years?\s*old|yrs|saal|varsha|साल|वर्षे)/i
    );
    if (ageMatch) {
      const n = Number(ageMatch[1] || ageMatch[2]);
      if (n >= 1 && n <= 115) {
        updates.age = String(n);
        if (
          n >= 70 &&
          fieldMap.eligibilityCategory &&
          !updates.eligibilityCategory &&
          fieldMap.eligibilityCategory.options?.includes('Senior Citizen 70+')
        ) {
          updates.eligibilityCategory = 'Senior Citizen 70+';
        }
      }
    }
  }

  // 6. Village/City extraction
  if (fieldMap.villageOrCity) {
    const cityMatch = cleaned.match(
      /(?:from|village|town|city|gaon|gav|shahar|gramam|oor|गाँव|शहर|गाव)\s+(?:is\s+|ka\s+naam\s+)?([a-zA-Z\u0900-\u097F\u0B80-\u0BFF\s]{2,30}?)(?=$|,|\s+(?:in|state|district|se|mein|madhe|hai|aahe|\d))/i
    );
    if (cityMatch) {
      let candidate = stripConversationalFillers(cityMatch[1]);
      if (matchedStateAlias) {
        candidate = candidate.replace(new RegExp(matchedStateAlias, 'ig'), '').replace(/[,\s]+$/g, '').trim();
      }
      if (candidate && candidate.toLowerCase() !== (updates.state || '').toLowerCase()) {
        updates.villageOrCity = toTitleCase(candidate);
      }
    }
  }

  // 7. Mobile Number (exact 10 digits or +91 10 digits) — avoid stealing accountNumber when actively prompted
  const explicitlyAccount = /\b(account|khata|acc)\b|खाता|खाते/i.test(cleaned);
  const explicitlyMobile = /\b(mobile|phone|cell|contact|mob)\b|मोबाइल|मोबाईल|फोन|மொபைல்/i.test(transcript);
  if (
    fieldMap.mobileNumber &&
    !explicitlyAccount &&
    (lastPromptedFieldKey === 'mobileNumber' ||
      explicitKey === 'mobileNumber' ||
      explicitlyMobile ||
      (lastPromptedFieldKey !== 'accountNumber' && !formData?.mobileNumber))
  ) {
    const digitsOnly = digitExpanded.replace(/[\s\-()]/g, '');
    const digitsPure = digitsOnly.replace(/\D/g, '');
    if (digitsPure.length === 12 && digitsPure.startsWith('91')) {
      updates.mobileNumber = digitsPure.slice(2);
    } else if (digitsPure.length === 10) {
      const mobMatch = digitsOnly.match(/([6-9]\d{9})(?!\d)/);
      if (mobMatch) updates.mobileNumber = mobMatch[1];
    } else if (!explicitlyMobile && lastPromptedFieldKey !== 'mobileNumber' && explicitKey !== 'mobileNumber') {
      const embeddedMob = digitsOnly.match(/(?<!\d)([6-9]\d{9})(?!\d)/);
      if (embeddedMob) updates.mobileNumber = embeddedMob[1];
    }
  }

  // 8. IFSC Code
  if (fieldMap.ifscCode) {
    const compact = digitExpanded.toUpperCase().replace(/[\s\-]/g, '');
    const ifscMatch = compact.match(/([A-Z]{4}0[A-Z0-9]{6})/);
    if (ifscMatch) {
      updates.ifscCode = ifscMatch[1];
    }
  }

  // 9. Bank Name
  if (fieldMap.bankName) {
    const bank = matchBankName(cleaned);
    if (bank) updates.bankName = bank;
  }

  // 10. Account Number (9 to 18 digits)
  if (
    fieldMap.accountNumber &&
    (lastPromptedFieldKey === 'accountNumber' ||
      explicitKey === 'accountNumber' ||
      explicitlyAccount ||
      !updates.mobileNumber)
  ) {
    const compactDigits = digitExpanded.replace(/[\s\-]/g, '');
    const accMatch = compactDigits.match(/(?<!\d)(\d{9,18})(?!\d)/);
    if (accMatch && accMatch[1] !== updates.mobileNumber) {
      updates.accountNumber = accMatch[1];
    }
  }

  // 11. Aadhaar Last 4
  if (fieldMap.aadhaarLast4) {
    const pureDigits = digitExpanded.replace(/\D/g, '');
    if (
      (lastPromptedFieldKey === 'aadhaarLast4' ||
        explicitKey === 'aadhaarLast4' ||
        /aadhaar|aadhar|आधार|ஆதார்/i.test(transcript)) &&
      (pureDigits.length === 4 || pureDigits.length === 12)
    ) {
      updates.aadhaarLast4 = pureDigits.slice(-4);
    }
  }

  // 12. Land Area Acres
  if (fieldMap.landAreaAcres) {
    const landSource = parseIndianNumber(cleaned);
    const hasLandUnit = /(?:acres?|ekad|ekar|एकड़|एकर|ஏக்கர்)/i.test(cleaned);
    const landMatch = cleaned.match(/(\d+(?:\.\d+)?)\s*(?:acres?|ekad|ekar|एकड़|एकर|ஏக்கர்)/i);
    if (landMatch) {
      updates.landAreaAcres = landMatch[1];
    } else if (hasLandUnit && landSource !== null) {
      updates.landAreaAcres = landSource;
    }
  }

  // 13. Income & Loan amounts if labeled
  if (fieldMap.annualFamilyIncome && /income|aay|utpanna|varumanam|सालाना|वार्षिक|வருமானம்/i.test(cleaned)) {
    const val = parseIndianNumber(cleaned);
    if (val) updates.annualFamilyIncome = val;
  }
  if (fieldMap.loanAmountRequired && /loan|karj|rin|kadan|ऋण|कर्ज|கடன்/i.test(cleaned)) {
    const val = parseIndianNumber(cleaned);
    if (val) updates.loanAmountRequired = val;
  }
  if (fieldMap.familyMembersCount) {
    const famMatch = cleaned.match(
      /(\d{1,2})\s*(?:members?|family\s*members?|log|sadasya|people|person|सदस्य|लोग|உறுப்பினர்கள்)/i
    );
    if (famMatch) {
      updates.familyMembersCount = famMatch[1];
    }
  }

  // 14. Contextual single-field assignment (supports Review-screen inline explicit & old-value edits)
  let inferredReviewKey = null;
  if (currentStep >= 4 && !explicitKey && formData) {
    const lowerRaw = transcript.toLowerCase();
    for (const [fKey, fVal] of Object.entries(formData)) {
      if (!fVal || !fieldMap[fKey]) continue;
      const firstToken = String(fVal).trim().split(/\s+/)[0].toLowerCase();
      if (firstToken.length >= 2 && new RegExp(`\\b${firstToken.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(lowerRaw)) {
        inferredReviewKey = fKey;
        break;
      }
    }
  }

  const hasExplicitEditCue =
    currentStep >= 4 ||
    /\b(?:galat|change|badlo|badal|update|correct|wrong)\b|गलत|बदलो|चूक/i.test(transcript);
  const missingFieldKey = getNextMissingField(activeScheme, { ...formData, ...updates }, currentStep)?.key;
  const targetFieldKey =
    hasExplicitEditCue && (explicitKey || inferredReviewKey)
      ? explicitKey || inferredReviewKey
      : lastPromptedFieldKey && fieldMap[lastPromptedFieldKey]
      ? lastPromptedFieldKey
      : missingFieldKey || explicitKey || inferredReviewKey;

  if (allowContextualFallback && targetFieldKey && !updates[targetFieldKey]) {
    const targetField = fieldMap[targetFieldKey];
    let cleanCandidate = stripConversationalFillers(cleaned)
      .replace(/^(?:to|as|is|ko)\s+/i, '')
      .trim();
    if (targetFieldKey === 'villageOrCity' && matchedStateAlias) {
      cleanCandidate = cleanCandidate
        .replace(new RegExp(matchedStateAlias, 'ig'), '')
        .replace(/[,\s]+$/g, '')
        .trim();
    }

    if (targetField && cleanCandidate.length > 0) {
      if (targetField.type === 'number') {
        const num = parseIndianNumber(cleanCandidate);
        if (num !== null) {
          if (targetFieldKey === 'age') {
            const ageNum = Number(num);
            if (ageNum >= 1 && ageNum <= 115) updates[targetFieldKey] = String(ageNum);
          } else {
            updates[targetFieldKey] = num;
          }
        }
      } else if (targetField.type === 'tel') {
        const digits = spokenDigitsToCharString(cleanCandidate).replace(/\D/g, '');
        if (digits.length === 10) {
          updates[targetFieldKey] = digits;
        } else if (digits.length === 12 && digits.startsWith('91')) {
          updates[targetFieldKey] = digits.slice(2);
        }
      } else if (targetField.type === 'select') {
        const matched = matchDropdownOption(targetField, cleanCandidate, true);
        if (matched) updates[targetFieldKey] = matched;
      } else if (targetFieldKey === 'ifscCode') {
        const code = spokenDigitsToCharString(cleanCandidate)
          .toUpperCase()
          .replace(/[^A-Z0-9]/g, '');
        if (code.length >= 6 && /^[A-Z]{4}[A-Z0-9]{2,7}$/.test(code)) {
          updates[targetFieldKey] = code;
        }
      } else if (targetFieldKey === 'accountNumber') {
        const digits = spokenDigitsToCharString(cleanCandidate).replace(/\D/g, '');
        if (digits.length >= 6) updates[targetFieldKey] = digits;
      } else if (targetFieldKey === 'aadhaarLast4') {
        const digits = spokenDigitsToCharString(cleanCandidate).replace(/\D/g, '');
        if (digits.length === 4 || digits.length === 12) {
          updates[targetFieldKey] = digits.slice(-4);
        }
      } else if (targetFieldKey === 'khasraNumber') {
        const normalizedKhasra = spokenDigitsToCharString(cleanCandidate)
          .replace(/\s+(?:slash|by|bata|oblique)\s+/gi, '/')
          .replace(/\s*\/\s*/g, '/')
          .toUpperCase();
        updates[targetFieldKey] = normalizedKhasra;
      } else if (targetFieldKey === 'rationCardNumber') {
        updates[targetFieldKey] = spokenDigitsToCharString(cleanCandidate)
          .toUpperCase()
          .replace(/\s+/g, '');
      } else if (targetFieldKey === 'state') {
        updates[targetFieldKey] = matchState(cleanCandidate) || toTitleCase(cleanCandidate);
      } else if (targetFieldKey === 'bankName') {
        updates[targetFieldKey] = matchBankName(cleanCandidate) || toTitleCase(cleanCandidate);
      } else {
        // fullName, parentName, villageOrCity, collegeName, nomineeName
        updates[targetFieldKey] = toTitleCase(cleanCandidate);
      }
    }
  }

  return validateExtractedFields(updates, {
    rawText: cleaned,
    digitExpanded,
    targetFieldKey,
    explicitlyMobile,
    fieldMap,
  });
}

const HINDI_FIELD_LABELS = {
  fullName: 'नाम',
  parentName: 'माता-पिता का नाम',
  age: 'उम्र',
  state: 'राज्य',
  villageOrCity: 'गाँव या शहर',
  mobileNumber: 'मोबाइल नंबर',
  collegeName: 'कॉलेज का नाम',
  courseName: 'कोर्स',
  annualFamilyIncome: 'सालाना आय',
  loanAmountRequired: 'लोन की राशि',
  bankName: 'बैंक का नाम',
  preferredBank: 'बैंक',
  accountNumber: 'बैंक खाता नंबर',
  ifscCode: 'आई एफ एस सी कोड',
  aadhaarLast4: 'आधार के आखिरी चार अंक',
  landAreaAcres: 'ज़मीन',
  cropType: 'फसल',
  khasraNumber: 'खसरा नंबर',
  gasDistributor: 'गैस कंपनी',
  rationCardType: 'राशन कार्ड',
  rationCardNumber: 'राशन कार्ड नंबर',
  familyMembersCount: 'परिवार के लोग',
  nomineeName: 'नॉमिनी का नाम',
  nomineeRelation: 'नॉमिनी से रिश्ता',
  occupation: 'काम',
  rupayCardRequired: 'रुपे डेबिट कार्ड',
  eligibilityCategory: 'श्रेणी',
  preferredHospitalType: 'अस्पताल',
  areaType: 'इलाका',
  ownsPuccaHouse: 'पक्का घर',
};

const HINDI_ENUM_SPOKEN = {
  Yes: 'हाँ',
  No: 'नहीं',
  Engineering: 'इंजीनियरिंग',
  Medical: 'मेडिकल',
  Management: 'मैनेजमेंट',
  'Arts & Science': 'आर्ट्स एंड साइंस',
  Diploma: 'डिप्लोमा',
  Wheat: 'गेहूँ',
  Rice: 'चावल',
  Cotton: 'कपास',
  Sugarcane: 'गन्ना',
  Vegetables: 'सब्ज़ी',
  Indane: 'इंडेन',
  'Bharat Gas': 'भारत गैस',
  'HP Gas': 'एच पी गैस',
  BPL: 'बी पी एल कार्ड',
  Antyodaya: 'अंत्योदय कार्ड',
  'Priority Household': 'प्रायोरिटी कार्ड',
  'State Bank of India': 'स्टेट बैंक ऑफ इंडिया',
  'Punjab National Bank': 'पंजाब नेशनल बैंक',
  'Bank of Baroda': 'बैंक ऑफ बड़ौदा',
  'Union Bank of India': 'यूनियन बैंक ऑफ इंडिया',
  'India Post Payments Bank': 'इंडिया पोस्ट पेमेंट्स बैंक',
  'Bank of Maharashtra': 'बैंक ऑफ महाराष्ट्र',
  'Daily Wage Worker': 'दिहाड़ी मज़दूर',
  Farmer: 'किसान',
  Homemaker: 'गृहिणी',
  'Self-Employed': 'अपना काम',
  Student: 'छात्र',
  'Senior Citizen': 'वरिष्ठ नागरिक',
  Spouse: 'जीवनसाथी',
  Son: 'बेटा',
  Daughter: 'बेटी',
  Father: 'पिता',
  Mother: 'माता',
  'Senior Citizen 70+': 'सत्तर साल से ऊपर वरिष्ठ नागरिक',
  'BPL Family': 'बी पी एल परिवार',
  'Rural Household': 'गाँव का परिवार',
  'Urban Informal Worker': 'शहरी कामगार',
  'Government Hospital': 'सरकारी अस्पताल',
  'Empanelled Private Hospital': 'जुड़ा हुआ प्राइवेट अस्पताल',
  'Any Nearest Empanelled': 'पास का कोई भी जुड़ा हुआ अस्पताल',
  'Rural (Gramin)': 'ग्रामीण इलाका',
  'Urban (Shahri)': 'शहरी इलाका',
};

const HINDI_NUMBER_WORDS_SPOKEN = {
  1: 'एक',
  1.5: 'डेढ़',
  2: 'दो',
  2.5: 'ढाई',
  3: 'तीन',
  3.5: 'साढ़े तीन',
  4: 'चार',
  4.5: 'साढ़े चार',
  5: 'पाँच',
  6: 'छह',
  7: 'सात',
  8: 'आठ',
  9: 'नौ',
  10: 'दस',
  15: 'पंद्रह',
  20: 'बीस',
  25: 'पच्चीस',
  50: 'पचास',
};

function formatHindiMoney(rawVal) {
  const num = Number(rawVal);
  if (!Number.isFinite(num) || num <= 0) return null;
  if (num >= 100000) {
    const lakhs = num / 100000;
    const rounded = Math.round(lakhs * 10) / 10;
    const word = HINDI_NUMBER_WORDS_SPOKEN[rounded] || String(rounded);
    return `${word} लाख रुपये`;
  }
  if (num >= 1000 && num % 1000 === 0) {
    const thousands = num / 1000;
    const word = HINDI_NUMBER_WORDS_SPOKEN[thousands] || String(thousands);
    return `${word} हज़ार रुपये`;
  }
  return `${rawVal} रुपये`;
}

function buildHindiFieldConfirmation(fieldKey, rawVal) {
  const label = HINDI_FIELD_LABELS[fieldKey] || 'जानकारी';
  const mappedEnum = HINDI_ENUM_SPOKEN[String(rawVal)];
  if (mappedEnum) {
    return `बहुत बढ़िया, मैंने ${label} ${mappedEnum} भर दिया है।`;
  }
  if (fieldKey === 'annualFamilyIncome' || fieldKey === 'loanAmountRequired') {
    const moneyText = formatHindiMoney(rawVal);
    if (moneyText) return `बहुत बढ़िया, मैंने ${label} ${moneyText} भर दी है।`;
  }
  if (fieldKey === 'age') {
    return `जी, मैंने उम्र ${rawVal} साल भर दी है।`;
  }
  if (fieldKey === 'landAreaAcres') {
    return `जी, मैंने ज़मीन ${rawVal} एकड़ भर दी है।`;
  }
  if (fieldKey === 'ifscCode') {
    return `जी, मैंने आई एफ एस सी कोड ${formatHindiCodeSpoken(rawVal)} भर दिया है।`;
  }
  const str = String(rawVal || '').trim();
  if (str && !/[A-Za-z]/.test(str)) {
    return `जी, मैंने ${label} ${str} भर दिया है।`;
  }
  return `जी, मैंने आपका ${label} भर दिया है।`;
}

const HINDI_LETTER_READOUT = {
  A: 'ए', B: 'बी', C: 'सी', D: 'डी', E: 'ई', F: 'एफ', G: 'जी',
  H: 'एच', I: 'आई', J: 'जे', K: 'के', L: 'एल', M: 'एम', N: 'एन',
  O: 'ओ', P: 'पी', Q: 'क्यू', R: 'आर', S: 'एस', T: 'टी', U: 'यू',
  V: 'वी', W: 'डब्ल्यू', X: 'एक्स', Y: 'वाई', Z: 'ज़ेड',
};

export function formatHindiCodeSpoken(code) {
  return String(code || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, ' ')
    .replace(/[A-Z]/g, (ch) => ` ${HINDI_LETTER_READOUT[ch] || ch} `)
    .replace(/\s+/g, ' ')
    .trim();
}

function formatSpokenNumberSimple(val) {
  const num = Number(val);
  if (!Number.isFinite(num) || num <= 0) return String(val || '');
  if (num >= 100000) {
    const lakhs = Math.round((num / 100000) * 100) / 100;
    return `${lakhs} lakh`;
  }
  return num.toLocaleString('en-IN');
}

function buildMarathiFieldConfirmation(fieldKey, rawVal) {
  const mrLabels = {
    fullName: 'नाव',
    parentName: 'पालकांचे नाव',
    age: 'वय',
    state: 'राज्य',
    villageOrCity: 'गाव किंवा शहर',
    mobileNumber: 'मोबाईल नंबर',
    collegeName: 'कॉलेजचे नाव',
    courseName: 'कोर्स',
    annualFamilyIncome: 'वार्षिक उत्पन्न',
    loanAmountRequired: 'कर्जाची रक्कम',
    bankName: 'बँक',
    preferredBank: 'बँक',
    accountNumber: 'खाते क्रमांक',
    ifscCode: 'आय एफ एस सी कोड',
    aadhaarLast4: 'आधारचे शेवटचे चार अंक',
    landAreaAcres: 'शेतजमीन',
    cropType: 'पीक',
    khasraNumber: 'सातबारा क्रमांक',
    gasDistributor: 'गॅस कंपनी',
    rationCardType: 'रेशन कार्ड',
    familyMembersCount: 'कुटुंबातील सदस्य',
    nomineeName: 'नॉमिनीचे नाव',
    nomineeRelation: 'नॉमिनीशी नाते',
    occupation: 'व्यवसाय',
    rupayCardRequired: 'रुपे कार्ड',
    eligibilityCategory: 'पात्रता श्रेणी',
    preferredHospitalType: 'रुग्णालय',
    areaType: 'परिसर प्रकार',
    ownsPuccaHouse: 'पक्कं घर',
  };
  const label = mrLabels[fieldKey] || 'माहिती';
  if (rawVal === 'Yes') return `बरोबर आहे, ${label} होय असं भरलं आहे.`;
  if (rawVal === 'No') return `बरोबर आहे, ${label} नाही असं भरलं आहे.`;
  const str = String(rawVal || '').trim();
  if (str && !/[A-Za-z]/.test(str)) {
    return `बरोबर आहे, ${label} ${str} भरलं आहे.`;
  }
  return `बरोबर आहे, तुमचं ${label} भरलं आहे.`;
}

function buildConfirmationPhrase(lang, updates, scheme) {
  const keys = Object.keys(updates || {});
  if (keys.length === 0) return '';
  const allFields = getAllFieldsForScheme(scheme);
  const firstField = allFields.find((f) => f.key === keys[0]);
  const firstVal = updates[keys[0]];

  if (keys.length > 1) {
    if (lang === 'hi-IN') {
      const countWord = HINDI_NUMBER_WORDS_SPOKEN[keys.length] || String(keys.length);
      return `बहुत बढ़िया, मैंने आपकी ${countWord} जानकारियाँ भर दी हैं।`;
    }
    if (lang === 'mr-IN') return `बरोबर आहे, मी तुमची ${keys.length} माहिती भरली आहे.`;
    if (lang === 'bh') return `ठीक बा, ${keys.length} जानकारी भर देनी।`;
    return `Got it, updated ${keys.length} details.`;
  }

  if (lang === 'hi-IN') return buildHindiFieldConfirmation(keys[0], firstVal);
  if (lang === 'mr-IN') return buildMarathiFieldConfirmation(keys[0], firstVal);
  if (lang === 'bh') {
    const formattedBh =
      keys[0] === 'annualFamilyIncome' || keys[0] === 'loanAmountRequired'
        ? `${formatSpokenNumberSimple(firstVal)} रुपया`
        : firstVal;
    return `ठीक बा, ${formattedBh} दर्ज कर लेनी।`;
  }
  const formattedVal =
    keys[0] === 'annualFamilyIncome' || keys[0] === 'loanAmountRequired'
      ? `${formatSpokenNumberSimple(firstVal)} rupees`
      : firstVal;
  return `Got it — saved ${firstField?.label || keys[0]} as ${formattedVal}.`;
}

function buildValidationPrompt(lang, validationIssue) {
  const reason = validationIssue?.reason;
  if (reason === 'invalid_mobile') {
    if (lang === 'hi-IN') return 'माफ़ कीजिए, मोबाइल नंबर पूरे दस अंकों का होना चाहिए। कृपया दस अंकों का नंबर फिर से बताइए?';
    if (lang === 'mr-IN') return 'माफ करा, मोबाईल नंबर पूर्ण दहा अंकी हवा. कृपया दहा अंकी नंबर पुन्हा सांगा.';
    if (lang === 'bh') return 'माफ़ करब, मोबाइल नंबर पूरा दस अंक के होखे के चाहीं। कृपया दस अंक के नंबर फिर से बतायीं।';
    return 'Sorry, a mobile number must have 10 digits. Please repeat your 10-digit mobile number.';
  }
  if (reason === 'invalid_aadhaar') {
    if (lang === 'hi-IN') return 'माफ़ कीजिए, कृपया आधार कार्ड के आखिरी चार अंक साफ-साफ बताइए।';
    if (lang === 'mr-IN') return 'माफ करा, कृपया आधार कार्डचे शेवटचे चार अंक पुन्हा सांगा.';
    if (lang === 'bh') return 'माफ़ करब, कृपया आधार कार्ड के आखिरी चार अंक साफ-साफ बतायीं।';
    return 'Sorry, please tell me just the last 4 digits of your Aadhaar card.';
  }
  if (reason === 'invalid_age') {
    if (lang === 'hi-IN') return 'कृपया सही उम्र साल में बताइए, जैसे बीस या सत्तर साल।';
    if (lang === 'mr-IN') return 'कृपया तुमचं योग्य वय वर्षांत सांगा.';
    if (lang === 'bh') return 'कृपया सही उमर साल में बतायीं, जइसे बीस या सत्तर साल।';
    return 'Please tell me a valid age in years.';
  }
  if (reason === 'invalid_ifsc') {
    if (lang === 'hi-IN') return 'कृपया बैंक ब्रांच का पूरा ग्यारह अक्षर और अंकों वाला आई एफ एस सी कोड बताइए।';
    if (lang === 'mr-IN') return 'कृपया बँक शाखेचा पूर्ण आय एफ एस सी कोड पुन्हा सांगा.';
    if (lang === 'bh') return 'कृपया बैंक शाखा के पूरा ग्यारह अक्षर आ अंक वाला आई एफ एस सी कोड बतायीं।';
    return 'Please repeat your full 11-character bank IFSC code clearly.';
  }
  return '';
}

function formatValueForSummary(key, val, lang) {
  if (!val) return '';
  if (lang === 'hi-IN') {
    if (HINDI_ENUM_SPOKEN[val]) return HINDI_ENUM_SPOKEN[val];
    if (key === 'annualFamilyIncome' || key === 'loanAmountRequired') return formatHindiMoney(val) || val;
    if (key === 'ifscCode') return formatHindiCodeSpoken(val);
    if (key === 'age') return `${val} साल`;
    if (key === 'landAreaAcres') return `${val} एकड़`;
    return String(val);
  }
  if (lang === 'bh') {
    if (HINDI_ENUM_SPOKEN[val]) return HINDI_ENUM_SPOKEN[val];
    if (key === 'annualFamilyIncome' || key === 'loanAmountRequired') {
      return `${formatSpokenNumberSimple(val)} रुपया`;
    }
    if (key === 'ifscCode') return formatHindiCodeSpoken(val);
    if (key === 'age') return `${val} साल`;
    if (key === 'landAreaAcres') return `${val} एकड़`;
    return String(val);
  }
  if (key === 'annualFamilyIncome' || key === 'loanAmountRequired') {
    return `${formatSpokenNumberSimple(val)} rupees`;
  }
  return String(val);
}

export function buildReviewSummarySpeech(lang, scheme, formData) {
  if (!scheme) {
    return SUPPORTED_LANGUAGES[lang]?.reviewIntro || SUPPORTED_LANGUAGES['en-IN'].reviewIntro;
  }
  const d = formData || {};
  const docsText = formatRequiredDocsForSpeech(scheme, lang);
  const name = d.fullName || '';
  const bank = d.preferredBank || d.bankName || '';

  if (lang === 'hi-IN') {
    const schemeTitle = scheme.localizedNames?.['hi-IN'] || 'योजना';
    const parts = [`कृपया एक बार सारी जानकारी सुन लीजिए।`];
    const highlights = [];
    if (name && !/[A-Za-z]/.test(name)) highlights.push(`नाम ${name}`);
    if (scheme.id === 'pm_vidyalaxmi' && d.loanAmountRequired) {
      highlights.push(`लोन की राशि ${formatValueForSummary('loanAmountRequired', d.loanAmountRequired, lang)}`);
    } else if (scheme.id === 'pm_kisan' && d.landAreaAcres) {
      highlights.push(`ज़मीन ${d.landAreaAcres} एकड़`);
    } else if (scheme.id === 'ayushman_bharat' && d.eligibilityCategory) {
      highlights.push(`${formatValueForSummary('eligibilityCategory', d.eligibilityCategory, lang)}`);
    } else if (scheme.id === 'pm_ujjwala' && d.gasDistributor) {
      highlights.push(`${formatValueForSummary('gasDistributor', d.gasDistributor, lang)} गैस`);
    } else if (scheme.id === 'pm_jandhan' && bank) {
      highlights.push(`${formatValueForSummary('preferredBank', bank, lang)}`);
    } else if (scheme.id === 'pm_awas' && d.areaType) {
      highlights.push(`${formatValueForSummary('areaType', d.areaType, lang)}`);
      if (d.annualFamilyIncome) {
        highlights.push(`सालाना आय ${formatValueForSummary('annualFamilyIncome', d.annualFamilyIncome, lang)}`);
      }
    }
    if (highlights.length > 0) {
      parts.push(`${schemeTitle} में ${highlights.join(', ')} भरा गया है।`);
    }
    if (docsText) {
      parts.push(`ज़रुरी कागज़ात में ${docsText} तैयार रखें।`);
    }
    parts.push('क्या सब सही है? सबमिट करने के लिए हाँ बोलिए, या कोई जानकारी बदलनी हो तो बताइए।');
    return parts.join(' ');
  }

  if (lang === 'mr-IN') {
    const docsSentence = docsText ? `आवश्यक कागदपत्रांमध्ये ${docsText} तयार ठेवा.` : '';
    return `कृपया एकदा माहिती तपासून घ्या. ${name ? `नाव ${name} भरलं आहे.` : ''} ${docsSentence} सगळं बरोबर असल्यास अर्ज जमा करण्यासाठी होय म्हणा, किंवा काही बदलायचं असल्यास सांगा.`.replace(/\s+/g, ' ').trim();
  }

  if (lang === 'bh') {
    const docsSentence = docsText ? `जरूरी कागजात में ${docsText} तैयार रखीं।` : '';
    return `कृपया एक बेर सभे जानकारी सुन लीं। ${name ? `नाम ${name} भरल बा।` : ''} ${docsSentence} अगर सब ठीक बा त जमा करे खातिर हँ या ठीक बा बोलीं, या कुछ बदले के बा त बतायीं।`
      .replace(/\s+/g, ' ')
      .trim();
  }

  return `Your application is ready for review. Say 'submit' to generate your official QR receipt.`;
}

function handleMidFormQuestion({
  transcript,
  activeScheme,
  formData,
  currentStep,
  activeLanguage,
  lastPromptedFieldKey,
  detectedLang,
}) {
  if (!activeScheme) return null;
  const raw = (transcript || '').trim();
  const lower = raw.toLowerCase();
  const hasQuestionCue =
    /\?$/.test(raw) ||
    /\b(kya|ka|kaun|kawan|kitna|katna|kitne|kitni|kaise|kaese|kab|what|which|how\s+much|how\s+many|do\s+i|am\s+i|should\s+i|lagta|laagi|lagenge|lagte|milega|mili|milta|milenge|chahiye\s+hoga|konse|kaunse|kay|kiti|kothe)\b/i.test(
      lower
    ) ||
    /(क्या|का|कितना|कतना|कितने|कितनी|कौन|कवन|कैसे|कइसे|लागी|मिली|काय|किती|कोणती)/.test(raw);
  if (!hasQuestionCue) return null;

  const isDocQuestion =
    /\b(document|documents|doc|docs|kagaz|kaagaz|kaagzat|kagad|kagadpatra|paperwork|papers)\b/i.test(lower) ||
    /(कागज़|कागज़ात|कागज|दस्तावेज़|कागदपत्र)/.test(raw);
  const isEligibilityQuestion =
    /\b(eligible|eligibility|qualify|patra|paatra|apply\s+kar\s+sakta)\b/i.test(lower) ||
    /(पात्र|योग्य)/.test(raw);
  const isBenefitQuestion =
    /\b(kitna\s+loan|katna\s+loan|kitne\s+paise|kitna\s+milega|katna\s+mili|kitna\s+paisa|benefit|benefits|subsidy|fayda|interest|installment|kitna\s+cover)\b/i.test(
      lower
    ) || /(लाभ|सब्सिडी|ब्याज|फायदा|कर्ज|मदद)/.test(raw);

  if (!isDocQuestion && !isEligibilityQuestion && !isBenefitQuestion) {
    return null;
  }

  const nextMissing = getNextMissingField(activeScheme, formData, currentStep);
  const activeField =
    activeScheme.steps
      .flatMap((s) => s.fields)
      .find((f) => f.key === lastPromptedFieldKey) || nextMissing;
  const followUpPrompt =
    currentStep >= 4 || !nextMissing
      ? detectedLang === 'hi-IN'
        ? 'अब सबमिट करने के लिए हाँ बोलिए।'
        : detectedLang === 'mr-IN'
        ? 'आता अर्ज जमा करण्यासाठी होय म्हणा.'
        : detectedLang === 'bh'
        ? 'अब जमा करे खातिर हँ या ठीक बा बोलीं।'
        : 'Say Confirm when you are ready to submit.'
      : activeField?.prompts?.[detectedLang] || activeField?.prompts?.['en-IN'] || '';

  let answer = '';
  if (isDocQuestion) {
    const docsSpeech = formatRequiredDocsForSpeech(activeScheme, detectedLang);
    if (detectedLang === 'hi-IN') {
      answer = `इस योजना के लिए ${docsSpeech} चाहिए होंगे।`;
    } else if (detectedLang === 'mr-IN') {
      answer = `या योजनेसाठी ${docsSpeech} लागतील.`;
    } else if (detectedLang === 'bh') {
      answer = `एह योजना खातिर ${docsSpeech} लागी।`;
    } else {
      answer = `For ${activeScheme.shortTitle}, you will need ${docsSpeech}.`;
    }
  } else if (isEligibilityQuestion) {
    const insights = evaluateSchemeEligibility(activeScheme, formData);
    if (insights.length > 0) {
      answer = insights[0].spokenByLang?.[detectedLang] || insights[0].text;
    } else if (detectedLang === 'hi-IN') {
      answer = `${activeScheme.localizedNames?.['hi-IN'] || 'यह योजना'} पात्र नागरिकों के लिए है और बाकी जानकारी भरने पर आपकी पात्रता अपने-आप दिख जाएगी।`;
    } else if (detectedLang === 'mr-IN') {
      answer = 'पुढची माहिती भरल्यावर तुमची पात्रता लगेच दिसेल.';
    } else if (detectedLang === 'bh') {
      answer = 'बाकी जानकारी भरला पर राउर पात्रता अपने आप दिखाई दे दी।';
    } else {
      answer = `${activeScheme.shortTitle}: ${activeScheme.summary}`;
    }
  } else if (isBenefitQuestion) {
    const benefitByLang = {
      pm_vidyalaxmi: {
        'hi-IN': 'इसमें पढ़ाई के लिए दस से बीस लाख रुपये तक का बिना गारंटी लोन और तीन प्रतिशत ब्याज सब्सिडी मिल सकती है।',
        'mr-IN': 'या योजनेत शिक्षणासाठी दहा ते वीस लाख रुपयांपर्यंत कर्ज आणि तीन टक्के व्याज सवलत मिळू शकते.',
        bh: 'एह में पढ़ाई खातिर दस से बीस लाख रुपया तक बिना गारंटी लोन आ तीन प्रतिशत ब्याज छूट मिलेला।',
        'en-IN': activeScheme.benefitHighlight,
      },
      pm_kisan: {
        'hi-IN': 'किसान परिवारों को हर साल छह हज़ार रुपये तीन किस्तों में सीधे बैंक खाते में मिलते हैं।',
        'mr-IN': 'शेतकरी कुटुंबांना दरवर्षी सहा हजार रुपये थेट बँक खात्यात मिळतात.',
        bh: 'किसान परिवारन के हर साल छह हजार रुपया तीन किस्त में सीधा बैंक खाता में मिलेला।',
        'en-IN': activeScheme.benefitHighlight,
      },
      pm_ujjwala: {
        'hi-IN': 'पात्र परिवारों को मुफ़्त गैस कनेक्शन, पहला सिलेंडर और चूल्हा सहायता मिलती है।',
        'mr-IN': 'पात्र कुटुंबांना मोफत गॅस कनेक्शन आणि सबसिडी मिळते.',
        bh: 'पात्र परिवारन के मुफ्त गैस कनेक्शन, पहिला सिलेंडर आ चूल्हा मदद मिलेला।',
        'en-IN': activeScheme.benefitHighlight,
      },
      pm_jandhan: {
        'hi-IN': 'इसमें ज़ीरो बैलेंस बैंक खाता, मुफ़्त रुपे डेबिट कार्ड और दो लाख रुपये का दुर्घटना बीमा मिलता है।',
        'mr-IN': 'यात झिरो बॅलन्स खातं, मोफत रुपे कार्ड आणि दोन लाख रुपयांचा अपघात विमा मिळतो.',
        bh: 'एह में जीरो बैलेंस बैंक खाता, मुफ्त रुपे कार्ड आ दू लाख रुपया के दुर्घटना बीमा मिलेला।',
        'en-IN': activeScheme.benefitHighlight,
      },
      ayushman_bharat: {
        'hi-IN': 'इसमें हर साल पाँच लाख रुपये तक का मुफ़्त अस्पताल इलाज मिलता है, और सत्तर साल से ऊपर सभी बुज़ुर्ग पात्र हैं।',
        'mr-IN': 'यात दरवर्षी पाच लाख रुपयांपर्यंत मोफत उपचार मिळतात, आणि सत्तर वर्षांवरील सर्व नागरिक पात्र आहेत.',
        bh: 'एह में हर साल पाँच लाख रुपया तक मुफ्त इलाज मिलेला, आ सत्तर साल से ऊपर सभे बुजुर्ग पात्र बाड़न।',
        'en-IN': activeScheme.benefitHighlight,
      },
      pm_awas: {
        'hi-IN': 'पीएम आवास योजना में पहले पक्के घर के लिए एक लाख बीस हज़ार से ढाई लाख रुपये तक की सरकारी सहायता मिलती है।',
        'mr-IN': 'पीएम आवास योजनेत पहिल्या पक्क्या घरासाठी एक लाख वीस हजार ते अडीच लाख रुपयांपर्यंत मदत मिळते.',
        bh: 'पीएम आवास योजना में पहिला पक्का घर खातिर एक लाख बीस हजार से अढ़ाई लाख रुपया तक सरकारी मदद मिलेला।',
        'en-IN': activeScheme.benefitHighlight,
      },
    };
    answer =
      benefitByLang[activeScheme.id]?.[detectedLang] ||
      activeScheme.benefitHighlight ||
      activeScheme.summary;
  }

  return `${answer} ${followUpPrompt}`.replace(/\s+/g, ' ').trim();
}

function getSectionTransitionPhrase(lang, nextStepNum) {
  if (nextStepNum === 2) {
    if (lang === 'hi-IN') return 'अब योजना की जानकारी भरते हैं।';
    if (lang === 'mr-IN') return 'आता योजनेची माहिती भरूया.';
    if (lang === 'bh') return 'अब योजना के जानकारी भरल जाव।';
    return 'Moving to Scheme Details.';
  }
  if (nextStepNum === 3) {
    if (lang === 'hi-IN') return 'अब बैंक और कागज़ात की जानकारी भरते हैं।';
    if (lang === 'mr-IN') return 'आता बँक आणि कागदपत्रांची माहिती भरूया.';
    if (lang === 'bh') return 'अब बैंक आ दस्तावेज़ के जानकारी भरल जाव।';
    return 'Moving to Bank and Documents.';
  }
  return '';
}

function buildNextPromptReply(
  lang,
  scheme,
  updatedFormData,
  currentStep,
  prefixText = '',
  previousFormData = null
) {
  // Celebrate newly unlocked eligibility tier concisely without bloating
  let eligibilityNote = '';
  if (scheme && previousFormData) {
    const beforeIds = new Set(evaluateSchemeEligibility(scheme, previousFormData).map((b) => b.id));
    const afterBadges = evaluateSchemeEligibility(scheme, updatedFormData);
    const newlyUnlocked = afterBadges.find((b) => !beforeIds.has(b.id));
    if (newlyUnlocked) {
      eligibilityNote = newlyUnlocked.spokenByLang?.[lang] || newlyUnlocked.text;
    }
  }

  const nextMissing = getNextMissingField(scheme, updatedFormData, currentStep);
  if (!nextMissing) {
    // Inline correction already on Step 4 Review: confirm concisely & ask to submit
    if (currentStep >= 4 && prefixText) {
      const reconfirmCue =
        lang === 'hi-IN'
          ? 'क्या सब सही है? सबमिट करने के लिए हाँ बोलिए।'
          : lang === 'mr-IN'
          ? 'सगळं बरोबर असल्यास सबमिट करण्यासाठी होय म्हणा.'
          : lang === 'bh'
          ? 'अगर सब ठीक बा त जमा करे खातिर हँ या ठीक बा बोलीं।'
          : "Your application is ready for review. Say 'submit' to generate your official QR receipt.";
      return [prefixText, eligibilityNote, reconfirmCue].filter(Boolean).join(' ').trim();
    }
    const reviewSummary = buildReviewSummarySpeech(lang, scheme, updatedFormData);
    return [prefixText, eligibilityNote, reviewSummary].filter(Boolean).join(' ').trim();
  }

  const sectionCue =
    nextMissing.stepNumber > (currentStep || 1)
      ? getSectionTransitionPhrase(lang, nextMissing.stepNumber)
      : '';
  const prompt = nextMissing.prompts?.[lang] || nextMissing.prompts?.['en-IN'] || '';
  return [prefixText, eligibilityNote, sectionCue, prompt].filter(Boolean).join(' ').trim();
}

export function deterministicParse({
  screen,
  activeScheme,
  currentStep,
  formData,
  activeLanguage,
  transcript,
  lastPromptedFieldKey,
}) {
  const raw = (transcript || '').trim();
  const normalizedActiveLanguage = normalizeLanguageCode(activeLanguage);
  const langDetection = detectLanguageFromText(raw, normalizedActiveLanguage);
  const detectedLang =
    normalizedActiveLanguage === 'mr-IN' && !langDetection.explicitSwitch
      ? 'mr-IN'
      : langDetection.lang;
  const copy = SUPPORTED_LANGUAGES[detectedLang] || SUPPORTED_LANGUAGES['en-IN'];
  const command = detectCommand(raw);
  const inFormFlow = (screen === 'form' || screen === 'review') && Boolean(activeScheme);

  // Explicit language switch without other content
  if (langDetection.explicitSwitch && command === 'none') {
    const schemeHint = detectScheme(raw);
    if (!schemeHint) {
      if (inFormFlow) {
        return {
          detected_language: detectedLang,
          intent: 'command',
          scheme_id: activeScheme.id,
          field_updates: {},
          command: 'switch_language',
          tracking_id_query: null,
          spoken_reply: buildNextPromptReply(
            detectedLang,
            activeScheme,
            formData,
            currentStep,
            copy.languageSwitched
          ),
        };
      }
      return {
        detected_language: detectedLang,
        intent: 'command',
        scheme_id: null,
        field_updates: {},
        command: 'switch_language',
        tracking_id_query: null,
        spoken_reply:
          screen === 'status'
            ? `${copy.languageSwitched} ${copy.statusPrompt}`
            : getContinuousLanguageSwitchGreeting(detectedLang),
      };
    }
  }

  // Handle direct voice commands
  if (command !== 'none') {
    let reply = copy.helpReply;
    if (command === 'speak_slower') reply = copy.slowNotice;
    else if (command === 'speak_faster') reply = copy.fastNotice;
    else if (command === 'undo_last') reply = copy.undoNotice;
    else if (command === 'go_home') reply = `${copy.homeNotice} ${copy.homePrompt}`;
    else if (command === 'repeat') reply = '';
    else if (command === 'next_page' && activeScheme) {
      const nextStepNum = Math.min(4, (currentStep || 1) + 1);
      if (nextStepNum === 4) reply = buildReviewSummarySpeech(detectedLang, activeScheme, formData);
      else reply = buildNextPromptReply(detectedLang, activeScheme, formData, nextStepNum);
    } else if (command === 'prev_page' && activeScheme) {
      const prevStepNum = Math.max(1, (currentStep || 1) - 1);
      reply = buildNextPromptReply(detectedLang, activeScheme, formData, prevStepNum);
    }

    return {
      detected_language: detectedLang,
      intent: 'command',
      scheme_id: activeScheme?.id || null,
      field_updates: {},
      command,
      tracking_id_query: null,
      spoken_reply: reply,
    };
  }

  // Check Tracking ID / Status query
  const trackingId = extractTrackingId(raw);
  const wantsStatus =
    /\b(status|track|tracking|check\s+application|kahan\s+pahuncha|sthiti)\b/i.test(raw) ||
    /(स्थिति|स्थिती|स्टेटस)/.test(raw);
  if (trackingId || (wantsStatus && !inFormFlow)) {
    return {
      detected_language: detectedLang,
      intent: 'check_status',
      scheme_id: null,
      field_updates: {},
      command: 'none',
      tracking_id_query: trackingId,
      spoken_reply: trackingId
        ? detectedLang === 'hi-IN'
          ? `ट्रैकिंग आई डी ${formatHindiCodeSpoken(trackingId)} का स्टेटस देख रही हूँ।`
          : detectedLang === 'mr-IN'
          ? `ट्रॅकिंग आय डी ${trackingId} ची स्थिती तपासत आहे.`
          : detectedLang === 'bh'
          ? `ट्रैकिंग आईडी ${formatHindiCodeSpoken(trackingId)} के स्थिति देखत बानी।`
          : `Checking application status for Tracking ID ${trackingId}.`
        : copy.statusPrompt,
    };
  }

  // Mid-form conversational Q&A (documents, eligibility, loan/subsidy benefits)
  if (inFormFlow) {
    const qaReply = handleMidFormQuestion({
      transcript: raw,
      activeScheme,
      formData,
      currentStep,
      activeLanguage,
      lastPromptedFieldKey,
      detectedLang,
    });
    if (qaReply) {
      return {
        detected_language: detectedLang,
        intent: 'general_help',
        scheme_id: activeScheme.id,
        field_updates: {},
        command: 'none',
        tracking_id_query: null,
        spoken_reply: qaReply,
      };
    }
  }

  // Help intent
  if (
    /\b(help|madad|sahayata|kaise\s+kare|what\s+can\s+i\s+say)\b/i.test(raw) ||
    /(मदद|सहायता|मदत)/.test(raw)
  ) {
    return {
      detected_language: detectedLang,
      intent: 'general_help',
      scheme_id: activeScheme?.id || null,
      field_updates: {},
      command: 'none',
      tracking_id_query: null,
      spoken_reply: copy.helpReply,
    };
  }

  // Scheme selection (on home, status, or explicit scheme switch command inside form)
  const detectedSchemeId = detectScheme(raw);
  const explicitSchemeNameInText =
    /\b(vidyalaxmi|vidya\s*laxmi|vidya\s*lakshmi|pm[\s\-]*kisan|ujjwala|ujwala|jan\s*dhan|jandhan|ayushman|pm[\s\-]*jay|pm[\s\-]*ay|pmay|pm\s*awas|awas\s*yojana|pmvl|pmks|pmuj|pmjd|pmjy)\b/i.test(
      raw
    ) ||
    /(विद्यालक्ष्मी|शिक्षण\s*कर्ज|किसान\s*सम्मान|उज्ज्वला|गॅस\s*सिलेंडर|जन\s*धन|जनधन|बँक\s*खाते|आयुष्मान|आवास\s*योजना|घरकुल)/.test(
      raw
    );
  const explicitSwitchPhrase = /\b(apply\s+for|switch\s+(?:to|scheme)|open\s+scheme|start\s+new|select\s+scheme)\b/i.test(
    raw
  );

  if (
    detectedSchemeId &&
    (!inFormFlow ||
      (explicitSchemeNameInText && explicitSwitchPhrase) ||
      (/\bswitch\s+to\b/i.test(raw) && explicitSchemeNameInText))
  ) {
    const chosenScheme = getSchemeById(detectedSchemeId);
    const localizedScheme = chosenScheme.localizedNames?.[detectedLang] || chosenScheme.name;
    const { updates: openingUpdates } = extractFieldsDeterministically(
      raw,
      chosenScheme,
      1,
      {},
      null,
      false
    );
    const firstMissing = getNextMissingField(chosenScheme, openingUpdates, 1);
    const nextFieldPrompt =
      firstMissing?.prompts?.[detectedLang] ||
      firstMissing?.prompts?.['en-IN'] ||
      chosenScheme.steps[0].fields[0].prompts?.[detectedLang] ||
      chosenScheme.steps[0].fields[0].prompts?.['en-IN'];

    let intro = '';
    if (detectedLang === 'en-IN') {
      if (chosenScheme.id === 'ayushman_bharat' && openingUpdates.age) {
        const ageNum = Number(openingUpdates.age);
        intro =
          ageNum >= 70
            ? `Got it — I've opened Ayushman Bharat and noted age ${ageNum}, which qualifies for Senior 70 plus cover. ${nextFieldPrompt}`
            : `Got it — I've opened Ayushman Bharat and noted age ${ageNum}. ${nextFieldPrompt}`;
      } else if (Object.keys(openingUpdates).length > 0) {
        const ackParts = [];
        if (openingUpdates.loanAmountRequired) {
          ackParts.push(`loan amount ${formatSpokenNumberSimple(openingUpdates.loanAmountRequired)} rupees`);
        }
        if (openingUpdates.annualFamilyIncome) {
          ackParts.push(`income ${formatSpokenNumberSimple(openingUpdates.annualFamilyIncome)} rupees`);
        }
        if (openingUpdates.age) ackParts.push(`age ${openingUpdates.age}`);
        if (openingUpdates.landAreaAcres) ackParts.push(`${openingUpdates.landAreaAcres} acres land`);
        if (openingUpdates.state) ackParts.push(`state ${openingUpdates.state}`);
        const detailNote = ackParts.length > 0 ? ` and noted ${ackParts.join(', ')}` : '';
        intro = `Got it — I've opened ${chosenScheme.shortTitle}${detailNote}. ${nextFieldPrompt}`;
      } else {
        intro = `Got it — I've opened ${chosenScheme.shortTitle}. ${nextFieldPrompt}`;
      }
    } else {
      intro =
        detectedLang === 'hi-IN'
          ? `बहुत अच्छा, ${localizedScheme} का फ़ॉर्म खोल रही हूँ। ${nextFieldPrompt}`
          : detectedLang === 'mr-IN'
          ? `छान, ${localizedScheme} चा अर्ज उघडत आहे. ${nextFieldPrompt}`
          : `बहुत बढ़िया, ${localizedScheme} के फ़ॉर्म खोलत बानी। ${nextFieldPrompt}`;
    }

    return {
      detected_language: detectedLang,
      intent: 'select_scheme',
      scheme_id: detectedSchemeId,
      field_updates: openingUpdates,
      command: 'none',
      tracking_id_query: null,
      spoken_reply: intro,
    };
  }

  // Form / Review screen logic
  if (inFormFlow) {
    const nextMissingBefore = getNextMissingField(activeScheme, formData, 1);
    const hasCorrectionCue =
      /\b(?:nahi|naahi|naikhe|na|galat|change|badlo|badal|update|mat|wrong|sorry|ruko|wait|pachhe)\b/i.test(raw) ||
      /(नहीं|गलत|बदलो|रुको|नाही|चूक|नइखे|पाछे|ना(?=$|[\s,।]))/.test(raw);
    const isConfirming =
      (/\b(submit|confirm|yes|han|haan|haa|ha|ok|okay|correct|sahi\s+hai|sahi\s+ba|thik\s+ba|theek\s+hai|jama\s+karo|jama\s+karin|bhej\s+do|apply\s+karo|hoy|saadar)\b/i.test(
        raw
      ) ||
        /(हँ|हाँ|सबमिट(?:\s*करा)?|जमा\s*करो|जमा\s*करीं|ठीक\s*बा|सही\s*बा|होय|(?:^|[\s,।])हो(?=$|[\s,।])|सादर\s*करा)/.test(raw)) &&
      !hasCorrectionCue;

    if ((!nextMissingBefore || currentStep === 4 || screen === 'review') && isConfirming) {
      return {
        detected_language: detectedLang,
        intent: 'confirm_submit',
        scheme_id: activeScheme.id,
        field_updates: {},
        command: 'none',
        tracking_id_query: null,
        spoken_reply: '',
      };
    }

    const { updates: fieldUpdates, validationIssue } = extractFieldsDeterministically(
      raw,
      activeScheme,
      currentStep,
      formData,
      lastPromptedFieldKey
    );

    if (
      (!nextMissingBefore || currentStep === 4 || screen === 'review') &&
      isConfirming &&
      Object.keys(fieldUpdates).length === 0
    ) {
      return {
        detected_language: detectedLang,
        intent: 'confirm_submit',
        scheme_id: activeScheme.id,
        field_updates: {},
        command: 'none',
        tracking_id_query: null,
        spoken_reply: '',
      };
    }

    if (Object.keys(fieldUpdates).length === 0) {
      if (validationIssue) {
        return {
          detected_language: detectedLang,
          intent: 'fill_fields',
          scheme_id: activeScheme.id,
          field_updates: {},
          validation_issue: validationIssue,
          command: 'none',
          tracking_id_query: null,
          spoken_reply: buildValidationPrompt(detectedLang, validationIssue),
        };
      }
      const retryPrompt = buildNextPromptReply(detectedLang, activeScheme, formData, currentStep);
      const retryPrefix =
        detectedLang === 'hi-IN'
          ? 'माफ़ कीजिए, मैं ठीक से समझ नहीं पाई।'
          : detectedLang === 'mr-IN'
          ? 'माफ करा, मला स्पष्ट समजलं नाही.'
          : detectedLang === 'bh'
          ? 'माफ़ करब, हम ठीक से समझ ना पइनी।'
          : "Sorry, I didn't catch that clearly.";
      return {
        detected_language: detectedLang,
        intent: 'fill_fields',
        scheme_id: activeScheme.id,
        field_updates: {},
        command: 'none',
        tracking_id_query: null,
        spoken_reply: `${retryPrefix} ${retryPrompt}`,
      };
    }

    const merged = { ...formData, ...fieldUpdates };
    const ack = buildConfirmationPhrase(detectedLang, fieldUpdates, activeScheme);

    return {
      detected_language: detectedLang,
      intent: 'fill_fields',
      scheme_id: activeScheme.id,
      field_updates: fieldUpdates,
      command: 'none',
      tracking_id_query: null,
      spoken_reply: buildNextPromptReply(
        detectedLang,
        activeScheme,
        merged,
        currentStep,
        ack,
        formData
      ),
    };
  }

  // Default fallback on Home / Status
  return {
    detected_language: detectedLang,
    intent: screen === 'status' ? 'check_status' : 'general_help',
    scheme_id: null,
    field_updates: {},
    command: 'none',
    tracking_id_query: null,
    spoken_reply: screen === 'status' ? copy.statusPrompt : copy.homePrompt,
  };
}

function sanitizeAiResponse(parsed, context) {
  const { screen, activeScheme, currentStep, formData, activeLanguage } = context;
  const normalizedActiveLang = normalizeLanguageCode(activeLanguage);
  const validLangs = ['en-IN', 'hi-IN', 'mr-IN', 'bh'];
  const validIntents = [
    'select_scheme',
    'fill_fields',
    'command',
    'confirm_submit',
    'check_status',
    'general_help',
  ];
  const validCommands = [
    'none',
    'repeat',
    'speak_slower',
    'speak_faster',
    'undo_last',
    'next_page',
    'prev_page',
    'switch_language',
    'go_home',
    'toggle_large_text',
  ];

  const { explicitSwitch } = detectLanguageFromText(
    context.transcript || '',
    normalizedActiveLang
  );
  const candidateLang = parsed?.detected_language
    ? normalizeLanguageCode(parsed.detected_language)
    : '';
  const intent = validIntents.includes(parsed?.intent) ? parsed.intent : 'general_help';
  const command = validCommands.includes(parsed?.command) ? parsed.command : 'none';
  const detected_language =
    normalizedActiveLang === 'mr-IN' && !explicitSwitch && command !== 'switch_language'
      ? 'mr-IN'
      : validLangs.includes(candidateLang)
      ? candidateLang
      : normalizedActiveLang;
  const scheme_id = getSchemeById(parsed?.scheme_id)?.id || activeScheme?.id || null;

  // Validate field_updates against active scheme schema without letting junk enter formData
  const sanitizedUpdates = {};
  let validationIssue = null;
  const targetScheme = getSchemeById(scheme_id) || activeScheme;
  if (targetScheme && parsed?.field_updates && typeof parsed.field_updates === 'object') {
    const allFields = getAllFieldsForScheme(targetScheme);
    const fieldMap = Object.fromEntries(allFields.map((f) => [f.key, f]));

    for (const [k, rawVal] of Object.entries(parsed.field_updates)) {
      const schemaField = fieldMap[k];
      if (!schemaField || rawVal === null || rawVal === undefined) continue;
      const strVal = String(rawVal).trim();
      if (!strVal) continue;

      if (schemaField.type === 'select' && schemaField.options) {
        const exact = schemaField.options.find(
          (opt) => opt.toLowerCase() === strVal.toLowerCase()
        );
        const mapped = exact || matchDropdownOption(schemaField, strVal, true);
        if (mapped) sanitizedUpdates[k] = mapped;
      } else if (schemaField.type === 'number') {
        const num = parseIndianNumber(strVal) || strVal.replace(/[^0-9.]/g, '');
        if (num) {
          if (k === 'age') {
            const ageNum = Number(num);
            if (ageNum >= 1 && ageNum <= 115) {
              sanitizedUpdates[k] = String(ageNum);
            } else {
              validationIssue = { fieldKey: 'age', reason: 'invalid_age' };
            }
          } else {
            sanitizedUpdates[k] = num;
          }
        }
      } else if (k === 'ifscCode') {
        const cleanIfsc = spokenDigitsToCharString(strVal)
          .toUpperCase()
          .replace(/[^A-Z0-9]/g, '');
        if (/^[A-Z]{4}[A-Z0-9]{2,7}$/.test(cleanIfsc) && cleanIfsc.length >= 6) {
          sanitizedUpdates[k] = cleanIfsc;
        } else {
          validationIssue = { fieldKey: 'ifscCode', reason: 'invalid_ifsc' };
        }
      } else if (k === 'mobileNumber') {
        const digits = spokenDigitsToCharString(strVal).replace(/\D/g, '');
        if (digits.length === 10) {
          sanitizedUpdates[k] = digits;
        } else if (digits.length === 12 && digits.startsWith('91')) {
          sanitizedUpdates[k] = digits.slice(2);
        } else {
          validationIssue = { fieldKey: 'mobileNumber', reason: 'invalid_mobile' };
        }
      } else if (k === 'aadhaarLast4') {
        const digits = spokenDigitsToCharString(strVal).replace(/\D/g, '');
        if (digits.length === 4 || digits.length === 12) {
          sanitizedUpdates[k] = digits.slice(-4);
        } else {
          validationIssue = { fieldKey: 'aadhaarLast4', reason: 'invalid_aadhaar' };
        }
      } else if (k === 'bankName') {
        sanitizedUpdates[k] = matchBankName(strVal) || toTitleCase(strVal);
      } else if (k === 'state') {
        sanitizedUpdates[k] = matchState(strVal) || toTitleCase(strVal);
      } else {
        sanitizedUpdates[k] = strVal;
      }
    }
  }

  let spoken_reply = typeof parsed?.spoken_reply === 'string' ? parsed.spoken_reply.trim() : '';
  const selectedSchemeObj = intent === 'select_scheme' ? getSchemeById(parsed?.scheme_id) : null;
  if (selectedSchemeObj) {
    if (
      selectedSchemeObj.id === 'ayushman_bharat' &&
      sanitizedUpdates.age &&
      Number(sanitizedUpdates.age) >= 70 &&
      !sanitizedUpdates.eligibilityCategory
    ) {
      sanitizedUpdates.eligibilityCategory = 'Senior Citizen 70+';
    }
    const firstField = selectedSchemeObj.steps?.[0]?.fields?.[0];
    const wrongOpeningQuestion =
      firstField?.key === 'fullName' &&
      !sanitizedUpdates.fullName &&
      /(aadhaar|आधार|bank|बैंक|account|mobile|मोबाइल|ifsc|income)/i.test(
        spoken_reply
      );
    if (!spoken_reply || wrongOpeningQuestion) {
      const nextMissingAfterOpen = getNextMissingField(selectedSchemeObj, sanitizedUpdates, 1);
      const targetPromptField = nextMissingAfterOpen || firstField;
      const localizedScheme =
        selectedSchemeObj.localizedNames?.[detected_language] || selectedSchemeObj.name;
      const firstFieldPrompt =
        targetPromptField?.prompts?.[detected_language] || targetPromptField?.prompts?.['en-IN'] || '';
      spoken_reply =
        detected_language === 'hi-IN'
          ? `बहुत अच्छा, ${localizedScheme} का फ़ॉर्म खोल रही हूँ। ${firstFieldPrompt}`
          : detected_language === 'mr-IN'
          ? `छान, ${localizedScheme} चा अर्ज उघडत आहे. ${firstFieldPrompt}`
          : detected_language === 'bh'
          ? `बहुत बढ़िया, ${localizedScheme} के फ़ॉर्म खोलत बानी। ${firstFieldPrompt}`
          : `Got it — I've opened ${selectedSchemeObj.shortTitle}. ${firstFieldPrompt}`;
    }
  }
  if (validationIssue && Object.keys(sanitizedUpdates).length === 0) {
    spoken_reply = spoken_reply || buildValidationPrompt(detected_language, validationIssue);
  }
  const hasLeakedHindiInMarathi =
    detected_language === 'mr-IN' &&
    /(?:^|[\s,।?!])(हूँ|हैं|चाहते\s+हैं|बताइए|कीजिए|रही\s+हूँ|रहा\s+हूँ|माफ़\s+कीजिए|आपका\s+नाम)(?=$|[\s,।?!])/.test(
      spoken_reply
    );
  if ((!spoken_reply || hasLeakedHindiInMarathi) && command !== 'repeat' && intent !== 'confirm_submit') {
    if ((screen === 'form' || screen === 'review') && targetScheme) {
      const merged = { ...formData, ...sanitizedUpdates };
      spoken_reply = buildNextPromptReply(
        detected_language,
        targetScheme,
        merged,
        currentStep,
        Object.keys(sanitizedUpdates).length > 0
          ? buildConfirmationPhrase(detected_language, sanitizedUpdates, targetScheme)
          : '',
        formData
      );
    } else if (intent === 'select_scheme' && selectedSchemeObj) {
      const localizedScheme =
        selectedSchemeObj.localizedNames?.[detected_language] || selectedSchemeObj.name;
      const nextMissingAfterOpen = getNextMissingField(selectedSchemeObj, sanitizedUpdates, 1);
      const targetPromptField = nextMissingAfterOpen || selectedSchemeObj.steps?.[0]?.fields?.[0];
      const firstFieldPrompt =
        targetPromptField?.prompts?.[detected_language] || targetPromptField?.prompts?.['en-IN'] || '';
      spoken_reply = `छान, ${localizedScheme} चा अर्ज उघडत आहे. ${firstFieldPrompt}`;
    } else {
      spoken_reply = SUPPORTED_LANGUAGES[detected_language]?.homePrompt || '';
    }
  }

  const normalizedTracking = parsed?.tracking_id_query
    ? extractTrackingId(String(parsed.tracking_id_query)) ||
      String(parsed.tracking_id_query).trim().toUpperCase()
    : null;

  return {
    detected_language,
    intent,
    scheme_id: intent === 'select_scheme' ? getSchemeById(parsed?.scheme_id)?.id || null : scheme_id,
    field_updates: sanitizedUpdates,
    validation_issue: validationIssue,
    command,
    tracking_id_query: normalizedTracking,
    spoken_reply,
  };
}

async function parseGeminiHttpError(response) {
  let detail = response.statusText || 'Request failed';
  try {
    const rawText = await response.text();
    if (rawText) {
      try {
        const errJson = JSON.parse(rawText);
        detail = errJson?.error?.message || rawText;
      } catch {
        detail = rawText;
      }
    }
  } catch {
    // Ignore body read error
  }
  return `HTTP ${response.status}: ${detail}`;
}

function stripJsonFences(rawText) {
  let cleaned = (rawText || '').trim();
  if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
  }
  return cleaned;
}

function extractGeminiText(data, modelName = PRIMARY_MODEL) {
  const candidate = data?.candidates?.[0];
  const finishReason = candidate?.finishReason;
  if (finishReason && finishReason !== 'STOP') {
    console.warn(`[Gov Assistant Gemini] finishReason="${finishReason}" from ${modelName}`);
  }
  const parts = candidate?.content?.parts;
  if (!Array.isArray(parts)) return { text: '', finishReason };
  const raw = parts
    .filter((p) => p && p.thought !== true && typeof p.text === 'string')
    .map((p) => p.text)
    .join('\n');
  return { text: stripJsonFences(raw), finishReason };
}

function getThinkingConfigForModel(modelName) {
  return modelName === PRIMARY_MODEL
    ? { thinkingLevel: 'low' }
    : { thinkingLevel: 'minimal' };
}

function summarizeFallbackReason(err) {
  const msg = err?.message || String(err || 'Unknown error');
  if (err?.name === 'AbortError' || msg === 'timeout') return 'Timeout (8s)';
  const httpMatch = msg.match(/HTTP\s+(\d{3})/);
  if (httpMatch) return `HTTP ${httpMatch[1]}`;
  if (/JSON/i.test(msg)) return 'Invalid JSON';
  if (/Empty/i.test(msg)) return 'Empty Response';
  if (/Failed to fetch|NetworkError/i.test(msg)) return 'Network Error';
  return msg.slice(0, 48);
}

function buildCombinedAbortSignal(timeoutMs = 8000, externalSignal = null) {
  const controller = new AbortController();
  let timedOut = false;

  const onExternalAbort = () => {
    try {
      controller.abort(externalSignal?.reason || 'aborted');
    } catch {
      controller.abort();
    }
  };

  if (externalSignal) {
    if (externalSignal.aborted) {
      onExternalAbort();
    } else if (typeof externalSignal.addEventListener === 'function') {
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }
  }

  const timeoutId = setTimeout(() => {
    timedOut = true;
    try {
      controller.abort('timeout');
    } catch {
      controller.abort();
    }
  }, timeoutMs);

  const cleanup = () => {
    clearTimeout(timeoutId);
    if (externalSignal && typeof externalSignal.removeEventListener === 'function') {
      externalSignal.removeEventListener('abort', onExternalAbort);
    }
  };

  return {
    signal: controller.signal,
    cleanup,
    didTimeout: () => timedOut,
  };
}

async function callGeminiEndpoint({
  modelName,
  apiKey,
  contents,
  useStructuredSchema = false,
  externalSignal = null,
  timeoutMs = 1200,
}) {
  const { signal, cleanup, didTimeout } = buildCombinedAbortSignal(timeoutMs, externalSignal);

  const generationConfig = {
    responseMimeType: 'application/json',
    maxOutputTokens: 1024,
    thinkingConfig: getThinkingConfigForModel(modelName),
  };

  if (useStructuredSchema) {
    generationConfig.responseJsonSchema = RESPONSE_JSON_SCHEMA;
  }

  try {
    const response = await fetch(getGeminiEndpoint(modelName), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      signal,
      body: JSON.stringify({
        contents,
        generationConfig,
      }),
    });

    cleanup();

    if (!response.ok) {
      const errMsg = await parseGeminiHttpError(response);
      const error = new Error(errMsg);
      error.status = response.status;
      throw error;
    }

    const data = await response.json();
    const { text, finishReason } = extractGeminiText(data, modelName);
    if (!text) {
      throw new Error(
        finishReason
          ? `Empty Gemini response (finishReason: ${finishReason})`
          : `Empty response from ${modelName}`
      );
    }

    const parsed = JSON.parse(text);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('Malformed JSON object shape from Gemini');
    }

    const modelVersion =
      typeof data?.modelVersion === 'string' && data.modelVersion.trim()
        ? data.modelVersion.trim()
        : modelName;

    return { parsed, modelVersion };
  } catch (err) {
    cleanup();
    if (didTimeout() && !externalSignal?.aborted) {
      const timeoutErr = new Error('timeout');
      timeoutErr.name = 'AbortError';
      console.error('[Gov Assistant Gemini Error]', timeoutErr);
      throw timeoutErr;
    }
    if (!externalSignal?.aborted) {
      console.error('[Gov Assistant Gemini Error]', err);
    }
    throw err;
  }
}

async function callGeminiWithSchemaFallback({
  modelName,
  apiKey,
  contents,
  useStructuredSchema = true,
  externalSignal = null,
  timeoutMs = 1200,
}) {
  try {
    return await callGeminiEndpoint({
      modelName,
      apiKey,
      contents,
      useStructuredSchema,
      externalSignal,
      timeoutMs,
    });
  } catch (err) {
    if (!externalSignal?.aborted && useStructuredSchema && err?.status === 400) {
      console.warn(
        `[Gov Assistant Gemini] ${modelName} returned HTTP 400 with responseJsonSchema (${err.message}); retrying with responseMimeType only.`
      );
      return callGeminiEndpoint({
        modelName,
        apiKey,
        contents,
        useStructuredSchema: false,
        externalSignal,
        timeoutMs,
      });
    }
    throw err;
  }
}

export async function testGeminiConnection(keyOverride) {
  const apiKey = (keyOverride ?? resolveGeminiApiKey())?.trim();
  if (!apiKey) {
    return { ok: false, message: 'No Gemini API key provided.' };
  }

  const contents = [
    {
      role: 'user',
      parts: [{ text: 'Respond with JSON: {"status":"connected"}' }],
    },
  ];

  try {
    let result;
    try {
      result = await callGeminiEndpoint({
        modelName: PRIMARY_MODEL,
        apiKey,
        contents,
        useStructuredSchema: false,
        timeoutMs: 8000,
      });
    } catch (primaryErr) {
      if (primaryErr?.status === 429 || primaryErr?.status === 503 || primaryErr?.status === 404) {
        console.warn(
          `[Gov Assistant Gemini Test] ${PRIMARY_MODEL} returned HTTP ${primaryErr.status}, falling back to ${FALLBACK_MODEL}`
        );
        result = await callGeminiEndpoint({
          modelName: FALLBACK_MODEL,
          apiKey,
          contents,
          useStructuredSchema: false,
          timeoutMs: 8000,
        });
      } else {
        throw primaryErr;
      }
    }

    latestVerifiedModelVersion = result.modelVersion;
    return { ok: true, modelVersion: result.modelVersion, message: 'Connected!' };
  } catch (err) {
    console.error('[Gov Assistant Gemini Error]', err);
    const msg =
      err?.name === 'AbortError' || err?.message === 'timeout'
        ? 'Request timed out (8s) while contacting Gemini API.'
        : err?.message || String(err);
    return { ok: false, message: msg };
  }
}

export async function processUserSpeech(context) {
  const {
    screen,
    activeScheme,
    currentStep,
    formData,
    activeLanguage: rawActiveLanguage,
    transcript,
    lastPromptedFieldKey,
    lastAssistantQuestion = '',
    recentTurns = [],
    signal: externalSignal,
  } = context;
  const activeLanguage = normalizeLanguageCode(rawActiveLanguage);
  const normalizedContext = { ...context, activeLanguage };

  // Local-first synchronous parse (<5ms) so deterministic intents & fields never wait on network
  const localResult = deterministicParse(normalizedContext);
  const localHasUpdates =
    localResult.field_updates && Object.keys(localResult.field_updates).length > 0;
  const localHasSpecificQa =
    localResult.intent === 'general_help' &&
    (screen === 'form' || screen === 'review') &&
    localResult.spoken_reply &&
    localResult.spoken_reply !== SUPPORTED_LANGUAGES[localResult.detected_language]?.helpReply;
  const isLocallyResolved =
    localResult.command !== 'none' ||
    localResult.intent === 'confirm_submit' ||
    localResult.intent === 'select_scheme' ||
    (localResult.intent === 'check_status' && Boolean(localResult.tracking_id_query)) ||
    (localResult.intent === 'fill_fields' && localHasUpdates && !localResult.validation_issue) ||
    localHasSpecificQa;

  const apiKey = resolveGeminiApiKey();
  if (!apiKey || isLocallyResolved) {
    return {
      ...localResult,
      modelVersion: latestVerifiedModelVersion || (apiKey ? 'Instant Local Engine' : 'Offline Fallback'),
      source: apiKey ? 'local-fast' : 'fallback',
      fallbackReason: apiKey ? null : 'No API key configured',
    };
  }

  // Enforce strict 1200ms total network budget for complex free-form utterances
  const budget = buildCombinedAbortSignal(1200, externalSignal);

  try {
    const currentStepObj = activeScheme
      ? activeScheme.steps.find((s) => s.stepNumber === currentStep)
      : null;
    const currentStepFields = currentStepObj?.fields || [];

    const allSchemaFieldsList = activeScheme ? getAllFieldsForScheme(activeScheme) : [];
    const allFilledValues = {};
    for (const f of allSchemaFieldsList) {
      const val = formData?.[f.key];
      if (val !== undefined && val !== null && String(val).trim() !== '') {
        allFilledValues[f.key] = val;
      }
    }

    const remainingFieldsOnStep = [];
    for (const f of currentStepFields) {
      const val = formData?.[f.key];
      if (val === undefined || val === null || String(val).trim() === '') {
        remainingFieldsOnStep.push({
          key: f.key,
          label: f.label,
          type: f.type,
          options: f.options || undefined,
        });
      }
    }

    const expectedFieldSchema =
      currentStepFields.find((f) => f.key === lastPromptedFieldKey) ||
      getNextMissingField(activeScheme, formData, currentStep);

    const expectedNextField = expectedFieldSchema
      ? {
          key: expectedFieldSchema.key,
          label: expectedFieldSchema.label,
          type: expectedFieldSchema.type,
          options: expectedFieldSchema.options || undefined,
        }
      : null;

    const activeSchemeMetadata = activeScheme
      ? {
          id: activeScheme.id,
          name: activeScheme.name,
          prefix: activeScheme.prefix,
          summary: activeScheme.summary,
          benefitHighlight: activeScheme.benefitHighlight,
          requiredDocuments: activeScheme.requiredDocuments,
          steps: activeScheme.steps.map((s) => ({
            stepNumber: s.stepNumber,
            title: s.title,
            fields: s.fields.map((f) => ({
              key: f.key,
              label: f.label,
              type: f.type,
              options: f.options || undefined,
            })),
          })),
        }
      : null;

    const eligibilityInsights = activeScheme
      ? evaluateSchemeEligibility(activeScheme, formData).map((b) => ({
          id: b.id,
          text: b.text,
          spokenByLang: b.spokenByLang?.[activeLanguage] || b.text,
        }))
      : [];

    const recentTurnsSummary = Array.isArray(recentTurns)
      ? recentTurns
          .slice(-3)
          .map((t, idx) => `Turn ${idx + 1}: User="${t.user || ''}" | Assistant="${t.assistant || ''}"`)
      : [];

    const systemInstruction = `You are Gov Assistant, a warm, empathetic, voice-first Civic Services Co-Pilot helping Indian citizens (including elderly and rural users) fill out official Indian government scheme forms.

INDIAN SPEECH-RECOGNITION & EXTRACTION RULES:
1. Understand English, Hinglish, Hindi (hi-IN), Marathi (mr-IN), and Bhojpuri (bh, both Devanagari and Romanized Bhojpuri) — including messy Web Speech STT spellings and mid-sentence self-corrections.
2. Interpret SHORT ANSWERS (e.g., "25", "Pune", "Haan", "Thik ba", "Indane", "Engineering") directly against "expected_next_field" and "last_assistant_question". When "intent"="select_scheme", ask ONLY for that scheme's "first_field" (never Aadhaar or bank details out of order).
3. Handle Web Speech API misspellings of Indian scheme names cleanly:
   - "vidya lakshmi" / "vidyalaxmi" / "engineering loan" / "education loan" / "padhai" / "laika ke padhai" -> "pm_vidyalaxmi"
   - "pm kishan" / "pm kisan" / "kheti" / "farmer" / "shetkari" -> "pm_kisan"
   - "ujwala" / "ujjwala" / "lpg" / "gas" / "chulha" / "cylinder" -> "pm_ujjwala"
   - "jan dhan" / "jandhan" / "zero balance" / "bank khata" / "khate ughadayche" -> "pm_jandhan"
   - "ayushman" / "aayushman" / "health card" / "hospital bima" / "ilaaj card" / "dawai" / "babuji" / "dadaji" / "arogya bima" / 70+ health cover -> "ayushman_bharat"
   - "awas" / "pmay" / "ghar ke liye awas" / "housing scheme" / "pucca house" / "gharkul" / "makaan" -> "pm_awas"
4. Output ALL "field_updates" in CLEAN OFFICIAL ENGLISH:
   - Banks: "SBI" / "State Bank" -> "State Bank of India", "PNB" -> "Punjab National Bank", "BOB" -> "Bank of Baroda", "Post Office bank" / "IPPB" -> "India Post Payments Bank".
   - Numbers & Units: "dhai lakh" -> "250000", "paune do lakh" -> "175000", "sawa teen acre" -> "3.25", "sadhe teen" -> "3.5", spoken digit runs like "nine eight double two..." -> compact digits.
   - Dropdowns must match exact schema options (e.g. "haan card chahiye" -> "Yes", "70 saal se zyada" -> "Senior Citizen 70+", "gramin" / "gaon" -> "Rural (Gramin)", "shahri" / "shahar" -> "Urban (Shahri)", "kacha ghar hai" / "nahi hai pucca ghar" -> "No" for ownsPuccaHouse).
5. Self-Corrections & Review Edits: Always honor "nahi ruko", "sorry", "galti se bol diya", "change karo", or inline edits on "review" (e.g., "naam galat hai, Aarav nahi Rohan hai" -> {"fullName": "Rohan"}) without sending them back to Step 1; update in place and ask to confirm & submit.
6. Smart Validation Without Frustration: If mobileNumber doesn't have 10 digits, aadhaarLast4 isn't 4 digits, age isn't realistic (1-115), or IFSC is clearly incomplete, do NOT output junk in "field_updates"; gently ask them to repeat that value clearly.
7. Mid-Form Conversational Q&A: If the citizen pauses to ask about required documents ("Isme kya documents lagenge?"), loan/benefit amount ("Kitna loan milega?"), or eligibility ("Kya main eligible hoon?"), set intent="general_help", field_updates={}, answer accurately in 1-2 short sentences using "active_scheme_metadata" and "eligibility_insights", AND gently re-ask "expected_next_field".
8. Live Eligibility Praise & Zero Redundancy: Never repeat the entire form state on every turn. Confirm ONLY newly updated field(s), briefly congratulate if they just qualified for a benefit tier (e.g., 3% subvention for income <= 8 lakh, 70+ universal cover on Ayushman Bharat, ₹6,000 DBT, BPL LPG, Jan Dhan cover), smoothly announce if moving to the next section, and ask ONLY for the single next missing field.
9. Step-4 Review & Status Lookup: When all required fields are complete (moving to or on "review"), read a clean paced summary (key entered details + required documents list) in short sentences and ask for clear confirmation ("haan", "yes", "ho", "aam"). For status checks, normalize spoken Tracking IDs (e.g. "P M V L 2026 4829" -> "PMVL-2026-4829").

NATIVE LANGUAGE & TTS PURITY RULES:
- Preserve "active_language" unless the user clearly speaks another language or explicitly asks to switch; never flip language just for a name, city, or digits.
- Hindi ("hi-IN", including Hinglish): ALWAYS write "spoken_reply" in warm, everyday pure Devanagari script (zero Romanized Hinglish, zero stiff words like "प्रविष्ट कीजिए"/"पंजीकरण"/"आवेदनकर्ता"/"निर्दिष्ट करें", zero "₹" or English acronyms—write "ढाई लाख रुपये", "पीएम विद्यालक्ष्मी", "पीएम आवास योजना", "आई एफ एस सी कोड", "बी पी एल कार्ड" in Devanagari). Keep to 1-2 short warm sentences.
  * Bad: "आपकी वार्षिक पारिवारिक आय ₹250000 सफलतापूर्वक प्रविष्ट कर दी गई है।"
  * Good (Next Question): "बहुत बढ़िया, मैंने सालाना आय ढाई लाख रुपये भर दी है। अब आप किस कॉलेज में पढ़ना चाहते हैं, उसका नाम बताइए।"
  * Good (Review): "कृपया एक बार सारी जानकारी सुन लीजिए। नाम आरव पाटिल, कॉलेज का नाम सी ओ ई पी पुणे, और लोन की राशि पाँच लाख रुपये। क्या सब सही है? सबमिट करने के लिए हाँ बोलिए।"
- Marathi ("mr-IN"): ALWAYS keep detected_language="mr-IN" when active_language is "mr-IN" (unless explicitly commanded to switch). Speak natural, polite Marathi in Devanagari ONLY ("नमस्कार! आता आपण मराठीत बोलूया.", "तुमचं पूर्ण नाव सांगा", "बरोबर आहे, भरलं आहे", "सबमिट करण्यासाठी होय म्हणा") — NEVER use Hindi grammar ("हैं", "चाहते हैं", "बताइए", "कीजिए"). All "field_updates" MUST still be clean official English.
- Bhojpuri ("bh"): Warm, polite, everyday Devanagari Bhojpuri ("प्रणाम! बतायीं रउआ कौन सरकारी योजना खातिर आवेदन करे के चाहत बानी?", "ठीक बा, दर्ज कर लेनी।", "जमा करे खातिर हँ या ठीक बा बोलीं") — never mix English sentences or stiff Sanskritized Hindi. All "field_updates" MUST still be clean official English.
- English ("en-IN"): Warm, confident, crisp Indian English — strictly 1 to 2 short demo-ready sentences. Confirm captured values concisely and flow right into the next question (e.g., "Got it — I've opened Ayushman Bharat and noted age 72, which qualifies for Senior 70 plus cover. What is the applicant's full name?"). For final review say: "Your application is ready for review. Say 'submit' to generate your official QR receipt."`;

    const userPayload = {
      current_screen: screen,
      active_language: activeLanguage,
      active_scheme_id: activeScheme?.id || null,
      active_scheme_metadata: activeSchemeMetadata,
      current_step: currentStep,
      last_assistant_question: lastAssistantQuestion,
      expected_next_field: expectedNextField,
      remaining_fields_on_step: remainingFieldsOnStep,
      already_filled_values: allFilledValues,
      eligibility_insights: eligibilityInsights,
      available_schemes: SCHEMES.map((s) => ({
        id: s.id,
        name: s.name,
        prefix: s.prefix,
        benefitHighlight: s.benefitHighlight,
        requiredDocuments: s.requiredDocuments,
        first_field: s.steps?.[0]?.fields?.[0]
          ? {
              key: s.steps[0].fields[0].key,
              label: s.steps[0].fields[0].label,
            }
          : null,
      })),
      recent_turns: recentTurnsSummary,
      user_spoken_transcript: transcript,
    };

    const statelessContents = [
      {
        role: 'user',
        parts: [
          {
            text: `${systemInstruction}\n\nLIVE TURN CONTEXT & USER TRANSCRIPT (JSON):\n${JSON.stringify(
              userPayload
            )}`,
          },
        ],
      },
    ];

    let responseBundle;
    try {
      responseBundle = await callGeminiWithSchemaFallback({
        modelName: PRIMARY_MODEL,
        apiKey,
        contents: statelessContents,
        useStructuredSchema: true,
        externalSignal: budget.signal,
        timeoutMs: 1200,
      });
    } catch (primaryErr) {
      if (externalSignal?.aborted || budget.didTimeout()) throw primaryErr;
      if (
        primaryErr?.status === 429 ||
        primaryErr?.status === 503 ||
        primaryErr?.status === 404
      ) {
        console.warn(
          `[Gov Assistant Gemini] ${PRIMARY_MODEL} returned HTTP ${primaryErr.status}, falling back to ${FALLBACK_MODEL}`
        );
        responseBundle = await callGeminiWithSchemaFallback({
          modelName: FALLBACK_MODEL,
          apiKey,
          contents: statelessContents,
          useStructuredSchema: true,
          externalSignal: budget.signal,
          timeoutMs: 1200,
        });
      } else {
        throw primaryErr;
      }
    } finally {
      budget.cleanup();
    }

    const { parsed, modelVersion } = responseBundle;
    latestVerifiedModelVersion = modelVersion;

    const sanitized = sanitizeAiResponse(parsed, normalizedContext);
    const fallback = localResult;
    if (fallback.command !== 'none' && sanitized.command === 'none') {
      return {
        ...fallback,
        modelVersion,
        source: 'gemini',
        fallbackReason: null,
      };
    }
    if (fallback.tracking_id_query && !sanitized.tracking_id_query) {
      return {
        ...sanitized,
        intent: 'check_status',
        tracking_id_query: fallback.tracking_id_query,
        spoken_reply: sanitized.spoken_reply || fallback.spoken_reply,
        modelVersion,
        source: 'gemini',
        fallbackReason: null,
      };
    }
    if (
      sanitized.scheme_id &&
      sanitized.scheme_id === fallback.scheme_id &&
      fallback.field_updates &&
      Object.keys(fallback.field_updates).length > 0 &&
      (sanitized.intent === 'select_scheme' || Object.keys(sanitized.field_updates).length === 0)
    ) {
      sanitized.field_updates = {
        ...fallback.field_updates,
        ...sanitized.field_updates,
      };
    }

    return {
      ...sanitized,
      modelVersion,
      source: 'gemini',
      fallbackReason: null,
    };
  } catch (err) {
    budget.cleanup();
    if (externalSignal?.aborted) {
      console.warn('[Gov Assistant Gemini] Aborted by user interrupt.');
      return {
        aborted: true,
        detected_language: activeLanguage,
        intent: 'general_help',
        scheme_id: null,
        field_updates: {},
        command: 'none',
        tracking_id_query: null,
        spoken_reply: '',
        modelVersion: latestVerifiedModelVersion || 'Offline Fallback',
        source: 'aborted',
        fallbackReason: 'Interrupted',
      };
    }
    console.error('[Gov Assistant Gemini Error]', err);
    const reason = summarizeFallbackReason(err);
    return {
      ...localResult,
      modelVersion: latestVerifiedModelVersion || 'Offline Fallback',
      source: 'fallback',
      fallbackReason: reason,
    };
  }
}

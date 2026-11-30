import { useCallback, useEffect, useRef, useState } from 'react';
import { SUPPORTED_LANGUAGES, normalizeLanguageCode } from '../data/schemes.js';

const TARGET_LOCALES = ['en-IN', 'hi-IN', 'mr-IN', 'bh'];

const ENGLISH_DEMO_GREETING =
  'Welcome to Gov Assistant. I can help you apply for PM Vidyalaxmi, PM-KISAN, PM Ujjwala, PM Jan Dhan, Ayushman Bharat, or PM Awas Yojana — just tell me what you need.';

const CONTINUOUS_GREETINGS_BY_LANG = {
  'en-IN': ENGLISH_DEMO_GREETING,
  'hi-IN':
    'नमस्ते! आप पीएम विद्यालक्ष्मी, पीएम किसान, उज्ज्वला योजना, जन धन योजना, आयुष्मान भारत, या पीएम आवास योजना में से किसका फ़ॉर्म भरना चाहते हैं?',
  'mr-IN':
    'नमस्कार! तुम्हाला पीएम विद्यालक्ष्मी, पीएम किसान, उज्ज्वला योजना, जन धन योजना, आयुष्मान भारत, की पीएम आवास योजना यापैकी कोणता अर्ज भरायचा आहे?',
  bh: 'प्रणाम! रउआ पीएम विद्यालक्ष्मी, पीएम किसान, उज्ज्वला योजना, जन धन योजना, आयुष्मान भारत, या पीएम आवास योजना में से कौन योजना खातिर आवेदन करे के चाहत बानी?',
};

const ENGLISH_VOICE_BLACKLIST =
  /\b(albert|bad\s*news|bahh|bells|boing|bubbles|cellos|fred|junior|kathy|organ|ralph|trinoids|whisper|zarvox)\b/i;

const ALLOWED_SINGLE_WORD_COMMANDS = new Set([
  'yes',
  'no',
  'submit',
  'confirm',
  'back',
  'next',
  'stop',
  'help',
  'status',
  'demo',
  'repeat',
  'undo',
  'slower',
  'faster',
  'ok',
  'okay',
  'haan',
  'haa',
  'ha',
  'na',
  'hoy',
  'done',
  'cancel',
  'home',
]);

const NOISE_HALLUCINATIONS = new Set([
  'folder',
  'uh',
  'um',
  'umm',
  'hmm',
  'hm',
  'ah',
  'er',
  'erm',
  'the',
  'a',
  'an',
  'oh',
  'mhm',
  'mm',
  'uhh',
]);

function toSpeechRecognitionLocale(langCode) {
  const normalized = normalizeLanguageCode(langCode);
  if (normalized === 'bh') return 'hi-IN';
  return normalized;
}

function numberToIndianWords(numValue) {
  const num = Number(numValue);
  if (!Number.isFinite(num) || num < 0) return String(numValue);
  if (num === 0) return '0';
  const rounded = Math.round(num);
  if (rounded >= 10000000) {
    const crores = Math.floor(rounded / 10000000);
    const rem = rounded % 10000000;
    return rem > 0 ? `${crores} crore ${numberToIndianWords(rem)}` : `${crores} crore`;
  }
  if (rounded >= 100000) {
    const lakhs = Math.floor(rounded / 100000);
    const rem = rounded % 100000;
    return rem > 0 ? `${lakhs} lakh ${numberToIndianWords(rem)}` : `${lakhs} lakh`;
  }
  if (rounded >= 1000) {
    const thousands = Math.floor(rounded / 1000);
    const rem = rounded % 1000;
    return rem > 0 ? `${thousands} thousand ${rem}` : `${thousands} thousand`;
  }
  return String(rounded);
}

export function formatTextForSpeech(text, lang = 'en-IN') {
  let out = String(text || '').replace(/[*_#]+/g, ' ');
  const resolved = normalizeLanguageCode(lang);
  if (resolved === 'en-IN' || !/[\u0900-\u097F]/.test(out)) {
    // Expand Indian currency ranges & figures (₹10L–₹20L, ₹2,50,000, ₹6,000, ₹5,00,000, ₹5L)
    out = out
      .replace(
        /₹\s*(\d+(?:\.\d+)?)\s*L\s*[–—-]\s*₹?\s*(\d+(?:\.\d+)?)\s*L\b/gi,
        (_, a, b) => `${a} to ${b} lakh rupees`
      )
      .replace(/₹\s*(\d+(?:\.\d+)?)\s*L\b/gi, (_, a) => `${a} lakh rupees`)
      .replace(/₹\s*(\d+(?:\.\d+)?)\s*lakhs?\b/gi, (_, a) => `${a} lakh rupees`)
      .replace(/₹\s*([\d,]+(?:\.\d+)?)/g, (_, numStr) => {
        const cleanNum = Number(numStr.replace(/,/g, ''));
        return Number.isFinite(cleanNum) ? `${numberToIndianWords(cleanNum)} rupees` : numStr;
      })
      .replace(/\bPM-?JAY\b/gi, 'P M Jay')
      .replace(/\bPMAY\b/gi, 'P M Awas Yojana')
      .replace(/\bPM-?KISAN\b/gi, 'P M Kisan')
      .replace(/\bLPG\b/g, 'L P G')
      .replace(/\bDBT\b/g, 'direct benefit transfer')
      .replace(/\b70\s*\+/g, '70 plus')
      .replace(/\be-?KYC\b/gi, 'e K Y C')
      .replace(/\bIFSC\b/g, 'I F S C');
  }
  return stripIsolatedSpeechPunctuation(out);
}

export function normalizeEnglishTranscript(text) {
  const collapsed = String(text || '').replace(/\s+/g, ' ').trim();
  if (!collapsed) return '';

  const singleWord = collapsed.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (!collapsed.includes(' ') && !/[\u0900-\u097F]/.test(collapsed)) {
    if (NOISE_HALLUCINATIONS.has(singleWord)) return '';
    if (
      singleWord.length <= 2 &&
      !/^\d+$/.test(singleWord) &&
      !ALLOWED_SINGLE_WORD_COMMANDS.has(singleWord)
    ) {
      return '';
    }
  }

  let normalized = collapsed
    // Indian English number normalization
    .replace(/\btwo\s+(?:and\s+a\s+half|point\s+five)\s+lacs?\b/gi, '2.5 lakh')
    .replace(/\btwo\s+(?:and\s+a\s+half|point\s+five)\s+lakhs?\b/gi, '2.5 lakh')
    .replace(/\bone\s+(?:and\s+a\s+half|point\s+five)\s+lacs?\b/gi, '1.5 lakh')
    .replace(/\bone\s+(?:and\s+a\s+half|point\s+five)\s+lakhs?\b/gi, '1.5 lakh')
    .replace(/\bthree\s+(?:and\s+a\s+half|point\s+five)\s+(?:lacs?|lakhs?)\b/gi, '3.5 lakh')
    .replace(/\blacs?\b/gi, 'lakh')
    // Phonetic Indian scheme name corrections
    .replace(/\bpm\s*(?:kitchen|kissan|kishan)\b|\bkissan\b/gi, 'pm kisan')
    .replace(/\b(?:pm\s*)?(?:vidya\s*laxmi|vidya\s*lakshmi|vidyalakshmi)\b/gi, 'pm vidyalaxmi')
    .replace(/\b(?:pm\s*)?(?:ujala|ujwala|ujjwala)\b/gi, 'pm ujjwala')
    .replace(/\b(?:ayush\s*man|aayushman|ayushmaan|ayushman)(?:\s+bharat)?\b/gi, 'ayushman bharat')
    .replace(/\b(?:pm\s*)?(?:jan\s*dhan|jandhan|jan\s*dan)\b/gi, 'pm jan dhan')
    .replace(/\b(?:pm\s*)?(?:awas|avaas|awaas)\b/gi, 'pm awas');

  return normalized.replace(/\s+/g, ' ').trim();
}

function pickBestEnglishVoice(voices) {
  if (!voices || voices.length === 0) return null;
  const eligible = voices.filter(
    (v) => v.lang?.toLowerCase().startsWith('en') && !ENGLISH_VOICE_BLACKLIST.test(v.name || '')
  );
  if (eligible.length === 0) return null;

  // 1. Natural neural browser voices
  const neural = eligible.find((v) =>
    /google\s*uk\s*english\s*female|google\s*us\s*english|microsoft\s*neerja|microsoft\s*prabhat|microsoft\s*aria|\bnatural\b/i.test(
      v.name || ''
    )
  );
  if (neural) return neural;

  // 2. Indian English (en-IN) voices
  const indian = eligible.find(
    (v) =>
      /\b(rishi|veena|isha|sangeeta)\b/i.test(v.name || '') ||
      v.lang?.toLowerCase() === 'en-in'
  );
  if (indian) return indian;

  // 3. High-quality macOS/desktop voices
  const desktop = eligible.find((v) =>
    /\b(ava|samantha|karen|tessa|daniel)\b/i.test(v.name || '')
  );
  if (desktop) return desktop;

  // 4. Any other non-blacklisted English voice
  return eligible[0];
}

function pickBestHindiVoice(voices) {
  if (!voices || voices.length === 0) return null;
  const hiVoices = voices.filter((v) => v.lang?.toLowerCase().startsWith('hi'));

  // 1. Google हिन्दी (or matching /google.*(hindi|हिन्दी)/i)
  const googleHindi =
    hiVoices.find((v) => /google.*(hindi|हिन्दी)/i.test(v.name || '')) ||
    voices.find((v) => /google.*(hindi|हिन्दी)/i.test(v.name || ''));
  if (googleHindi) return googleHindi;

  // 2. Microsoft Swara / Microsoft Madhur
  const microsoftHindi =
    hiVoices.find((v) => /microsoft.*(swara|madhur)|\b(swara|madhur)\b/i.test(v.name || '')) ||
    voices.find((v) => /microsoft.*(swara|madhur)/i.test(v.name || ''));
  if (microsoftHindi) return microsoftHindi;

  // 3. Lekha (macOS native Hindi)
  const lekhaVoice =
    hiVoices.find((v) => /\blekha\b/i.test(v.name || '')) ||
    voices.find((v) => /\blekha\b/i.test(v.name || ''));
  if (lekhaVoice) return lekhaVoice;

  // 4. Any other voice where lang.toLowerCase().startsWith('hi')
  const hiInVoice = hiVoices.find((v) => v.lang?.toLowerCase() === 'hi-in');
  return hiInVoice || hiVoices[0] || null;
}

function preferNaturalRegionalVoice(list) {
  if (!list || list.length === 0) return null;
  const natural = list.find((v) =>
    /google|microsoft|natural|neural|swara|lekha|rishi|neerja|vani|pallavi|aarohi|heera|kalpana|valluvar/i.test(
      v.name
    )
  );
  if (natural) return natural;
  const local = list.find((v) => v.localService === true);
  return local || list[0];
}

function stripIsolatedSpeechPunctuation(text) {
  return String(text || '')
    .replace(/[—–]+/g, ', ')
    .replace(/[?!।]+/g, ' ')
    .replace(/(^|\s)[.,;:]+(?=\s|$)/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function pickBestVoice(langCode, voices) {
  if (!voices || voices.length === 0) return null;
  const target = normalizeLanguageCode(langCode).toLowerCase();
  const base = target.split('-')[0];

  if (base === 'hi' || base === 'bh' || base === 'bho') {
    return pickBestHindiVoice(voices);
  }

  if (base === 'en') {
    return pickBestEnglishVoice(voices);
  }

  if (base === 'mr') {
    const mrCandidates = voices.filter(
      (v) =>
        v.lang?.toLowerCase().startsWith('mr') ||
        /marathi|मराठी|\baarohi\b/i.test(v.name || '')
    );
    if (mrCandidates.length > 0) {
      return preferNaturalRegionalVoice(mrCandidates);
    }
    // Internal-only TTS fallback: read Devanagari Marathi via an hi-IN voice without mutating active state
    return pickBestHindiVoice(voices);
  }

  const exactMatches = voices.filter((v) => v.lang?.toLowerCase() === target);
  if (exactMatches.length > 0) return preferNaturalRegionalVoice(exactMatches);

  const baseInMatches = voices.filter(
    (v) => v.lang?.toLowerCase().startsWith(base) && v.lang?.toLowerCase().includes('in')
  );
  if (baseInMatches.length > 0) return preferNaturalRegionalVoice(baseInMatches);

  const baseMatches = voices.filter((v) => v.lang?.toLowerCase().startsWith(base));
  if (baseMatches.length > 0) return preferNaturalRegionalVoice(baseMatches);

  return null;
}

function buildVoiceCache(voices) {
  const cache = {};
  for (const locale of TARGET_LOCALES) {
    cache[locale] = pickBestVoice(locale, voices);
  }
  return cache;
}

function splitLongClause(clause, maxLen = 320) {
  const trimmed = clause.trim();
  if (!trimmed) return [];
  if (trimmed.length <= maxLen) return [trimmed];

  // Never split at commas; wrap cleanly at word boundaries only when exceeding maxLen
  const words = trimmed.split(/\s+/);
  const chunks = [];
  let buf = '';
  for (const word of words) {
    if (!buf) {
      buf = word;
    } else if (`${buf} ${word}`.length <= maxLen) {
      buf = `${buf} ${word}`;
    } else {
      chunks.push(buf);
      buf = word;
    }
  }
  if (buf) chunks.push(buf);

  return chunks;
}

export function splitIntoSpeechChunks(text, maxLen = 320, mergeThreshold = 260) {
  const clean = (text || '').replace(/\s+/g, ' ').trim();
  if (!clean) return [];

  // Split only at true sentence-ending punctuation (. ? ! ।) followed by whitespace or end-of-string
  const sentences = [];
  let start = 0;
  for (let i = 0; i < clean.length; i += 1) {
    const ch = clean[i];
    if (ch === '.' || ch === '?' || ch === '!' || ch === '।') {
      const next = clean[i + 1];
      const isEnd = next === undefined;
      const isFollowedBySpace = next === ' ';
      if (ch === '।' || isEnd || isFollowedBySpace) {
        const segment = clean.slice(start, i + 1).trim();
        if (segment) sentences.push(segment);
        start = i + 1;
      }
    }
  }
  if (start < clean.length) {
    const tail = clean.slice(start).trim();
    if (tail) sentences.push(tail);
  }

  // Keep consecutive sentences in a single utterance unless accumulated text exceeds 260 chars
  const merged = [];
  let acc = '';
  for (const sentence of sentences) {
    if (sentence.length > maxLen) {
      if (acc) {
        merged.push(acc);
        acc = '';
      }
      merged.push(...splitLongClause(sentence, maxLen));
    } else if (!acc) {
      acc = sentence;
    } else if (`${acc} ${sentence}`.length <= mergeThreshold) {
      acc = `${acc} ${sentence}`;
    } else {
      merged.push(acc);
      acc = sentence;
    }
  }
  if (acc) merged.push(acc);

  return merged;
}

export function useVoiceEngine({
  activeLanguage,
  activeScheme,
  currentStep,
  formData,
  onTranscriptFinal,
}) {
  const [voiceState, setVoiceState] = useState('paused'); // 'listening' | 'thinking' | 'speaking' | 'paused'
  const [needsWakeOverlay, setNeedsWakeOverlay] = useState(false);
  const [speechRate, setSpeechRate] = useState(1.0);
  const [userCaption, setUserCaption] = useState('');
  const [assistantCaption, setAssistantCaption] = useState('');
  const [speechSupported, setSpeechSupported] = useState(true);

  const activeLanguageRef = useRef(activeLanguage);
  const activeSchemeRef = useRef(activeScheme);
  const currentStepRef = useRef(currentStep);
  const formDataRef = useRef(formData);
  const speechRateRef = useRef(speechRate);
  const onTranscriptFinalRef = useRef(onTranscriptFinal);

  // Strict ref-backed state machine: 'idle' | 'listening' | 'thinking' | 'speaking'
  const phaseRef = useRef('idle');
  const isMutedRef = useRef(true);
  const micBlockedRef = useRef(false);
  const isProcessingRef = useRef(false);
  const ignoreResultsRef = useRef(false);
  const needsWakeRef = useRef(false);

  const recognitionRef = useRef(null);
  const sttLocaleOverrideRef = useRef(null);
  const voicesRef = useRef([]);
  const cachedVoicesRef = useRef({});
  const utteranceRef = useRef(null);
  const speechQueueRef = useRef([]);
  const isQueuePlayingRef = useRef(false);
  const isSpeakingRef = useRef(false);
  const lastQueuedSpeechRef = useRef({ text: '', time: 0 });
  const idleWaitersRef = useRef([]);
  const inFlightAbortRef = useRef(null);
  const pendingTranscriptRef = useRef('');
  const finalTranscriptBufferRef = useRef('');
  const currentInterimRef = useRef('');

  const restartTimerRef = useRef(null);
  const debounceTimerRef = useRef(null);
  const speechCommitTimerRef = useRef(null);
  const cancelDelayTimerRef = useRef(null);
  const interChunkTimerRef = useRef(null);
  const ttsStartWatchdogRef = useRef(null);
  const ttsEndWatchdogRef = useRef(null);
  const lastPromptRef = useRef({ text: '', lang: activeLanguage });

  activeLanguageRef.current = normalizeLanguageCode(activeLanguage);

  useEffect(() => {
    const normalized = normalizeLanguageCode(activeLanguage);
    activeLanguageRef.current = normalized;
    sttLocaleOverrideRef.current = null;
  }, [activeLanguage]);

  useEffect(() => {
    activeSchemeRef.current = activeScheme;
  }, [activeScheme]);

  useEffect(() => {
    currentStepRef.current = currentStep;
  }, [currentStep]);

  useEffect(() => {
    formDataRef.current = formData;
  }, [formData]);

  useEffect(() => {
    speechRateRef.current = speechRate;
  }, [speechRate]);

  useEffect(() => {
    onTranscriptFinalRef.current = onTranscriptFinal;
  }, [onTranscriptFinal]);

  const resolveIdleWaiters = useCallback(() => {
    if (idleWaitersRef.current.length === 0) return;
    const waiters = [...idleWaitersRef.current];
    idleWaitersRef.current = [];
    waiters.forEach((fn) => fn());
  }, []);

  const setPhase = useCallback((nextPhase) => {
    phaseRef.current = nextPhase;
    if (
      nextPhase === 'idle' ||
      ((isMutedRef.current || micBlockedRef.current) && nextPhase === 'listening')
    ) {
      setVoiceState('paused');
    } else {
      setVoiceState(nextPhase);
    }
  }, []);

  const clearTimers = useCallback(() => {
    if (restartTimerRef.current) {
      clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    if (speechCommitTimerRef.current) {
      clearTimeout(speechCommitTimerRef.current);
      speechCommitTimerRef.current = null;
    }
    if (cancelDelayTimerRef.current) {
      clearTimeout(cancelDelayTimerRef.current);
      cancelDelayTimerRef.current = null;
    }
    if (interChunkTimerRef.current) {
      clearTimeout(interChunkTimerRef.current);
      interChunkTimerRef.current = null;
    }
    if (ttsStartWatchdogRef.current) {
      clearTimeout(ttsStartWatchdogRef.current);
      ttsStartWatchdogRef.current = null;
    }
    if (ttsEndWatchdogRef.current) {
      clearTimeout(ttsEndWatchdogRef.current);
      ttsEndWatchdogRef.current = null;
    }
  }, []);

  const stopRecognitionNow = useCallback(() => {
    if (restartTimerRef.current) {
      clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
    ignoreResultsRef.current = true;
    const rec = recognitionRef.current;
    if (rec) {
      try {
        rec.onresult = null;
        rec.onerror = null;
        rec.onend = null;
        rec.abort();
      } catch {
        // Ignore abort errors on already-stopped recognition
      }
      recognitionRef.current = null;
    }
  }, []);

  const startRecognitionRef = useRef(null);

  const flushPendingTranscript = useCallback(
    (explicitText) => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }
      if (speechCommitTimerRef.current) {
        clearTimeout(speechCommitTimerRef.current);
        speechCommitTimerRef.current = null;
      }

      const rawInput = (
        explicitText ??
        `${finalTranscriptBufferRef.current} ${currentInterimRef.current}`
      ).trim();
      pendingTranscriptRef.current = '';
      finalTranscriptBufferRef.current = '';
      currentInterimRef.current = '';
      const raw = normalizeEnglishTranscript(rawInput);

      if (
        !raw ||
        isProcessingRef.current ||
        isMutedRef.current ||
        isSpeakingRef.current ||
        isQueuePlayingRef.current
      ) {
        return;
      }

      // Transition phase BEFORE calling recognition.abort() to discard trailing audio
      isProcessingRef.current = true;
      setPhase('thinking');
      stopRecognitionNow();

      if (inFlightAbortRef.current) {
        try {
          inFlightAbortRef.current.abort('superseded');
        } catch {
          // ignore
        }
      }
      const controller = new AbortController();
      inFlightAbortRef.current = controller;

      Promise.resolve(onTranscriptFinalRef.current?.(raw, { signal: controller.signal }))
        .catch((err) => {
          console.error('[Gov Assistant Voice] Transcript handler error:', err);
        })
        .finally(() => {
          isProcessingRef.current = false;
          if (inFlightAbortRef.current === controller) {
            inFlightAbortRef.current = null;
          }
          if (
            !controller.signal.aborted &&
            phaseRef.current === 'thinking' &&
            !isMutedRef.current &&
            !micBlockedRef.current &&
            !needsWakeRef.current
          ) {
            setPhase('listening');
            restartTimerRef.current = setTimeout(() => {
              startRecognitionRef.current?.();
            }, 250);
          } else if (phaseRef.current === 'thinking') {
            setPhase('idle');
          }
        });
    },
    [setPhase, stopRecognitionNow]
  );

  const startRecognition = useCallback(() => {
    if (
      isMutedRef.current ||
      micBlockedRef.current ||
      needsWakeRef.current ||
      isProcessingRef.current ||
      isSpeakingRef.current ||
      isQueuePlayingRef.current ||
      phaseRef.current === 'speaking' ||
      phaseRef.current === 'thinking'
    ) {
      return false;
    }

    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      setSpeechSupported(false);
      setPhase('idle');
      return false;
    }

    stopRecognitionNow();
    ignoreResultsRef.current = false;
    setPhase('listening');

    const rec = new SpeechRec();
    rec.lang =
      sttLocaleOverrideRef.current ||
      toSpeechRecognitionLocale(activeLanguageRef.current || 'en-IN');
    rec.continuous = true;
    rec.interimResults = true;
    rec.maxAlternatives = 1;

    rec.onstart = () => {
      if (
        !isMutedRef.current &&
        !isProcessingRef.current &&
        !isSpeakingRef.current &&
        !isQueuePlayingRef.current &&
        phaseRef.current !== 'speaking'
      ) {
        setPhase('listening');
      }
    };

    rec.onresult = (event) => {
      // Strictly ignore stale speech events whenever speaking or not actively listening
      if (isSpeakingRef.current || phaseRef.current !== 'listening') {
        return;
      }
      if (ignoreResultsRef.current || isProcessingRef.current || isMutedRef.current) {
        return;
      }

      let interim = '';
      let finalChunk = '';
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const res = event.results[i];
        const part = res[0]?.transcript || '';
        if (res.isFinal) {
          finalChunk += part + ' ';
        } else {
          interim += part;
        }
      }

      const cleanFinal = finalChunk.trim();
      if (cleanFinal) {
        finalTranscriptBufferRef.current = `${finalTranscriptBufferRef.current} ${cleanFinal}`.trim();
      }
      currentInterimRef.current = interim.trim();

      const combinedDisplay = `${finalTranscriptBufferRef.current} ${currentInterimRef.current}`.trim();
      if (combinedDisplay) {
        setUserCaption(combinedDisplay);
      }

      if (cleanFinal || currentInterimRef.current) {
        if (speechCommitTimerRef.current) {
          clearTimeout(speechCommitTimerRef.current);
        }
        // Wait 1500ms of silence after last spoken word so mid-sentence pauses aren't cut off
        speechCommitTimerRef.current = setTimeout(() => {
          speechCommitTimerRef.current = null;
          const fullUtterance = `${finalTranscriptBufferRef.current} ${currentInterimRef.current}`.trim();
          finalTranscriptBufferRef.current = '';
          currentInterimRef.current = '';
          if (fullUtterance) {
            flushPendingTranscript(fullUtterance);
          }
        }, 1500);
      }
    };

    rec.onerror = (event) => {
      const err = event?.error;
      if (err === 'no-speech' || err === 'aborted') {
        return;
      }
      if (
        err === 'language-not-supported' &&
        toSpeechRecognitionLocale(activeLanguageRef.current) === 'mr-IN' &&
        sttLocaleOverrideRef.current !== 'hi-IN'
      ) {
        // Internal-only STT fallback: capture audio via hi-IN while keeping active language locked on mr-IN
        sttLocaleOverrideRef.current = 'hi-IN';
        stopRecognitionNow();
        restartTimerRef.current = setTimeout(() => {
          startRecognitionRef.current?.();
        }, 150);
        return;
      }
      if (err === 'not-allowed' || err === 'service-not-allowed') {
        micBlockedRef.current = true;
        isMutedRef.current = true;
        setPhase('idle');
        setAssistantCaption(
          'Microphone permission is blocked. Allow mic access in browser settings, or use Demo Mode.'
        );
        if (!navigator.userActivation?.hasBeenActive) {
          needsWakeRef.current = true;
          setNeedsWakeOverlay(true);
        }
      } else {
        console.warn('[Gov Assistant SpeechRecognition]', err);
      }
    };

    rec.onend = () => {
      recognitionRef.current = null;
      if (
        phaseRef.current === 'listening' &&
        !isSpeakingRef.current &&
        !isMutedRef.current &&
        !micBlockedRef.current &&
        !isProcessingRef.current &&
        !isQueuePlayingRef.current &&
        !debounceTimerRef.current &&
        !needsWakeRef.current
      ) {
        restartTimerRef.current = setTimeout(() => {
          try {
            startRecognition();
          } catch (err) {
            if (err?.name !== 'InvalidStateError') {
              console.warn('[Gov Assistant Mic Restart]', err);
            }
          }
        }, 250);
      }
    };

    recognitionRef.current = rec;
    try {
      rec.start();
      return true;
    } catch (err) {
      recognitionRef.current = null;
      if (err?.name === 'InvalidStateError') {
        if (
          phaseRef.current === 'listening' &&
          !isSpeakingRef.current &&
          !isMutedRef.current &&
          !micBlockedRef.current &&
          !isProcessingRef.current &&
          !isQueuePlayingRef.current
        ) {
          restartTimerRef.current = setTimeout(() => {
            startRecognitionRef.current?.();
          }, 300);
        }
      } else {
        console.warn('[Gov Assistant Mic Start]', err);
      }
      return false;
    }
  }, [flushPendingTranscript, setPhase, stopRecognitionNow]);

  startRecognitionRef.current = startRecognition;

  const getCachedVoiceForLocale = useCallback((langCode) => {
    if (cachedVoicesRef.current[langCode]) {
      return cachedVoicesRef.current[langCode];
    }
    const voices =
      voicesRef.current.length > 0
        ? voicesRef.current
        : window.speechSynthesis?.getVoices?.() || [];
    const picked = pickBestVoice(langCode, voices);
    if (picked) {
      cachedVoicesRef.current[langCode] = picked;
    }
    return picked;
  }, []);

  const playNextChunkRef = useRef(null);

  const finishEntireQueue = useCallback(
    (wasBlockedByPolicy = false) => {
      isQueuePlayingRef.current = false;
      isSpeakingRef.current = false;
      utteranceRef.current = null;
      speechQueueRef.current = [];
      clearTimers();

      if (wasBlockedByPolicy) {
        try {
          window.speechSynthesis?.cancel();
        } catch {
          // ignore
        }
        isMutedRef.current = true;
        needsWakeRef.current = true;
        setNeedsWakeOverlay(true);
        setPhase('idle');
        resolveIdleWaiters();
        return;
      }

      // Wait 400ms post-speech cooldown BEFORE transitioning to 'listening' & restarting mic
      if (!isMutedRef.current && !micBlockedRef.current && !isProcessingRef.current && !needsWakeRef.current) {
        restartTimerRef.current = setTimeout(() => {
          if (
            !isQueuePlayingRef.current &&
            !isSpeakingRef.current &&
            !isMutedRef.current &&
            !micBlockedRef.current &&
            !isProcessingRef.current &&
            !needsWakeRef.current
          ) {
            setPhase('listening');
            startRecognitionRef.current?.();
          }
          resolveIdleWaiters();
        }, 400);
      } else {
        setPhase('idle');
        resolveIdleWaiters();
      }
    },
    [clearTimers, resolveIdleWaiters, setPhase]
  );

  const playNextChunk = useCallback(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      finishEntireQueue(false);
      return;
    }

    if (speechQueueRef.current.length === 0) {
      finishEntireQueue(false);
      return;
    }

    const item = speechQueueRef.current.shift();
    isQueuePlayingRef.current = true;
    isSpeakingRef.current = true;
    setPhase('speaking');
    stopRecognitionNow();

    const hasDevanagari = /[\u0900-\u097F]/.test(item.text);
    const currentActiveLang = normalizeLanguageCode(activeLanguageRef.current);
    let effectiveLang = normalizeLanguageCode(item.lang);
    if (hasDevanagari) {
      if (currentActiveLang === 'mr-IN' || effectiveLang === 'mr-IN') {
        effectiveLang = 'mr-IN';
      } else if (currentActiveLang === 'bh' || effectiveLang === 'bh') {
        effectiveLang = 'bh';
      } else {
        effectiveLang = 'hi-IN';
      }
    }
    const effectiveRate = Number(
      (item.rate && item.rate !== 1.0 ? item.rate : 0.95).toFixed(2)
    );

    const liveVoices =
      typeof window !== 'undefined' && 'speechSynthesis' in window
        ? window.speechSynthesis.getVoices?.() || voicesRef.current
        : voicesRef.current;
    if (liveVoices && liveVoices.length > 0) {
      voicesRef.current = liveVoices;
    }

    const speechText = formatTextForSpeech(item.text, effectiveLang);
    const ttsLocale = effectiveLang === 'bh' ? 'hi-IN' : effectiveLang;
    let selectedVoice = getCachedVoiceForLocale(ttsLocale);
    if (!selectedVoice && liveVoices && liveVoices.length > 0) {
      selectedVoice = pickBestVoice(ttsLocale, liveVoices);
      if (selectedVoice) {
        cachedVoicesRef.current[ttsLocale] = selectedVoice;
      }
    }

    if (!speechText) {
      if (speechQueueRef.current.length > 0 && !isMutedRef.current && !needsWakeRef.current) {
        interChunkTimerRef.current = setTimeout(() => {
          interChunkTimerRef.current = null;
          playNextChunkRef.current?.();
        }, 80);
      } else {
        finishEntireQueue(false);
      }
      return;
    }

    const utterance = new SpeechSynthesisUtterance(speechText);
    utterance.lang = selectedVoice?.lang || ttsLocale;
    utterance.rate = effectiveRate;
    utterance.pitch = effectiveLang === 'en-IN' ? 1.02 : 1.0;
    utterance.volume = 1.0;

    if (selectedVoice) {
      utterance.voice = selectedVoice;
    }

    utteranceRef.current = utterance;
    let handled = false;
    let started = false;

    const clearChunkWatchdogs = () => {
      if (ttsStartWatchdogRef.current) {
        clearTimeout(ttsStartWatchdogRef.current);
        ttsStartWatchdogRef.current = null;
      }
      if (ttsEndWatchdogRef.current) {
        clearTimeout(ttsEndWatchdogRef.current);
        ttsEndWatchdogRef.current = null;
      }
    };

    const completeChunk = (
      wasBlockedByPolicy = false,
      cancelStuckTts = false,
      skipRemainingQueue = false
    ) => {
      if (handled || utteranceRef.current !== utterance) return;
      handled = true;
      clearChunkWatchdogs();
      utteranceRef.current = null;

      if (cancelStuckTts) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // ignore
        }
      }

      if (wasBlockedByPolicy) {
        finishEntireQueue(true);
        return;
      }

      if (
        !skipRemainingQueue &&
        speechQueueRef.current.length > 0 &&
        !isMutedRef.current &&
        !needsWakeRef.current
      ) {
        // Advance immediately (0ms) so multi-sentence responses flow naturally with zero pause
        playNextChunkRef.current?.();
      } else {
        finishEntireQueue(false);
      }
    };

    utterance.onstart = () => {
      if (handled || utteranceRef.current !== utterance) return;
      started = true;
      if (ttsStartWatchdogRef.current) {
        clearTimeout(ttsStartWatchdogRef.current);
        ttsStartWatchdogRef.current = null;
      }
      // Start per-chunk completion watchdog ONLY after utterance.onstart fires
      const chunkWatchdogMs = Math.max(9000, Math.round((item.text.length * 240) / effectiveRate));
      ttsEndWatchdogRef.current = setTimeout(() => {
        if (!handled) {
          console.warn('[Gov Assistant TTS Watchdog] Chunk timed out — advancing queue.');
          completeChunk(false, true);
        }
      }, chunkWatchdogMs);
    };

    utterance.onend = () => {
      completeChunk(false, false);
    };

    utterance.onerror = (ev) => {
      const errCode = ev?.error || '';
      if (errCode === 'not-allowed' && item.probeAutoplay) {
        completeChunk(true, true);
        return;
      }
      completeChunk(false, false);
    };

    // Separate start-timeout if utterance.onstart never fires at all
    const startTimeoutMs = item.probeAutoplay ? 900 : 2000;
    ttsStartWatchdogRef.current = setTimeout(() => {
      if (!started && !handled) {
        if (item.probeAutoplay) {
          completeChunk(true, true, true);
        } else {
          console.warn('[Gov Assistant TTS Start Timeout] onstart did not fire within 2000ms.');
          completeChunk(false, true, true);
        }
      }
    }, startTimeoutMs);

    try {
      window.speechSynthesis.speak(utterance);
    } catch {
      completeChunk(Boolean(item.probeAutoplay), true);
    }
  }, [finishEntireQueue, getCachedVoiceForLocale, setPhase, stopRecognitionNow]);

  playNextChunkRef.current = playNextChunk;

  const speak = useCallback(
    (text, langOrOptions, rateOverride, extraOptions = {}) => {
      let langOverride;
      let options = {};
      if (langOrOptions && typeof langOrOptions === 'object') {
        options = langOrOptions;
        langOverride = options.lang;
      } else {
        langOverride = langOrOptions;
        options = extraOptions || {};
      }

      const cleanText = (text || '').trim();
      const targetLang = langOverride || activeLanguageRef.current || 'en-IN';
      const targetRate = options.rate ?? rateOverride ?? speechRateRef.current ?? 1.0;
      const interrupt = Boolean(options.interrupt);

      if (!cleanText) {
        if (!isQueuePlayingRef.current && !isMutedRef.current && !micBlockedRef.current && !needsWakeRef.current) {
          setPhase('listening');
          restartTimerRef.current = setTimeout(() => {
            startRecognitionRef.current?.();
          }, 250);
        } else if (!isQueuePlayingRef.current) {
          setPhase('idle');
        }
        return;
      }

      // Deduplicate identical consecutive utterances within 1.5s unless explicitly interrupting
      const now = Date.now();
      if (
        !interrupt &&
        lastQueuedSpeechRef.current.text === cleanText &&
        now - lastQueuedSpeechRef.current.time < 1500
      ) {
        return;
      }
      lastQueuedSpeechRef.current = { text: cleanText, time: now };

      if (options.rememberPrompt !== false) {
        lastPromptRef.current = { text: cleanText, lang: targetLang };
      }

      // Strict anti-echo: mark speaking, set phase & abort recognition BEFORE speaking
      isProcessingRef.current = false;
      pendingTranscriptRef.current = '';
      finalTranscriptBufferRef.current = '';
      currentInterimRef.current = '';
      if (speechCommitTimerRef.current) {
        clearTimeout(speechCommitTimerRef.current);
        speechCommitTimerRef.current = null;
      }
      isSpeakingRef.current = true;
      setPhase('speaking');
      stopRecognitionNow();
      setAssistantCaption(cleanText);

      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        finishEntireQueue(false);
        return;
      }

      const chunks = splitIntoSpeechChunks(cleanText, 320, 260);
      const queueItems = chunks.map((chunkText, idx) => ({
        text: chunkText,
        lang: targetLang,
        rate: targetRate,
        probeAutoplay: Boolean(options.probeAutoplay) && idx === 0,
      }));

      if (interrupt) {
        // Clear existing queue, cancel TTS, and wait 80ms before speaking to avoid Chrome word clipping
        clearTimers();
        speechQueueRef.current = queueItems;
        utteranceRef.current = null;
        isQueuePlayingRef.current = true;

        try {
          window.speechSynthesis.cancel();
        } catch {
          // ignore
        }

        cancelDelayTimerRef.current = setTimeout(() => {
          cancelDelayTimerRef.current = null;
          playNextChunkRef.current?.();
        }, 80);
        return;
      }

      // Append to existing queue if AI is already speaking
      if (isQueuePlayingRef.current) {
        speechQueueRef.current.push(...queueItems);
        return;
      }

      if (restartTimerRef.current) {
        clearTimeout(restartTimerRef.current);
        restartTimerRef.current = null;
      }
      speechQueueRef.current = queueItems;
      isQueuePlayingRef.current = true;

      const synthBusy =
        Boolean(window.speechSynthesis.speaking) || Boolean(window.speechSynthesis.pending);

      if (synthBusy) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // ignore
        }
        cancelDelayTimerRef.current = setTimeout(() => {
          cancelDelayTimerRef.current = null;
          playNextChunkRef.current?.();
        }, 80);
      } else {
        playNextChunk();
      }
    },
    [clearTimers, finishEntireQueue, playNextChunk, setPhase, stopRecognitionNow]
  );

  // Load & cache voices and attempt automatic start on mount
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    const loadVoices = () => {
      if ('speechSynthesis' in window) {
        const list = window.speechSynthesis.getVoices() || [];
        voicesRef.current = list;
        cachedVoicesRef.current = buildVoiceCache(list);
      }
    };
    loadVoices();
    if ('speechSynthesis' in window) {
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }

    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      setSpeechSupported(false);
    }

    const normalizedInitialLang = normalizeLanguageCode(activeLanguageRef.current);
    const initialCopy =
      SUPPORTED_LANGUAGES[normalizedInitialLang] || SUPPORTED_LANGUAGES['en-IN'];
    const initialGreeting =
      CONTINUOUS_GREETINGS_BY_LANG[normalizedInitialLang] || initialCopy.greeting;
    setAssistantCaption(initialGreeting);
    lastPromptRef.current = {
      text: initialGreeting,
      lang: activeLanguageRef.current,
    };

    let cancelled = false;

    const triggerWakeOverlay = () => {
      if (cancelled) return;
      isMutedRef.current = true;
      needsWakeRef.current = true;
      setNeedsWakeOverlay(true);
      setPhase('idle');
    };

    const tryAutoStart = async () => {
      try {
        if (navigator.mediaDevices?.getUserMedia) {
          const streamPromise = navigator.mediaDevices
            .getUserMedia({ audio: true })
            .then((stream) => {
              stream?.getTracks?.().forEach((t) => t.stop());
              return true;
            });
          const timeoutPromise = new Promise((_, reject) =>
            setTimeout(() => reject(new Error('mic_prompt_timeout')), 1200)
          );
          await Promise.race([streamPromise, timeoutPromise]);
        } else if (navigator.permissions?.query) {
          const perm = await navigator.permissions.query({ name: 'microphone' });
          if (perm.state !== 'granted') {
            triggerWakeOverlay();
            return;
          }
        }

        if (cancelled) return;
        isMutedRef.current = false;
        needsWakeRef.current = false;
        speak(initialGreeting, activeLanguageRef.current, 1.0, {
          probeAutoplay: true,
        });
      } catch {
        triggerWakeOverlay();
      }
    };

    tryAutoStart();

    return () => {
      cancelled = true;
      clearTimers();
      stopRecognitionNow();
      speechQueueRef.current = [];
      isQueuePlayingRef.current = false;
      utteranceRef.current = null;
      resolveIdleWaiters();
      if (inFlightAbortRef.current) {
        try {
          inFlightAbortRef.current.abort('unmount');
        } catch {
          // ignore
        }
      }
      try {
        window.speechSynthesis?.cancel();
      } catch {
        // ignore
      }
    };
  }, [clearTimers, resolveIdleWaiters, setPhase, speak, stopRecognitionNow]);

  const wakeUp = useCallback(() => {
    needsWakeRef.current = false;
    micBlockedRef.current = false;
    isMutedRef.current = false;
    setNeedsWakeOverlay(false);

    const lang = activeLanguageRef.current || 'en-IN';
    const copy = SUPPORTED_LANGUAGES[lang] || SUPPORTED_LANGUAGES['en-IN'];
    const greeting = lastPromptRef.current?.text || copy.greeting;

    speak(greeting, lang, speechRateRef.current);
  }, [speak]);

  useEffect(() => {
    if (!needsWakeOverlay) return undefined;
    const onKeyDown = (e) => {
      if (e.code === 'Space' || e.key === ' ') {
        e.preventDefault();
        wakeUp();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [needsWakeOverlay, wakeUp]);

  // Manual recovery escape hatch: clickable at ALL times to interrupt TTS/fetch & reset to listening
  const recoverToListening = useCallback(() => {
    if (needsWakeRef.current) {
      wakeUp();
      return;
    }

    if (inFlightAbortRef.current) {
      try {
        inFlightAbortRef.current.abort('user_interrupt');
      } catch {
        // ignore
      }
      inFlightAbortRef.current = null;
    }

    clearTimers();
    speechQueueRef.current = [];
    isQueuePlayingRef.current = false;
    isSpeakingRef.current = false;
    pendingTranscriptRef.current = '';
    finalTranscriptBufferRef.current = '';
    currentInterimRef.current = '';
    isProcessingRef.current = false;
    micBlockedRef.current = false;
    isMutedRef.current = false;
    utteranceRef.current = null;

    try {
      window.speechSynthesis?.cancel();
    } catch {
      // ignore
    }

    stopRecognitionNow();
    setPhase('listening');
    resolveIdleWaiters();
    startRecognition();
  }, [clearTimers, resolveIdleWaiters, setPhase, startRecognition, stopRecognitionNow, wakeUp]);

  const stopAllVoiceActivity = useCallback(
    ({ pause = false } = {}) => {
      if (inFlightAbortRef.current) {
        try {
          inFlightAbortRef.current.abort('stop_demo');
        } catch {
          // ignore
        }
        inFlightAbortRef.current = null;
      }

      clearTimers();
      speechQueueRef.current = [];
      isQueuePlayingRef.current = false;
      isSpeakingRef.current = false;
      pendingTranscriptRef.current = '';
      finalTranscriptBufferRef.current = '';
      currentInterimRef.current = '';
      isProcessingRef.current = false;
      utteranceRef.current = null;

      try {
        window.speechSynthesis?.cancel();
      } catch {
        // ignore
      }

      stopRecognitionNow();
      resolveIdleWaiters();

      if (pause || isMutedRef.current || micBlockedRef.current) {
        if (pause) isMutedRef.current = true;
        setPhase('idle');
      } else if (!needsWakeRef.current) {
        setPhase('listening');
        restartTimerRef.current = setTimeout(() => {
          startRecognition();
        }, 250);
      } else {
        setPhase('idle');
      }
    },
    [clearTimers, resolveIdleWaiters, setPhase, startRecognition, stopRecognitionNow]
  );

  const togglePause = useCallback(() => {
    if (needsWakeRef.current) {
      wakeUp();
      return;
    }

    if (isMutedRef.current) {
      micBlockedRef.current = false;
      isMutedRef.current = false;
      setPhase('listening');
      startRecognition();
    } else {
      isMutedRef.current = true;
      stopAllVoiceActivity({ pause: true });
    }
  }, [setPhase, startRecognition, stopAllVoiceActivity, wakeUp]);

  const updateSpeechRateAndReplay = useCallback(
    (newRate, noticePrefix = '', langOverride, promptOverride) => {
      speechRateRef.current = newRate;
      setSpeechRate(newRate);
      const last = lastPromptRef.current;
      const lang = langOverride || last?.lang || activeLanguageRef.current || 'en-IN';
      const promptToRepeat =
        promptOverride ||
        last?.text ||
        CONTINUOUS_GREETINGS_BY_LANG[normalizeLanguageCode(lang)] ||
        SUPPORTED_LANGUAGES[lang]?.greeting ||
        '';
      const combined = noticePrefix ? `${noticePrefix} ${promptToRepeat}` : promptToRepeat;
      speak(combined, lang, newRate, { rememberPrompt: false, interrupt: true });
    },
    [speak]
  );

  const repeatLastPrompt = useCallback(
    (langOverride) => {
      const lang = langOverride || lastPromptRef.current?.lang || activeLanguageRef.current || 'en-IN';
      const text =
        lastPromptRef.current?.text ||
        CONTINUOUS_GREETINGS_BY_LANG[normalizeLanguageCode(lang)] ||
        SUPPORTED_LANGUAGES[lang]?.greeting ||
        '';
      speak(text, lang, speechRateRef.current, { rememberPrompt: false, interrupt: true });
    },
    [speak]
  );

  const syncRecognitionLanguage = useCallback(
    (newLang) => {
      const resolvedLang = normalizeLanguageCode(newLang);
      const sttLocale = toSpeechRecognitionLocale(resolvedLang);
      activeLanguageRef.current = resolvedLang;
      sttLocaleOverrideRef.current = null;
      finalTranscriptBufferRef.current = '';
      currentInterimRef.current = '';
      if (speechCommitTimerRef.current) {
        clearTimeout(speechCommitTimerRef.current);
        speechCommitTimerRef.current = null;
      }
      if (recognitionRef.current && recognitionRef.current.lang !== sttLocale) {
        try {
          recognitionRef.current.lang = sttLocale;
        } catch {
          // Ignore if browser disallows mutating lang on an active recognition session
        }
      }
      if (
        phaseRef.current === 'listening' &&
        !isMutedRef.current &&
        !micBlockedRef.current &&
        !isProcessingRef.current &&
        !isQueuePlayingRef.current &&
        !needsWakeRef.current
      ) {
        stopRecognitionNow();
        restartTimerRef.current = setTimeout(() => {
          startRecognition();
        }, 120);
      } else if (recognitionRef.current) {
        stopRecognitionNow();
      }
    },
    [startRecognition, stopRecognitionNow]
  );

  const activateAndSpeakForLanguage = useCallback(
    (newLang, text) => {
      const resolvedLang = normalizeLanguageCode(newLang);
      const sttLocale = toSpeechRecognitionLocale(resolvedLang);
      activeLanguageRef.current = resolvedLang;
      sttLocaleOverrideRef.current = null;
      finalTranscriptBufferRef.current = '';
      currentInterimRef.current = '';
      if (speechCommitTimerRef.current) {
        clearTimeout(speechCommitTimerRef.current);
        speechCommitTimerRef.current = null;
      }
      needsWakeRef.current = false;
      micBlockedRef.current = false;
      isMutedRef.current = false;
      setNeedsWakeOverlay(false);

      if (recognitionRef.current && recognitionRef.current.lang !== sttLocale) {
        try {
          recognitionRef.current.lang = sttLocale;
        } catch {
          // Ignore if browser disallows mutating lang on an active recognition session
        }
      }

      const cleanPrompt = (text || '').trim();
      if (cleanPrompt) {
        speak(cleanPrompt, { lang: resolvedLang, interrupt: true });
      } else {
        stopRecognitionNow();
        setPhase('listening');
        restartTimerRef.current = setTimeout(() => {
          startRecognition();
        }, 120);
      }
    },
    [setPhase, speak, startRecognition, stopRecognitionNow]
  );

  const waitForSpeechIdle = useCallback(() => {
    if (!isQueuePlayingRef.current && !isProcessingRef.current && phaseRef.current !== 'speaking') {
      return Promise.resolve();
    }
    return new Promise((resolve) => {
      idleWaitersRef.current.push(resolve);
    });
  }, []);

  const submitManualTranscript = useCallback(
    (text) => {
      const clean = normalizeEnglishTranscript((text || '').trim());
      if (!clean) return Promise.resolve();
      setUserCaption(clean);
      clearTimers();
      speechQueueRef.current = [];
      isQueuePlayingRef.current = false;
      isSpeakingRef.current = false;
      utteranceRef.current = null;
      try {
        window.speechSynthesis?.cancel();
      } catch {
        // ignore
      }
      pendingTranscriptRef.current = '';
      finalTranscriptBufferRef.current = '';
      currentInterimRef.current = '';
      if (inFlightAbortRef.current) {
        try {
          inFlightAbortRef.current.abort('manual_override');
        } catch {
          // ignore
        }
      }
      isProcessingRef.current = true;
      setPhase('thinking');
      stopRecognitionNow();

      const controller = new AbortController();
      inFlightAbortRef.current = controller;

      return Promise.resolve(onTranscriptFinalRef.current?.(clean, { signal: controller.signal }))
        .catch((err) => {
          console.error('[Gov Assistant Manual Transcript]', err);
        })
        .finally(() => {
          isProcessingRef.current = false;
          if (inFlightAbortRef.current === controller) {
            inFlightAbortRef.current = null;
          }
          if (
            !controller.signal.aborted &&
            phaseRef.current === 'thinking' &&
            !isQueuePlayingRef.current &&
            !isMutedRef.current &&
            !micBlockedRef.current &&
            !needsWakeRef.current
          ) {
            setPhase('listening');
            restartTimerRef.current = setTimeout(() => {
              startRecognition();
            }, 250);
          } else if (phaseRef.current === 'thinking') {
            setPhase('idle');
          }
        });
    },
    [clearTimers, setPhase, startRecognition, stopRecognitionNow]
  );

  return {
    voiceState,
    needsWakeOverlay,
    speechRate,
    userCaption,
    assistantCaption,
    speechSupported,
    lastPromptRef,
    setUserCaption,
    setAssistantCaption,
    wakeUp,
    speak,
    recoverToListening,
    stopAllVoiceActivity,
    togglePause,
    updateSpeechRateAndReplay,
    repeatLastPrompt,
    syncRecognitionLanguage,
    activateAndSpeakForLanguage,
    waitForSpeechIdle,
    submitManualTranscript,
  };
}

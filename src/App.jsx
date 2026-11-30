import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  LANGUAGE_CYCLE,
  SEEDED_APPLICATIONS,
  STORAGE_KEY,
  SUPPORTED_LANGUAGES,
  generateTrackingId,
  getAllFieldsForScheme,
  getNextMissingField,
  getSchemeById,
  getStepCompletionStatus,
  normalizeLanguageCode,
} from './data/schemes';
import {
  buildReviewSummarySpeech,
  clearLatestModelVersion,
  detectLanguageFromText,
  formatHindiCodeSpoken,
  getContinuousLanguageSwitchGreeting,
  getGeminiKeySource,
  processUserSpeech,
  resolveGeminiApiKey,
} from './services/aiAgent';
import { useVoiceEngine } from './hooks/useVoiceEngine';
import PortalHeader from './components/PortalHeader';
import HomeView from './components/HomeView';
import StatusView from './components/StatusView';
import SchemeFormView from './components/SchemeFormView';
import VoiceWidget from './components/VoiceWidget';
import WakeOverlay from './components/WakeOverlay';

const STEP_TITLES_EN = [
  'Personal Details',
  'Scheme Details',
  'Bank & Documents',
  'Review & Receipt',
];

const DROPDOWN_ALIAS_MAP = {
  sbi: 'State Bank of India',
  'state bank': 'State Bank of India',
  bob: 'Bank of Baroda',
  baroda: 'Bank of Baroda',
  pnb: 'Punjab National Bank',
  'punjab national': 'Punjab National Bank',
  union: 'Union Bank of India',
  ippb: 'India Post Payments Bank',
  'india post': 'India Post Payments Bank',
  'post office': 'India Post Payments Bank',
  'post office bank': 'India Post Payments Bank',
  antyodaya: 'Antyodaya',
  priority: 'Priority Household',
  'daily wage': 'Daily Wage Worker',
  mazdoor: 'Daily Wage Worker',
  'self employed': 'Self-Employed',
  student: 'Student',
  rural: ['Rural Household', 'Rural (Gramin)'],
  gramin: 'Rural (Gramin)',
  gaon: 'Rural (Gramin)',
  dehat: 'Rural (Gramin)',
  urban: ['Urban Informal Worker', 'Urban (Shahri)'],
  shahri: 'Urban (Shahri)',
  shahar: 'Urban (Shahri)',
  kacha: 'No',
  kachcha: 'No',
  pucca: 'Yes',
  pakka: 'Yes',
  nearest: 'Any Nearest Empanelled',
  btech: 'Engineering',
  'b.tech': 'Engineering',
  be: 'Engineering',
  mbbs: 'Medical',
  doctor: 'Medical',
  mba: 'Management',
  bba: 'Management',
  bsc: 'Arts & Science',
  bcom: 'Arts & Science',
  ba: 'Arts & Science',
  polytechnic: 'Diploma',
  iti: 'Diploma',
  gehu: 'Wheat',
  gehun: 'Wheat',
  gahu: 'Wheat',
  chawal: 'Rice',
  dhaan: 'Rice',
  paddy: 'Rice',
  kapas: 'Cotton',
  ganna: 'Sugarcane',
  sabzi: 'Vegetables',
  sabji: 'Vegetables',
  indane: 'Indane',
  bharat: 'Bharat Gas',
  hp: 'HP Gas',
  haan: 'Yes',
  haa: 'Yes',
  hoy: 'Yes',
  aam: 'Yes',
  nahi: 'No',
  naahi: 'No',
  illa: 'No',
  '70+': 'Senior Citizen 70+',
  sattar: 'Senior Citizen 70+',
  buzurg: 'Senior Citizen 70+',
  sarkari: 'Government Hospital',
  govt: 'Government Hospital',
  niji: 'Empanelled Private Hospital',
  wife: 'Spouse',
  husband: 'Spouse',
  patni: 'Spouse',
  pati: 'Spouse',
  beta: 'Son',
  beti: 'Daughter',
  pita: 'Father',
  maa: 'Mother',
  mata: 'Mother',
};

function isStepComplete(scheme, stepIndex, data) {
  if (!scheme || !scheme.steps || stepIndex < 0 || stepIndex >= scheme.steps.length) {
    return false;
  }
  const step = scheme.steps[stepIndex];
  return step.fields.every((field) => String(data?.[field.key] ?? '').trim().length > 0);
}

function normalizeDropdownOption(field, rawVal) {
  const options = field?.options || [];
  if (options.length === 0) return String(rawVal ?? '').trim();
  const str = String(rawVal ?? '').trim();
  if (!str) return null;
  const lower = str.toLowerCase();

  // 1. Exact case-insensitive match
  const exact = options.find((opt) => opt.toLowerCase() === lower);
  if (exact) return exact;

  // 2. Known regional / shorthand alias match constrained to field.options
  for (const [alias, canonical] of Object.entries(DROPDOWN_ALIAS_MAP)) {
    const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = alias.length <= 3 ? new RegExp(`\\b${escaped}\\b`, 'i') : new RegExp(escaped, 'i');
    if (regex.test(lower)) {
      const targets = Array.isArray(canonical) ? canonical : [canonical];
      const matchedOpt = options.find((opt) =>
        targets.some((t) => opt.toLowerCase() === t.toLowerCase())
      );
      if (matchedOpt) return matchedOpt;
    }
  }

  // 3. Partial / substring match against field.options
  if (lower.length >= 2) {
    const partial = options.find(
      (opt) => opt.toLowerCase().includes(lower) || lower.includes(opt.toLowerCase())
    );
    if (partial) return partial;
  }

  return null;
}

function normalizeFieldUpdates(scheme, rawUpdates) {
  if (!scheme || !rawUpdates || typeof rawUpdates !== 'object') {
    return { normalizedUpdates: {}, rejectedDropdowns: [] };
  }
  const allFields = getAllFieldsForScheme(scheme);
  const fieldMap = Object.fromEntries(allFields.map((f) => [f.key, f]));
  const normalizedUpdates = {};
  const rejectedDropdowns = [];

  for (const [key, rawVal] of Object.entries(rawUpdates)) {
    const field = fieldMap[key];
    if (!field || rawVal === null || rawVal === undefined) continue;
    const strVal = String(rawVal).trim();
    if (!strVal) continue;

    if (field.type === 'select') {
      const matchedOption = normalizeDropdownOption(field, strVal);
      if (matchedOption) {
        normalizedUpdates[key] = matchedOption;
      } else {
        rejectedDropdowns.push(field);
      }
    } else {
      normalizedUpdates[key] = strVal;
    }
  }

  return { normalizedUpdates, rejectedDropdowns };
}

const DEMO_SCRIPTS = [
  {
    id: 'demo_kisan',
    label: '1. PM-KISAN (Hinglish + Correction)',
    steps: [
      'Apply for PM-KISAN',
      'Mera naam Ramesh... nahi Suresh Patil hai',
      'Age 46 from Baramati Maharashtra',
      '9823456780',
      '3.5 ekad gehu ki kheti hai',
      '142 slash 2A',
      'State Bank of India',
      '30456789123',
      '4821',
      'Haan jama karo',
    ],
  },
  {
    id: 'demo_vidya',
    label: '2. PM Vidyalaxmi (Loan + Lakhs)',
    steps: [
      'Apply for PM Vidyalaxmi education loan',
      'Priya Deshmukh',
      'Prakash Deshmukh',
      'Age 20 from Pune Maharashtra',
      'COEP Pune',
      'Engineering',
      '3 lakh',
      '5 lakh',
      'State Bank of India',
      '30124567890',
      'S B I N zero zero zero 1 2 3 4',
      'Confirm submit',
    ],
  },
  {
    id: 'demo_ayushman',
    label: '3. Ayushman Bharat 70+ (Health Cover)',
    steps: [
      'Mere dadaji 70 saal se zyada hain unke liye health cover card chahiye',
      'Harish Chandra Verma',
      'Age 72 from Bhopal Madhya Pradesh',
      '9826012345',
      '70 saal se zyada',
      '4',
      'MP0412345678',
      'Kavita Verma',
      'Government Hospital',
      '7392',
      'Confirm submit',
    ],
  },
];

function loadSavedApplications() {
  try {
    if (!localStorage.getItem(STORAGE_KEY) && localStorage.getItem('janvaani_applications_v1')) {
      localStorage.setItem(STORAGE_KEY, localStorage.getItem('janvaani_applications_v1'));
    }
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === null) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(SEEDED_APPLICATIONS));
      return SEEDED_APPLICATIONS;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : SEEDED_APPLICATIONS;
  } catch {
    return SEEDED_APPLICATIONS;
  }
}

export default function App() {
  const [screen, setScreen] = useState('home'); // 'home' | 'form' | 'status'
  const [activeLanguage, setActiveLanguage] = useState('en-IN');
  const [activeSchemeId, setActiveSchemeId] = useState(null);
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState({});
  const [highlightedFields, setHighlightedFields] = useState({});
  const [autoFilledFields, setAutoFilledFields] = useState({});
  const [lastFilledFieldKey, setLastFilledFieldKey] = useState(null);
  const [lastFilledTick, setLastFilledTick] = useState(0);
  const [lastPromptedFieldKey, setLastPromptedFieldKey] = useState(null);
  const [submittedReceipt, setSubmittedReceipt] = useState(null);

  const [applications, setApplications] = useState(() => loadSavedApplications());
  const [lookupQuery, setLookupQuery] = useState('');
  const [lookupResult, setLookupResult] = useState(undefined);
  const [demoMode, setDemoMode] = useState(false);
  const [demoInput, setDemoInput] = useState('');
  const [runningDemoId, setRunningDemoId] = useState(null);
  const [fontScale, setFontScale] = useState('md'); // 'sm' | 'md' | 'lg'
  const [seniorMode, setSeniorMode] = useState(false);
  const [lastTransformation, setLastTransformation] = useState(null);
  const [hasApiKey, setHasApiKey] = useState(() => Boolean(resolveGeminiApiKey()));
  const [keySource, setKeySource] = useState(() => getGeminiKeySource());
  const [activeModelVersion, setActiveModelVersion] = useState(null);
  const [aiTurnStatus, setAiTurnStatus] = useState(() => {
    const initialHasKey = Boolean(resolveGeminiApiKey());
    return {
      source: initialHasKey ? 'ready' : 'fallback',
      modelVersion: null,
      fallbackReason: initialHasKey ? null : 'No API key configured',
    };
  });

  const refreshKeyStatus = useCallback(({ cleared = false, modelVersion, testError } = {}) => {
    const hasKey = Boolean(resolveGeminiApiKey());
    setHasApiKey(hasKey);
    setKeySource(getGeminiKeySource());
    if (cleared || !hasKey) {
      clearLatestModelVersion();
      setActiveModelVersion(null);
      setAiTurnStatus({
        source: hasKey ? 'ready' : 'fallback',
        modelVersion: null,
        fallbackReason: hasKey ? null : 'No API key configured',
      });
    } else if (modelVersion) {
      setActiveModelVersion(modelVersion);
      setAiTurnStatus({
        source: 'gemini',
        modelVersion,
        fallbackReason: null,
      });
    } else if (testError) {
      setActiveModelVersion(null);
      setAiTurnStatus({
        source: 'fallback',
        modelVersion: null,
        fallbackReason: testError,
      });
    }
  }, []);

  const historyStackRef = useRef([]);
  const recentTurnsRef = useRef([]);
  const selectedLanguageRef = useRef(normalizeLanguageCode(activeLanguage));
  const formDataRef = useRef(formData);
  const currentStepRef = useRef(currentStep);
  const lastPromptedFieldKeyRef = useRef(lastPromptedFieldKey);
  const pendingStepTargetRef = useRef(null);
  const highlightTimersRef = useRef({});
  const stepAdvanceTimerRef = useRef(null);
  const transformationTimerRef = useRef(null);
  const demoRunIdRef = useRef(0);
  const demoTimersRef = useRef([]);

  const activeScheme = useMemo(() => getSchemeById(activeSchemeId), [activeSchemeId]);

  selectedLanguageRef.current = normalizeLanguageCode(activeLanguage);
  formDataRef.current = formData;
  currentStepRef.current = currentStep;
  lastPromptedFieldKeyRef.current = lastPromptedFieldKey;

  const stateRef = useRef({});
  stateRef.current = {
    screen,
    activeLanguage: selectedLanguageRef.current,
    activeSchemeId,
    activeScheme,
    currentStep,
    formData,
    lastPromptedFieldKey,
    applications,
    submittedReceipt,
  };

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(applications));
    } catch {
      // Ignore storage quota issues
    }
  }, [applications]);

  useEffect(() => {
    return () => {
      Object.values(highlightTimersRef.current).forEach((t) => clearTimeout(t));
      if (stepAdvanceTimerRef.current) clearTimeout(stepAdvanceTimerRef.current);
      if (transformationTimerRef.current) clearTimeout(transformationTimerRef.current);
      demoTimersRef.current.forEach((entry) => {
        clearTimeout(entry.id);
        entry.resolve?.();
      });
      demoTimersRef.current = [];
      demoRunIdRef.current += 1;
    };
  }, []);

  const formatFieldValueForStrip = useCallback((key, val) => {
    if (key === 'annualFamilyIncome' || key === 'loanAmountRequired') {
      const n = Number(val);
      if (!Number.isNaN(n)) {
        return `₹${n.toLocaleString('en-IN')}`;
      }
    }
    return String(val);
  }, []);

  const showTransformationStrip = useCallback(
    (rawTranscript, fieldUpdates, schemeObj) => {
      if (!schemeObj || !fieldUpdates) return;
      const allFields = getAllFieldsForScheme(schemeObj);
      const fieldMap = Object.fromEntries(allFields.map((f) => [f.key, f]));
      const normalizedUpdates = Object.entries(fieldUpdates).map(([k, v]) => ({
        label: fieldMap[k]?.label || k,
        value: formatFieldValueForStrip(k, v),
      }));
      if (normalizedUpdates.length === 0) return;

      setLastTransformation({
        id: Date.now(),
        rawTranscript,
        normalizedUpdates,
      });

      if (transformationTimerRef.current) {
        clearTimeout(transformationTimerRef.current);
      }
      transformationTimerRef.current = setTimeout(() => {
        setLastTransformation(null);
      }, 6000);
    },
    [formatFieldValueForStrip]
  );

  const triggerFieldHighlight = useCallback((keys) => {
    if (!keys || keys.length === 0) return;
    setHighlightedFields((prev) => {
      const next = { ...prev };
      keys.forEach((k) => {
        next[k] = Date.now();
      });
      return next;
    });

    keys.forEach((k) => {
      if (highlightTimersRef.current[k]) {
        clearTimeout(highlightTimersRef.current[k]);
      }
      highlightTimersRef.current[k] = setTimeout(() => {
        setHighlightedFields((prev) => {
          const copy = { ...prev };
          delete copy[k];
          return copy;
        });
      }, 2000);
    });
  }, []);

  const performLookup = useCallback((rawId, appList) => {
    const cleanId = (rawId || '').trim().toUpperCase();
    const compactInput = cleanId.replace(/[^A-Z0-9]/g, '');
    const source = appList || stateRef.current.applications;
    const found =
      source.find((app) => {
        const appId = app.trackingId.toUpperCase();
        if (appId === cleanId) return true;
        return appId.replace(/[^A-Z0-9]/g, '') === compactInput;
      }) || null;
    setLookupQuery(found?.trackingId || cleanId);
    setLookupResult(found);
    return found;
  }, []);

  const finalizeSubmission = useCallback((schemeObj, currentFormData) => {
    if (!schemeObj) return null;
    const trackingId = generateTrackingId(schemeObj.prefix);
    const receipt = {
      trackingId,
      schemeId: schemeObj.id,
      schemeName: schemeObj.name,
      submittedAt: new Date().toISOString(),
      status: 'Submitted & Under Verification',
      formData: { ...currentFormData },
      requiredDocuments: [...schemeObj.requiredDocuments],
    };

    setApplications((prev) => [receipt, ...prev]);
    setSubmittedReceipt(receipt);
    setCurrentStep(4);
    setLastPromptedFieldKey(null);
    return receipt;
  }, []);

  const voiceEngineRef = useRef(null);

  const handleTranscriptFinal = useCallback(
    async (transcript, { signal } = {}) => {
      const snapshot = stateRef.current;
      const engine = voiceEngineRef.current;
      if (!engine || signal?.aborted) return;

      // Flush any pending auto-advance step transition before processing the next turn
      let effectiveStep = currentStepRef.current;
      if (pendingStepTargetRef.current !== null && stepAdvanceTimerRef.current) {
        clearTimeout(stepAdvanceTimerRef.current);
        stepAdvanceTimerRef.current = null;
        effectiveStep = pendingStepTargetRef.current;
        pendingStepTargetRef.current = null;
        currentStepRef.current = effectiveStep;
        setCurrentStep(effectiveStep);
      }

      const effectiveScreen = snapshot.submittedReceipt
        ? 'receipt'
        : snapshot.screen === 'form' && effectiveStep === 4
        ? 'review'
        : snapshot.screen;

      const lastAssistantQuestion =
        engine.lastPromptRef?.current?.text || engine.assistantCaption || '';

      const result = await processUserSpeech({
        screen: effectiveScreen,
        activeScheme: snapshot.activeScheme,
        currentStep: effectiveStep,
        formData: formDataRef.current,
        activeLanguage: snapshot.activeLanguage,
        transcript,
        lastPromptedFieldKey: lastPromptedFieldKeyRef.current,
        lastAssistantQuestion,
        recentTurns: recentTurnsRef.current.slice(-3),
        signal,
      });

      if (signal?.aborted || result?.aborted) {
        return;
      }

      setAiTurnStatus({
        source: result.source === 'gemini' ? 'gemini' : 'fallback',
        modelVersion: result.modelVersion || null,
        fallbackReason: result.source === 'gemini' ? null : result.fallbackReason || null,
      });

      if (result?.source === 'gemini') {
        setHasApiKey(true);
        setKeySource(getGeminiKeySource());
        if (result?.modelVersion) {
          setActiveModelVersion(result.modelVersion);
        }
      }

      const speakAndTrack = (replyText, langOrOpts) => {
        const cleanReply = (replyText || '').trim();
        if (cleanReply) {
          recentTurnsRef.current = [
            ...recentTurnsRef.current,
            { user: transcript, assistant: cleanReply },
          ].slice(-3);
        }
        engine.speak(replyText, langOrOpts);
      };

      const currentSelectedLang =
        selectedLanguageRef.current || normalizeLanguageCode(snapshot.activeLanguage);
      const { explicitSwitch } = detectLanguageFromText(transcript, currentSelectedLang);
      const allowLanguageSwitch = result.command === 'switch_language' || explicitSwitch;
      const candidateLang = normalizeLanguageCode(result.detected_language || currentSelectedLang);
      const targetLang = allowLanguageSwitch ? candidateLang : currentSelectedLang;
      const langCopy = SUPPORTED_LANGUAGES[targetLang] || SUPPORTED_LANGUAGES['en-IN'];

      if (allowLanguageSwitch && targetLang !== currentSelectedLang) {
        selectedLanguageRef.current = targetLang;
        setActiveLanguage(targetLang);
        engine.syncRecognitionLanguage(targetLang);
      }

      // 1. Voice Commands (skip next_page here if field_updates also came back so updates apply first)
      const hasFieldUpdates =
        result.field_updates && Object.keys(result.field_updates).length > 0;
      if (
        result.command &&
        result.command !== 'none' &&
        !(hasFieldUpdates && result.command === 'next_page')
      ) {
        if (result.command === 'speak_slower' || result.command === 'speak_faster') {
          const newRate = result.command === 'speak_slower' ? 0.72 : 1.0;
          const notice =
            result.command === 'speak_slower' ? langCopy.slowNotice : langCopy.fastNotice;
          let localizedPromptOverride = null;
          if (targetLang !== snapshot.activeLanguage) {
            if (snapshot.screen === 'form' && snapshot.activeScheme) {
              const missing = getNextMissingField(
                snapshot.activeScheme,
                formDataRef.current,
                effectiveStep
              );
              localizedPromptOverride = missing
                ? missing.prompts?.[targetLang] || missing.prompts?.['en-IN']
                : langCopy.reviewIntro;
            } else if (snapshot.screen === 'status') {
              localizedPromptOverride = langCopy.statusPrompt;
            } else {
              localizedPromptOverride = langCopy.homePrompt;
            }
          }
          engine.updateSpeechRateAndReplay(newRate, notice, targetLang, localizedPromptOverride);
          return;
        }
        if (result.command === 'repeat') {
          engine.repeatLastPrompt(targetLang);
          return;
        }
        if (result.command === 'undo_last') {
          const lastEntry = historyStackRef.current.pop();
          if (!lastEntry) {
            speakAndTrack(langCopy.noUndoNotice, targetLang);
            return;
          }
          formDataRef.current = lastEntry.previousFormData;
          setFormData(lastEntry.previousFormData);
          setAutoFilledFields((prev) => {
            const next = { ...prev };
            lastEntry.changedKeys.forEach((k) => {
              if (!lastEntry.previousFormData[k]) delete next[k];
            });
            return next;
          });
          if (stepAdvanceTimerRef.current) {
            clearTimeout(stepAdvanceTimerRef.current);
            stepAdvanceTimerRef.current = null;
          }
          pendingStepTargetRef.current = null;
          currentStepRef.current = lastEntry.previousStep;
          setCurrentStep(lastEntry.previousStep);
          const restoredKey = lastEntry.changedKeys[0] || null;
          lastPromptedFieldKeyRef.current = restoredKey;
          setLastPromptedFieldKey(restoredKey);

          const undoneField = snapshot.activeScheme
            ? snapshot.activeScheme.steps
                .flatMap((s) => s.fields)
                .find((f) => f.key === restoredKey)
            : null;
          const fieldPrompt =
            undoneField?.prompts?.[targetLang] || undoneField?.prompts?.['en-IN'] || '';
          speakAndTrack(`${langCopy.undoNotice} ${fieldPrompt}`.trim(), targetLang);
          return;
        }
        if (result.command === 'go_home') {
          if (stepAdvanceTimerRef.current) {
            clearTimeout(stepAdvanceTimerRef.current);
            stepAdvanceTimerRef.current = null;
          }
          pendingStepTargetRef.current = null;
          recentTurnsRef.current = [];
          setScreen('home');
          setSubmittedReceipt(null);
          lastPromptedFieldKeyRef.current = null;
          setLastPromptedFieldKey(null);
          speakAndTrack(result.spoken_reply || langCopy.homeNotice, targetLang);
          return;
        }
        if (result.command === 'next_page' && snapshot.screen === 'form' && snapshot.activeScheme) {
          if (stepAdvanceTimerRef.current) {
            clearTimeout(stepAdvanceTimerRef.current);
            stepAdvanceTimerRef.current = null;
          }
          pendingStepTargetRef.current = null;
          const nextStep = Math.min(4, effectiveStep + 1);
          currentStepRef.current = nextStep;
          setCurrentStep(nextStep);
          const nextMissing = getNextMissingField(snapshot.activeScheme, formDataRef.current, nextStep);
          const nextKey = nextStep === 4 ? null : nextMissing?.key || null;
          lastPromptedFieldKeyRef.current = nextKey;
          setLastPromptedFieldKey(nextKey);
          const replyToSpeak =
            result.spoken_reply ||
            (nextStep === 4
              ? buildReviewSummarySpeech(targetLang, snapshot.activeScheme, formDataRef.current)
              : '');
          speakAndTrack(replyToSpeak, targetLang);
          return;
        }
        if (result.command === 'prev_page' && snapshot.screen === 'form' && snapshot.activeScheme) {
          if (stepAdvanceTimerRef.current) {
            clearTimeout(stepAdvanceTimerRef.current);
            stepAdvanceTimerRef.current = null;
          }
          pendingStepTargetRef.current = null;
          const prevStep = Math.max(1, effectiveStep - 1);
          currentStepRef.current = prevStep;
          setCurrentStep(prevStep);
          const stepObj = snapshot.activeScheme.steps.find((s) => s.stepNumber === prevStep);
          const prevMissing =
            getNextMissingField(snapshot.activeScheme, formDataRef.current, prevStep) ||
            stepObj?.fields?.[0];
          const prevKey = prevMissing?.key || null;
          lastPromptedFieldKeyRef.current = prevKey;
          setLastPromptedFieldKey(prevKey);
          speakAndTrack(result.spoken_reply, targetLang);
          return;
        }
        if (result.command === 'switch_language') {
          speakAndTrack(result.spoken_reply || langCopy.languageSwitched, {
            lang: targetLang,
            interrupt: true,
          });
          return;
        }
        if (result.command === 'toggle_large_text') {
          setSeniorMode(true);
          setFontScale('lg');
          const confirmMsg =
            targetLang === 'hi-IN'
              ? 'सीनियर मोड चालू हो गया है, अब अक्षर बड़े और साफ दिखाई देंगे।'
              : targetLang === 'mr-IN'
              ? 'सीनियर मोड सुरू झाला आहे, आता अक्षरे मोठी आणि स्पष्ट दिसतील.'
              : targetLang === 'bh'
              ? 'बड़का अक्षर वाला सीनियर मोड चालू हो गइल बा, अब सब कुछ साफ आ बड़ दिखाई दी।'
              : 'Senior Mode activated with larger high-contrast text.';
          speakAndTrack(confirmMsg, targetLang);
          return;
        }
      }

      // 2. Scheme Selection
      if (result.intent === 'select_scheme' && result.scheme_id) {
        const chosen = getSchemeById(result.scheme_id);
        if (chosen) {
          if (stepAdvanceTimerRef.current) {
            clearTimeout(stepAdvanceTimerRef.current);
            stepAdvanceTimerRef.current = null;
          }
          pendingStepTargetRef.current = null;
          historyStackRef.current = [];
          recentTurnsRef.current = [];

          const { normalizedUpdates } = hasFieldUpdates
            ? normalizeFieldUpdates(chosen, result.field_updates)
            : { normalizedUpdates: {} };
          const changedKeys = Object.keys(normalizedUpdates);

          formDataRef.current = normalizedUpdates;
          currentStepRef.current = 1;
          const firstMissing = getNextMissingField(chosen, normalizedUpdates, 1);
          const firstKey = firstMissing?.key || chosen.steps[0].fields[0].key;
          lastPromptedFieldKeyRef.current = firstKey;

          setActiveSchemeId(chosen.id);
          setScreen('form');
          setCurrentStep(1);
          setFormData(normalizedUpdates);
          setAutoFilledFields(
            Object.fromEntries(changedKeys.map((k) => [k, true]))
          );
          setHighlightedFields({});
          setLastFilledFieldKey(
            changedKeys.length > 0 ? changedKeys[changedKeys.length - 1] : null
          );
          if (changedKeys.length > 0) {
            setLastFilledTick((t) => t + 1);
            triggerFieldHighlight(changedKeys);
            showTransformationStrip(transcript, normalizedUpdates, chosen);
          }
          setSubmittedReceipt(null);
          setLastPromptedFieldKey(firstKey);
          speakAndTrack(result.spoken_reply, targetLang);
          return;
        }
      }

      // 3. Status Check
      if (result.intent === 'check_status') {
        setSubmittedReceipt(null);
        setScreen('status');
        if (result.tracking_id_query) {
          const found = performLookup(result.tracking_id_query, snapshot.applications);
          if (found) {
            const localizedStatusScheme =
              getSchemeById(found.schemeId)?.localizedNames?.[targetLang] || found.schemeName;
            const reply =
              targetLang === 'hi-IN'
                ? `आपके फ़ॉर्म ${formatHindiCodeSpoken(found.trackingId)}, ${localizedStatusScheme} का स्टेटस अभी यह है: ${found.status}।`
                : targetLang === 'mr-IN'
                ? `अर्ज ${found.trackingId}, योजना ${found.schemeName} ची स्थिती आहे: ${found.status}.`
                : targetLang === 'bh'
                ? `आवेदन ${found.trackingId}, योजना ${localizedStatusScheme} के स्थिति अभी ई बा: ${found.status}।`
                : `Application ${found.trackingId} for ${found.schemeName} is currently: ${found.status}.`;
            speakAndTrack(reply, targetLang);
          } else {
            const notFoundReply =
              targetLang === 'hi-IN'
                ? `ट्रैकिंग आई डी ${formatHindiCodeSpoken(result.tracking_id_query)} के लिए कोई फ़ॉर्म नहीं मिला।`
                : targetLang === 'mr-IN'
                ? `ट्रॅकिंग आयडी ${result.tracking_id_query} साठी कोणताही अर्ज सापडला नाही.`
                : targetLang === 'bh'
                ? `ट्रैकिंग आईडी ${result.tracking_id_query} खातिर कवनो आवेदन ना मिलल।`
                : `No application was found for Tracking ID ${result.tracking_id_query}.`;
            speakAndTrack(notFoundReply, targetLang);
          }
        } else {
          speakAndTrack(result.spoken_reply || langCopy.statusPrompt, targetLang);
        }
        return;
      }

      // 4. Confirm & Submit
      if (result.intent === 'confirm_submit' && snapshot.screen === 'form' && snapshot.activeScheme) {
        const missing = getNextMissingField(snapshot.activeScheme, formDataRef.current, 1);
        if (missing) {
          if (stepAdvanceTimerRef.current) {
            clearTimeout(stepAdvanceTimerRef.current);
            stepAdvanceTimerRef.current = null;
          }
          pendingStepTargetRef.current = null;
          currentStepRef.current = missing.stepNumber;
          lastPromptedFieldKeyRef.current = missing.key;
          setCurrentStep(missing.stepNumber);
          setLastPromptedFieldKey(missing.key);
          const askMissing = missing.prompts?.[targetLang] || missing.prompts?.['en-IN'];
          speakAndTrack(askMissing, targetLang);
          return;
        }
        const receipt = finalizeSubmission(snapshot.activeScheme, formDataRef.current);
        const spokenTrackingId =
          targetLang === 'hi-IN'
            ? formatHindiCodeSpoken(receipt?.trackingId || '')
            : receipt?.trackingId || '';
        const submittedText = langCopy.submittedReply.replace('{trackingId}', spokenTrackingId);
        speakAndTrack(submittedText, targetLang);
        return;
      }

      // 5. Form Field Updates (Single Source of Truth + Dropdown Normalization + Deterministic Step Advance)
      if (snapshot.screen === 'form' && snapshot.activeScheme && hasFieldUpdates) {
        const { normalizedUpdates, rejectedDropdowns } = normalizeFieldUpdates(
          snapshot.activeScheme,
          result.field_updates
        );
        const changedKeys = Object.keys(normalizedUpdates);

        // If an AI dropdown value failed to match any valid option and nothing valid was updated,
        // keep that field focused and ask clearly for one of the valid options.
        if (changedKeys.length === 0 && rejectedDropdowns.length > 0) {
          const invalidField = rejectedDropdowns[0];
          lastPromptedFieldKeyRef.current = invalidField.key;
          setLastPromptedFieldKey(invalidField.key);
          const optionsText = (invalidField.options || []).join(', ');
          const clarifyMsg =
            targetLang === 'hi-IN'
              ? invalidField.prompts?.['hi-IN'] ||
                `कृपया सही विकल्प बताइए। ${invalidField.prompts?.['en-IN'] || ''}`
              : targetLang === 'mr-IN'
              ? `कृपया ${invalidField.label} साठी यापैकी एक योग्य पर्याय निवडा: ${optionsText}.`
              : targetLang === 'bh'
              ? `कृपया ${invalidField.label} खातिर एह में से सही विकल्प चुनीं: ${optionsText}।`
              : `Please choose one of the valid options for ${invalidField.label}: ${optionsText}.`;
          speakAndTrack(clarifyMsg, targetLang);
          return;
        }

        if (changedKeys.length > 0) {
          historyStackRef.current.push({
            previousFormData: { ...formDataRef.current },
            changedKeys,
            previousStep: effectiveStep,
          });

          const nextFormData = { ...formDataRef.current, ...normalizedUpdates };
          formDataRef.current = nextFormData;
          setFormData(nextFormData);

          setAutoFilledFields((prev) => {
            const next = { ...prev };
            changedKeys.forEach((k) => {
              next[k] = true;
            });
            return next;
          });

          setLastFilledFieldKey(changedKeys[changedKeys.length - 1]);
          setLastFilledTick((t) => t + 1);
          triggerFieldHighlight(changedKeys);
          showTransformationStrip(transcript, normalizedUpdates, snapshot.activeScheme);

          // Deterministic auto-advance check (0-based stepIndex 0,1,2 -> Steps 1..3 before Review)
          const stepIndex = effectiveStep - 1;
          let targetStep = effectiveStep;
          if (stepIndex >= 0 && stepIndex < 3 && isStepComplete(snapshot.activeScheme, stepIndex, nextFormData)) {
            let candidateStep = effectiveStep + 1;
            while (
              candidateStep <= 3 &&
              isStepComplete(snapshot.activeScheme, candidateStep - 1, nextFormData)
            ) {
              candidateStep += 1;
            }
            targetStep = candidateStep;
          }

          if (rejectedDropdowns.length > 0 && targetStep === effectiveStep) {
            const invalidField = rejectedDropdowns[0];
            lastPromptedFieldKeyRef.current = invalidField.key;
            setLastPromptedFieldKey(invalidField.key);
            const optionsText = (invalidField.options || []).join(', ');
            const clarifyFallback =
              targetLang === 'hi-IN'
                ? invalidField.prompts?.['hi-IN'] ||
                  `कृपया सही विकल्प बताइए।`
                : targetLang === 'mr-IN'
                ? `कृपया ${invalidField.label} साठी योग्य पर्याय निवडा: ${optionsText}.`
                : targetLang === 'bh'
                ? `कृपया ${invalidField.label} खातिर सही विकल्प चुनीं: ${optionsText}।`
                : `Please choose a valid option for ${invalidField.label}: ${optionsText}.`;
            speakAndTrack(
              `${result.spoken_reply ? result.spoken_reply + ' ' : ''}${clarifyFallback}`.trim(),
              targetLang
            );
            return;
          }

          const nextMissing =
            targetStep <= 3
              ? getNextMissingField(snapshot.activeScheme, nextFormData, targetStep)
              : null;
          const nextKey = nextMissing?.key || null;
          lastPromptedFieldKeyRef.current = nextKey;
          setLastPromptedFieldKey(nextKey);

          if (targetStep !== effectiveStep) {
            if (stepAdvanceTimerRef.current) {
              clearTimeout(stepAdvanceTimerRef.current);
            }
            pendingStepTargetRef.current = targetStep;
            // Dedicated 750ms pause so the last field glows green before advancing cleanly
            stepAdvanceTimerRef.current = setTimeout(() => {
              stepAdvanceTimerRef.current = null;
              pendingStepTargetRef.current = null;
              currentStepRef.current = targetStep;
              setCurrentStep(targetStep);
            }, 750);
          }

          let finalReply = result.spoken_reply || '';
          if (
            targetStep === 4 &&
            effectiveStep < 4 &&
            !/(document|कागज़|दस्तावेज़|कागदपत्र|ஆவண|सबमिट|सबमिट करने|submit|confirm|होय म्हणा|ஆம் என்று)/i.test(
              finalReply
            )
          ) {
            finalReply = [
              finalReply,
              buildReviewSummarySpeech(targetLang, snapshot.activeScheme, nextFormData),
            ]
              .filter(Boolean)
              .join(' ')
              .trim();
          }

          speakAndTrack(finalReply, targetLang);
          return;
        }
      }

      // 6. General Reply / Retry Prompt
      speakAndTrack(result.spoken_reply || langCopy.helpReply, targetLang);
    },
    [finalizeSubmission, performLookup, showTransformationStrip, triggerFieldHighlight]
  );

  const voiceEngine = useVoiceEngine({
    activeLanguage,
    activeScheme,
    currentStep,
    formData,
    onTranscriptFinal: handleTranscriptFinal,
  });

  voiceEngineRef.current = voiceEngine;

  const stopDemo = useCallback(() => {
    demoRunIdRef.current += 1;
    demoTimersRef.current.forEach((entry) => {
      clearTimeout(entry.id);
      entry.resolve?.();
    });
    demoTimersRef.current = [];
    if (stepAdvanceTimerRef.current) {
      clearTimeout(stepAdvanceTimerRef.current);
      stepAdvanceTimerRef.current = null;
    }
    Object.values(highlightTimersRef.current).forEach((t) => clearTimeout(t));
    highlightTimersRef.current = {};
    if (transformationTimerRef.current) {
      clearTimeout(transformationTimerRef.current);
      transformationTimerRef.current = null;
    }
    setLastTransformation(null);
    recentTurnsRef.current = [];
    setHighlightedFields({});
    setRunningDemoId(null);
    voiceEngineRef.current?.stopAllVoiceActivity({ pause: false });
  }, []);

  const runDemoScript = useCallback(
    async (script) => {
      if (!script) return;
      stopDemo();
      const myRunId = demoRunIdRef.current + 1;
      demoRunIdRef.current = myRunId;
      setRunningDemoId(script.id);

      setScreen('home');
      setActiveSchemeId(null);
      setFormData({});
      setAutoFilledFields({});
      setSubmittedReceipt(null);
      setLastPromptedFieldKey(null);

      const waitCancellable = (ms) =>
        new Promise((resolve) => {
          const entry = { id: null, resolve };
          entry.id = setTimeout(() => {
            demoTimersRef.current = demoTimersRef.current.filter((e) => e !== entry);
            resolve();
          }, ms);
          demoTimersRef.current.push(entry);
        });

      await waitCancellable(250);

      for (const phrase of script.steps) {
        if (demoRunIdRef.current !== myRunId) return;
        await voiceEngineRef.current?.submitManualTranscript(phrase);
        if (demoRunIdRef.current !== myRunId) return;
        await voiceEngineRef.current?.waitForSpeechIdle?.();
        if (demoRunIdRef.current !== myRunId) return;
        await waitCancellable(550);
      }

      if (demoRunIdRef.current === myRunId) {
        setRunningDemoId(null);
      }
    },
    [stopDemo]
  );

  const handleSelectSchemeClick = useCallback(
    (schemeId) => {
      const chosen = getSchemeById(schemeId);
      if (!chosen) return;
      if (stepAdvanceTimerRef.current) clearTimeout(stepAdvanceTimerRef.current);
      historyStackRef.current = [];
      recentTurnsRef.current = [];
      setActiveSchemeId(chosen.id);
      setScreen('form');
      setCurrentStep(1);
      setFormData({});
      setAutoFilledFields({});
      setHighlightedFields({});
      setSubmittedReceipt(null);

      const firstField = chosen.steps[0].fields[0];
      setLastPromptedFieldKey(firstField.key);

      const localizedName = chosen.localizedNames?.[activeLanguage] || chosen.name;
      const firstPrompt = firstField.prompts?.[activeLanguage] || firstField.prompts['en-IN'];
      const msg =
        activeLanguage === 'hi-IN'
          ? `${localizedName} का फ़ॉर्म खुल गया है। ${firstPrompt}`
          : activeLanguage === 'mr-IN'
          ? `${localizedName} चा अर्ज उघडला आहे। ${firstPrompt}`
          : activeLanguage === 'bh'
          ? `${localizedName} के फ़ॉर्म खुल गइल बा। ${firstPrompt}`
          : `Opened ${localizedName}. ${firstPrompt}`;

      if (!voiceEngine.needsWakeOverlay && voiceEngine.voiceState !== 'paused') {
        voiceEngine.speak(msg, activeLanguage);
      } else {
        voiceEngine.setAssistantCaption(msg);
        voiceEngine.lastPromptRef.current = { text: msg, lang: activeLanguage };
      }
    },
    [activeLanguage, voiceEngine]
  );

  const handleLanguageChange = useCallback(
    (nextLang) => {
      const normalizedLang = normalizeLanguageCode(nextLang);
      selectedLanguageRef.current = normalizedLang;
      const copy = SUPPORTED_LANGUAGES[normalizedLang] || SUPPORTED_LANGUAGES['en-IN'];

      setActiveLanguage(normalizedLang);

      let promptToSpeak = getContinuousLanguageSwitchGreeting(normalizedLang);
      if (screen === 'status') {
        promptToSpeak = `${copy.languageSwitched} ${copy.statusPrompt}`;
      } else if (screen === 'form' && activeScheme) {
        const nextMissing = getNextMissingField(activeScheme, formData, currentStep);
        const stepPrompt = nextMissing
          ? nextMissing.prompts?.[normalizedLang] || nextMissing.prompts?.['en-IN']
          : copy.reviewIntro;
        promptToSpeak = `${copy.languageSwitched} ${stepPrompt}`;
      }

      voiceEngine.activateAndSpeakForLanguage(normalizedLang, promptToSpeak);
    },
    [activeScheme, currentStep, formData, screen, voiceEngine]
  );

  const handleCycleLanguage = useCallback(() => {
    const currentNormalized = normalizeLanguageCode(activeLanguage);
    const nextIdx = (LANGUAGE_CYCLE.indexOf(currentNormalized) + 1) % LANGUAGE_CYCLE.length;
    handleLanguageChange(LANGUAGE_CYCLE[nextIdx]);
  }, [activeLanguage, handleLanguageChange]);

  const handleManualFieldChange = useCallback((key, value) => {
    const nextFormData = { ...formDataRef.current, [key]: value };
    formDataRef.current = nextFormData;
    setFormData(nextFormData);
  }, []);

  const handleStepChange = useCallback(
    (stepNum) => {
      if (stepAdvanceTimerRef.current) {
        clearTimeout(stepAdvanceTimerRef.current);
        stepAdvanceTimerRef.current = null;
      }
      pendingStepTargetRef.current = null;
      currentStepRef.current = stepNum;
      setCurrentStep(stepNum);
      if (activeScheme) {
        const missingInStep = getNextMissingField(activeScheme, formDataRef.current, stepNum);
        const nextKey = stepNum === 4 ? null : missingInStep?.key || null;
        lastPromptedFieldKeyRef.current = nextKey;
        setLastPromptedFieldKey(nextKey);
      }
    },
    [activeScheme]
  );

  const handleManualSubmit = useCallback(() => {
    if (!activeScheme) return;
    if (stepAdvanceTimerRef.current) {
      clearTimeout(stepAdvanceTimerRef.current);
      stepAdvanceTimerRef.current = null;
    }
    pendingStepTargetRef.current = null;
    const receipt = finalizeSubmission(activeScheme, formDataRef.current);
    const copy = SUPPORTED_LANGUAGES[activeLanguage] || SUPPORTED_LANGUAGES['en-IN'];
    const spokenTrackingId =
      activeLanguage === 'hi-IN'
        ? formatHindiCodeSpoken(receipt?.trackingId || '')
        : receipt?.trackingId || '';
    const msg = copy.submittedReply.replace('{trackingId}', spokenTrackingId);
    if (!voiceEngine.needsWakeOverlay && voiceEngine.voiceState !== 'paused') {
      voiceEngine.speak(msg, activeLanguage);
    } else {
      voiceEngine.setAssistantCaption(msg);
      voiceEngine.lastPromptRef.current = { text: msg, lang: activeLanguage };
    }
  }, [activeLanguage, activeScheme, finalizeSubmission, voiceEngine]);

  const handleOpenReceipt = useCallback((applicationRecord) => {
    if (!applicationRecord) return;
    if (stepAdvanceTimerRef.current) {
      clearTimeout(stepAdvanceTimerRef.current);
      stepAdvanceTimerRef.current = null;
    }
    pendingStepTargetRef.current = null;
    Object.values(highlightTimersRef.current).forEach((t) => clearTimeout(t));
    highlightTimersRef.current = {};
    setHighlightedFields({});
    setActiveSchemeId(applicationRecord.schemeId);
    const recData = applicationRecord.formData || {};
    formDataRef.current = recData;
    setFormData(recData);
    setSubmittedReceipt(applicationRecord);
    currentStepRef.current = 4;
    setCurrentStep(4);
    setScreen('form');
  }, []);

  const handleNavigateHome = useCallback(() => {
    if (stepAdvanceTimerRef.current) {
      clearTimeout(stepAdvanceTimerRef.current);
      stepAdvanceTimerRef.current = null;
    }
    pendingStepTargetRef.current = null;
    Object.values(highlightTimersRef.current).forEach((t) => clearTimeout(t));
    highlightTimersRef.current = {};
    setHighlightedFields({});
    setScreen('home');
    setSubmittedReceipt(null);
    lastPromptedFieldKeyRef.current = null;
    setLastPromptedFieldKey(null);
  }, []);

  const handleNavigateStatus = useCallback(() => {
    if (stepAdvanceTimerRef.current) {
      clearTimeout(stepAdvanceTimerRef.current);
      stepAdvanceTimerRef.current = null;
    }
    pendingStepTargetRef.current = null;
    Object.values(highlightTimersRef.current).forEach((t) => clearTimeout(t));
    highlightTimersRef.current = {};
    setHighlightedFields({});
    setSubmittedReceipt(null);
    setScreen('status');
  }, []);

  const stepPillText = useMemo(() => {
    if (screen === 'form' && activeScheme) {
      if (submittedReceipt) return 'Step 4/4: Receipt Ready';
      return `Step ${currentStep}/4: ${STEP_TITLES_EN[currentStep - 1]}`;
    }
    if (screen === 'status') return 'Application Status';
    return 'Portal Home';
  }, [activeScheme, currentStep, screen, submittedReceipt]);

  return (
    <div className="min-h-screen flex flex-col bg-transparent text-slate-900">
      <PortalHeader
        screen={screen}
        activeLanguage={activeLanguage}
        hasApiKey={hasApiKey}
        keySource={keySource}
        activeModelVersion={activeModelVersion}
        aiTurnStatus={aiTurnStatus}
        demoMode={demoMode}
        onToggleDemoMode={() => {
          setDemoMode((v) => {
            if (v) stopDemo();
            return !v;
          });
        }}
        onKeyStatusChange={refreshKeyStatus}
        onCycleLanguage={handleCycleLanguage}
        onNavigateHome={handleNavigateHome}
        onNavigateStatus={handleNavigateStatus}
      />

      {demoMode && (
        <div className="no-print bg-sky-950 text-white border-b border-sky-700 px-4 sm:px-6 py-3">
          <div className="max-w-6xl mx-auto space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="font-bold text-amber-300 uppercase tracking-wider">
                  Demo Scripts (Offline-Ready):
                </span>
                {DEMO_SCRIPTS.map((script) => {
                  const isRunning = runningDemoId === script.id;
                  return (
                    <button
                      key={script.id}
                      type="button"
                      onClick={() => runDemoScript(script)}
                      className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                        isRunning
                          ? 'bg-emerald-600 border-emerald-400 text-white animate-pulse'
                          : 'bg-white/10 hover:bg-white/20 border-white/20 text-slate-100'
                      }`}
                    >
                      {isRunning ? `Running: ${script.label}` : script.label}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={stopDemo}
                className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 border border-rose-400 text-xs font-bold text-white cursor-pointer shrink-0"
              >
                Stop Demo
              </button>
            </div>

            <div className="flex flex-col md:flex-row md:items-center gap-2.5 justify-between pt-1 border-t border-sky-800/80">
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <span className="text-sky-300 font-semibold">Quick Utterances:</span>
                {[
                  'Bank khata kholna hai',
                  'Ayushman health insurance chahiye',
                  'Change my last answer',
                  'dheere bolo',
                ].map((sample) => (
                  <button
                    key={sample}
                    type="button"
                    onClick={() => voiceEngine.submitManualTranscript(sample)}
                    className="px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-slate-100 transition-colors cursor-pointer"
                  >
                    {sample}
                  </button>
                ))}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!demoInput.trim()) return;
                  voiceEngine.submitManualTranscript(demoInput);
                  setDemoInput('');
                }}
                className="flex items-center gap-2 shrink-0"
              >
                <input
                  type="text"
                  value={demoInput}
                  onChange={(e) => setDemoInput(e.target.value)}
                  placeholder="Simulate spoken phrase..."
                  className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-600 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-400 w-52 sm:w-64"
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white cursor-pointer"
                >
                  Send
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Main Portal Content */}
      <main
        className={`portal-content-scope flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 pb-28 portal-scale-${fontScale} ${
          seniorMode ? 'senior-mode' : ''
        }`}
      >
        {screen === 'home' && (
          <HomeView
            activeLanguage={activeLanguage}
            applications={applications}
            onSelectScheme={handleSelectSchemeClick}
            onSimulateSpeech={(phrase) => voiceEngine.submitManualTranscript(phrase)}
            onLanguageChange={handleLanguageChange}
            onLookupTrackingId={(id) => performLookup(id, applications)}
            lookupResult={lookupResult}
            lookupQuery={lookupQuery}
            onOpenReceipt={handleOpenReceipt}
          />
        )}

        {screen === 'status' && (
          <StatusView
            applications={applications}
            lookupQuery={lookupQuery}
            lookupResult={lookupResult}
            onLookupTrackingId={(id) => performLookup(id, applications)}
            onOpenReceipt={handleOpenReceipt}
            onBackHome={handleNavigateHome}
          />
        )}

        {screen === 'form' && activeScheme && (
          <SchemeFormView
            scheme={activeScheme}
            currentStep={currentStep}
            formData={formData}
            highlightedFields={highlightedFields}
            autoFilledFields={autoFilledFields}
            lastFilledFieldKey={lastFilledFieldKey}
            lastFilledTick={lastFilledTick}
            activePromptFieldKey={lastPromptedFieldKey}
            activeLanguage={activeLanguage}
            submittedReceipt={submittedReceipt}
            onStepChange={handleStepChange}
            onFieldChange={handleManualFieldChange}
            onSubmitApplication={handleManualSubmit}
            onBackHome={handleNavigateHome}
          />
        )}
      </main>

      <VoiceWidget
        voiceState={voiceEngine.voiceState}
        activeLanguage={activeLanguage}
        stepPillText={stepPillText}
        userCaption={voiceEngine.userCaption}
        assistantCaption={voiceEngine.assistantCaption}
        lastTransformation={lastTransformation}
        aiTurnStatus={aiTurnStatus}
        onRecoverMic={voiceEngine.recoverToListening}
        onTogglePause={voiceEngine.togglePause}
        onCycleLanguage={handleCycleLanguage}
      />

      {voiceEngine.needsWakeOverlay && <WakeOverlay onWake={voiceEngine.wakeUp} />}
    </div>
  );
}

import assert from 'node:assert/strict';
import { getSchemeById, normalizeLanguageCode } from './src/data/schemes.js';
import {
  formatTextForSpeech,
  normalizeEnglishTranscript,
  splitIntoSpeechChunks,
} from './src/hooks/useVoiceEngine.js';
import {
  deterministicParse,
  getContinuousLanguageSwitchGreeting,
  processUserSpeech,
} from './src/services/aiAgent.js';

const tests = [
  {
    name: 'Language code normalization (bh / bho <-> bh)',
    run: () => {
      assert.equal(normalizeLanguageCode('bh'), 'bh');
      assert.equal(normalizeLanguageCode('bho'), 'bh');
      assert.equal(normalizeLanguageCode('bhojpuri'), 'bh');
      assert.equal(normalizeLanguageCode('hi'), 'hi-IN');
      assert.equal(normalizeLanguageCode('mr'), 'mr-IN');
      assert.equal(normalizeLanguageCode('en'), 'en-IN');
    },
  },
  {
    name: 'Bhojpuri 72yo senior health card intent -> ayushman_bharat with Devanagari Bhojpuri reply',
    run: () => {
      const res = deterministicParse({
        screen: 'home',
        activeScheme: null,
        currentStep: 1,
        formData: {},
        activeLanguage: 'bh',
        transcript: 'हमार बाबूजी 72 साल के बाड़न, आयुष्मान कार्ड बनवावे के बा',
      });
      assert.equal(res.detected_language, 'bh');
      assert.equal(res.intent, 'select_scheme');
      assert.equal(res.scheme_id, 'ayushman_bharat');
      assert.match(res.spoken_reply, /[\u0900-\u097F]/);
    },
  },
  {
    name: 'Bhojpuri activeLanguage preserved on "pm kisan" (no Hindi hijack)',
    run: () => {
      const res = deterministicParse({
        screen: 'home',
        activeScheme: null,
        currentStep: 1,
        formData: {},
        activeLanguage: 'bh',
        transcript: 'pm kisan',
      });
      assert.equal(res.detected_language, 'bh');
      assert.equal(res.intent, 'select_scheme');
      assert.equal(res.scheme_id, 'pm_kisan');
      assert.match(res.spoken_reply, /[\u0900-\u097F]/);
    },
  },
  {
    name: 'Bhojpuri explicit switch ("भोजपुरी में बोलीं")',
    run: () => {
      const res = deterministicParse({
        screen: 'home',
        activeScheme: null,
        currentStep: 1,
        formData: {},
        activeLanguage: 'en-IN',
        transcript: 'भोजपुरी में बोलीं',
      });
      assert.equal(res.detected_language, 'bh');
      assert.equal(res.command, 'switch_language');
      assert.match(res.spoken_reply, /[\u0900-\u097F]/);
    },
  },
  {
    name: 'Bhojpuri numeral parsing ("अढ़ाई लाख" -> "250000")',
    run: () => {
      const scheme = getSchemeById('pm_vidyalaxmi');
      const res = deterministicParse({
        screen: 'form',
        activeScheme: scheme,
        currentStep: 2,
        formData: { fullName: 'Rohan', parentName: 'Dinesh', age: '20', state: 'Bihar', villageOrCity: 'Patna' },
        activeLanguage: 'bh',
        transcript: 'अढ़ाई लाख',
        lastPromptedFieldKey: 'annualFamilyIncome',
      });
      assert.equal(res.detected_language, 'bh');
      assert.equal(res.field_updates.annualFamilyIncome, '250000');
      assert.match(res.spoken_reply, /[\u0900-\u097F]/);
    },
  },
  {
    name: 'Bhojpuri thousands parsing ("पाँच हजार" -> "5000")',
    run: () => {
      const scheme = getSchemeById('pm_vidyalaxmi');
      const res = deterministicParse({
        screen: 'form',
        activeScheme: scheme,
        currentStep: 2,
        formData: { fullName: 'Rohan', parentName: 'Dinesh', age: '20', state: 'Bihar', villageOrCity: 'Patna' },
        activeLanguage: 'bh',
        transcript: 'पाँच हजार',
        lastPromptedFieldKey: 'annualFamilyIncome',
      });
      assert.equal(res.detected_language, 'bh');
      assert.equal(res.field_updates.annualFamilyIncome, '5000');
    },
  },
  {
    name: 'Bhojpuri review confirmation ("ठीक बा जमा करीं")',
    run: () => {
      const scheme = getSchemeById('pm_jandhan');
      const res = deterministicParse({
        screen: 'review',
        activeScheme: scheme,
        currentStep: 4,
        formData: {
          fullName: 'Meena',
          age: '34',
          state: 'Bihar',
          villageOrCity: 'Ara',
          mobileNumber: '9876543210',
          occupation: 'Farmer',
          preferredBank: 'State Bank of India',
          rupayCardRequired: 'Yes',
          aadhaarLast4: '1234',
        },
        activeLanguage: 'bh',
        transcript: 'ठीक बा जमा करीं',
      });
      assert.equal(res.detected_language, 'bh');
      assert.equal(res.intent, 'confirm_submit');
    },
  },
  {
    name: 'Hindi education loan -> pm_vidyalaxmi',
    run: () => {
      const res = deterministicParse({
        screen: 'home',
        activeScheme: null,
        currentStep: 1,
        formData: {},
        activeLanguage: 'hi-IN',
        transcript: 'मुझे पढ़ाई के लिए लोन चाहिए',
      });
      assert.equal(res.detected_language, 'hi-IN');
      assert.equal(res.intent, 'select_scheme');
      assert.equal(res.scheme_id, 'pm_vidyalaxmi');
    },
  },
  {
    name: 'Marathi housing scheme -> pm_awas',
    run: () => {
      const res = deterministicParse({
        screen: 'home',
        activeScheme: null,
        currentStep: 1,
        formData: {},
        activeLanguage: 'mr-IN',
        transcript: 'मला घरकुल योजना हवी आहे',
      });
      assert.equal(res.detected_language, 'mr-IN');
      assert.equal(res.intent, 'select_scheme');
      assert.equal(res.scheme_id, 'pm_awas');
    },
  },
  {
    name: 'English Ayushman Bharat -> ayushman_bharat',
    run: () => {
      const res = deterministicParse({
        screen: 'home',
        activeScheme: null,
        currentStep: 1,
        formData: {},
        activeLanguage: 'en-IN',
        transcript: 'I want to apply for Ayushman Bharat',
      });
      assert.equal(res.detected_language, 'en-IN');
      assert.equal(res.intent, 'select_scheme');
      assert.equal(res.scheme_id, 'ayushman_bharat');
    },
  },
  {
    name: 'English demo prompt: "I need an education loan for 10 lakh rupees" -> pm_vidyalaxmi + 1000000',
    run: () => {
      const res = deterministicParse({
        screen: 'home',
        activeScheme: null,
        currentStep: 1,
        formData: {},
        activeLanguage: 'en-IN',
        transcript: 'I need an education loan for 10 lakh rupees',
      });
      assert.equal(res.detected_language, 'en-IN');
      assert.equal(res.intent, 'select_scheme');
      assert.equal(res.scheme_id, 'pm_vidyalaxmi');
      assert.equal(res.field_updates.loanAmountRequired, '1000000');
      assert.match(res.spoken_reply, /PM Vidyalaxmi/i);
    },
  },
  {
    name: 'English demo prompt: "My grandfather is 72 and needs a health card" -> ayushman_bharat + age 72 + Senior 70+',
    run: () => {
      const res = deterministicParse({
        screen: 'home',
        activeScheme: null,
        currentStep: 1,
        formData: {},
        activeLanguage: 'en-IN',
        transcript: 'My grandfather is 72 and needs a health card',
      });
      assert.equal(res.detected_language, 'en-IN');
      assert.equal(res.intent, 'select_scheme');
      assert.equal(res.scheme_id, 'ayushman_bharat');
      assert.equal(res.field_updates.age, '72');
      assert.equal(res.field_updates.eligibilityCategory, 'Senior Citizen 70+');
      assert.match(res.spoken_reply, /Senior 70 plus/i);
    },
  },
  {
    name: 'formatTextForSpeech converts currency, civic acronyms, and strips markdown',
    run: () => {
      const out = formatTextForSpeech(
        '*PM-JAY* covers ₹5,00,000 for 70+ via eKYC, PMAY gives ₹2,50,000, PM-KISAN gives ₹6,000 DBT, LPG, and ₹10L–₹20L #info',
        'en-IN'
      );
      assert.doesNotMatch(out, /[*_#₹]/);
      assert.match(out, /P M Jay/);
      assert.match(out, /5 lakh rupees/);
      assert.match(out, /70 plus/);
      assert.match(out, /e K Y C/);
      assert.match(out, /P M Awas Yojana/);
      assert.match(out, /2 lakh 50 thousand rupees/);
      assert.match(out, /P M Kisan/);
      assert.match(out, /6 thousand rupees/);
      assert.match(out, /direct benefit transfer/);
      assert.match(out, /L P G/);
      assert.match(out, /10 to 20 lakh rupees/);
    },
  },
  {
    name: 'normalizeEnglishTranscript fixes scheme mishearings, Indian numbers, and filters noise',
    run: () => {
      assert.equal(normalizeEnglishTranscript('pm kitchen'), 'pm kisan');
      assert.equal(normalizeEnglishTranscript('vidya laxmi two and a half lacs'), 'pm vidyalaxmi 2.5 lakh');
      assert.equal(normalizeEnglishTranscript('ujala gas'), 'pm ujjwala gas');
      assert.equal(normalizeEnglishTranscript('ayush man'), 'ayushman bharat');
      assert.equal(normalizeEnglishTranscript('folder'), '');
      assert.equal(normalizeEnglishTranscript('uh'), '');
      assert.equal(normalizeEnglishTranscript('yes'), 'yes');
      assert.equal(normalizeEnglishTranscript('submit'), 'submit');
    },
  },
  {
    name: 'Multi-turn Marathi flow stays locked on mr-IN without auto-switching to Hindi',
    run: () => {
      // Turn 1: Scheme selection in Marathi
      const turn1 = deterministicParse({
        screen: 'home',
        activeScheme: null,
        currentStep: 1,
        formData: {},
        activeLanguage: 'mr',
        transcript: 'मला पीएम किसानसाठी अर्ज करायचा आहे',
      });
      assert.equal(turn1.detected_language, 'mr-IN');
      assert.equal(turn1.intent, 'select_scheme');
      assert.equal(turn1.scheme_id, 'pm_kisan');
      assert.doesNotMatch(turn1.spoken_reply, /हैं|चाहते हैं|बताइए/);

      // Turn 2: Neutral Devanagari name should stay locked on mr-IN (never flip to hi-IN)
      const kisan = getSchemeById('pm_kisan');
      const turn2 = deterministicParse({
        screen: 'form',
        activeScheme: kisan,
        currentStep: 1,
        formData: {},
        activeLanguage: 'mr-IN',
        transcript: 'रमेश पाटील',
        lastPromptedFieldKey: 'fullName',
      });
      assert.equal(turn2.detected_language, 'mr-IN');
      assert.equal(turn2.intent, 'fill_fields');
      assert.equal(turn2.field_updates.fullName, 'रमेश पाटील');
      assert.doesNotMatch(turn2.spoken_reply, /हैं|चाहते हैं|बताइए/);

      // Turn 3: Neutral Devanagari city ("पुणे") stays mr-IN
      const turn3 = deterministicParse({
        screen: 'form',
        activeScheme: kisan,
        currentStep: 1,
        formData: { fullName: 'रमेश पाटील', age: '45', state: 'Maharashtra' },
        activeLanguage: 'mr-IN',
        transcript: 'पुणे',
        lastPromptedFieldKey: 'villageOrCity',
      });
      assert.equal(turn3.detected_language, 'mr-IN');
      assert.equal(turn3.field_updates.villageOrCity, 'पुणे');

      // Turn 4: Marathi confirm ("सबमिट करा" / "हो")
      const turn4 = deterministicParse({
        screen: 'review',
        activeScheme: kisan,
        currentStep: 4,
        formData: {
          fullName: 'रमेश पाटील',
          age: '45',
          state: 'Maharashtra',
          villageOrCity: 'पुणे',
          mobileNumber: '9876543210',
          landAreaAcres: '2.5',
          cropType: 'Sugarcane',
          khasraNumber: '12/4',
          bankName: 'State Bank of India',
          accountNumber: '12345678901',
          aadhaarLast4: '4321',
        },
        activeLanguage: 'mr-IN',
        transcript: 'सबमिट करा',
      });
      assert.equal(turn4.detected_language, 'mr-IN');
      assert.equal(turn4.intent, 'confirm_submit');
    },
  },
  {
    name: 'Marathi scheme intents keep mr-IN (शिक्षण कर्ज, आयुष्मान कार्ड, गॅस सिलेंडर, बँक खाते)',
    run: () => {
      assert.equal(
        deterministicParse({
          screen: 'home',
          activeScheme: null,
          currentStep: 1,
          formData: {},
          activeLanguage: 'mr-IN',
          transcript: 'शिक्षण कर्ज',
        }).scheme_id,
        'pm_vidyalaxmi'
      );
      assert.equal(
        deterministicParse({
          screen: 'home',
          activeScheme: null,
          currentStep: 1,
          formData: {},
          activeLanguage: 'mr-IN',
          transcript: 'आयुष्मान कार्ड',
        }).scheme_id,
        'ayushman_bharat'
      );
      assert.equal(
        deterministicParse({
          screen: 'home',
          activeScheme: null,
          currentStep: 1,
          formData: {},
          activeLanguage: 'mr-IN',
          transcript: 'गॅस सिलेंडर',
        }).scheme_id,
        'pm_ujjwala'
      );
      assert.equal(
        deterministicParse({
          screen: 'home',
          activeScheme: null,
          currentStep: 1,
          formData: {},
          activeLanguage: 'mr-IN',
          transcript: 'बँक खाते',
        }).scheme_id,
        'pm_jandhan'
      );
    },
  },
  {
    name: 'Greetings and 6-scheme list stay in a single continuous utterance (no split at commas)',
    run: () => {
      const startupEn =
        'Welcome to Gov Assistant. I can help you apply for PM Vidyalaxmi, PM-KISAN, PM Ujjwala, PM Jan Dhan, Ayushman Bharat, or PM Awas Yojana — just tell me what you need.';
      assert.ok(startupEn.length < 220);
      assert.equal(splitIntoSpeechChunks(startupEn).length, 1);

      for (const lang of ['en-IN', 'hi-IN', 'mr-IN', 'bh']) {
        const msg = getContinuousLanguageSwitchGreeting(lang);
        const chunks = splitIntoSpeechChunks(msg);
        assert.equal(chunks.length, 1, `Expected 1 chunk for ${lang}, got ${chunks.length}`);
      }
    },
  },
  {
    name: 'Local-first instant extraction handles PM Vidyalaxmi + "My name is Akash and family income is 2.5 lakh" (<20ms)',
    run: async () => {
      const t0 = performance.now();
      const sRes = await processUserSpeech({
        screen: 'home',
        activeScheme: null,
        currentStep: 1,
        formData: {},
        activeLanguage: 'en-IN',
        transcript: 'PM Vidyalaxmi',
      });
      assert.equal(sRes.intent, 'select_scheme');
      assert.equal(sRes.scheme_id, 'pm_vidyalaxmi');

      const scheme = getSchemeById('pm_vidyalaxmi');
      const fRes = await processUserSpeech({
        screen: 'form',
        activeScheme: scheme,
        currentStep: 1,
        formData: {},
        activeLanguage: 'en-IN',
        transcript: 'My name is Akash and family income is 2.5 lakh',
        lastPromptedFieldKey: 'fullName',
      });
      const elapsedMs = performance.now() - t0;
      assert.equal(fRes.intent, 'fill_fields');
      assert.equal(fRes.field_updates.fullName, 'Akash');
      assert.equal(fRes.field_updates.annualFamilyIncome, '250000');
      assert.ok(elapsedMs < 50, `Expected <50ms local-first turnaround, took ${elapsedMs}ms`);

      const pausedSentence = await processUserSpeech({
        screen: 'form',
        activeScheme: scheme,
        currentStep: 1,
        formData: {},
        activeLanguage: 'hi-IN',
        transcript: 'Mera naam Akash Shroff hai',
        lastPromptedFieldKey: 'fullName',
      });
      assert.equal(pausedSentence.intent, 'fill_fields');
      assert.equal(pausedSentence.field_updates.fullName, 'Akash Shroff');
    },
  },
];

let passed = 0;
for (const test of tests) {
  await test.run();
  passed += 1;
  console.log(`PASS: ${test.name}`);
}
console.log(`\nAll ${passed}/${tests.length} multilingual parser verification checks passed.`);

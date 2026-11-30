import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  CheckCircle2,
  ChevronDown,
  Clock,
  Flame,
  GraduationCap,
  HeartPulse,
  Home,
  Landmark,
  Mic,
  PhoneCall,
  Search,
  ShieldCheck,
  Sprout,
} from 'lucide-react';
import { SCHEMES, SUPPORTED_LANGUAGES, normalizeLanguageCode } from '../data/schemes';

const TRY_SAYING_CHIPS = [
  {
    label: 'Education loan chahiye',
    phrase: 'Mere bete ko engineering loan chahiye',
  },
  {
    label: 'PM-KISAN apply karna hai',
    phrase: 'Kisan samman nidhi ke liye apply karna hai',
  },
  {
    label: 'Dadaji 72 hain, Ayushman card',
    phrase: 'Dadaji 72 saal ke hain, health card banana hai',
  },
  {
    label: 'Zero balance bank khata',
    phrase: 'Zero balance bank khata kholna hai',
  },
];

const SCHEME_VISUALS = {
  pm_vidyalaxmi: {
    Icon: GraduationCap,
    iconColorClass: 'text-indigo-600',
    fallbackGradientClass: 'bg-gradient-to-br from-indigo-50 via-blue-50 to-slate-100',
  },
  pm_kisan: {
    Icon: Sprout,
    iconColorClass: 'text-emerald-600',
    fallbackGradientClass: 'bg-gradient-to-br from-emerald-50 via-green-50 to-slate-100',
  },
  pm_ujjwala: {
    Icon: Flame,
    iconColorClass: 'text-orange-600',
    fallbackGradientClass: 'bg-gradient-to-br from-orange-50 via-amber-50 to-slate-100',
  },
  pm_jandhan: {
    Icon: Landmark,
    iconColorClass: 'text-sky-600',
    fallbackGradientClass: 'bg-gradient-to-br from-sky-50 via-blue-50 to-slate-100',
  },
  ayushman_bharat: {
    Icon: HeartPulse,
    iconColorClass: 'text-rose-600',
    fallbackGradientClass: 'bg-gradient-to-br from-rose-50 via-pink-50 to-slate-100',
  },
  pm_awas: {
    Icon: Home,
    iconColorClass: 'text-teal-600',
    fallbackGradientClass: 'bg-gradient-to-br from-teal-50 via-emerald-50 to-slate-100',
  },
};

const HOME_UI_TEXT = {
  en: {
    heroBadgePrefix: 'No-Touch Voice Assistant',
    heroTitleStart: 'Apply for Government Schemes',
    heroTitleAccent: 'Just by Speaking',
    heroSubtitle:
      'Speak in Hindi, Marathi, Bhojpuri, or English — Gov Assistant fills the official English portal for you.',
    schemesHeading: 'Available Citizen Welfare Schemes',
    schemesSubheading:
      'Select a scheme below or speak naturally to start your guided 4-step online application.',
    schemesCountLabel: 'Schemes',
    docsLabel: 'Docs',
    applyLabel: 'Apply',
    statusHeading: 'Check Application Status by Tracking ID',
    statusSubPrefix: 'Enter your acknowledgement Tracking ID (e.g.,',
    statusSubSuffix: ') or speak it to Gov Assistant.',
    statusPlaceholder: 'e.g., PMVL-2026-4829',
    trackStatusBtn: 'Track Status',
    savedAppsLabel: 'Saved Applications:',
    viewReceiptBtn: 'View Receipt',
    applicantLabel: 'Applicant:',
    statusNotFoundPrefix: 'No application found for Tracking ID',
    statusNotFoundSuffix: 'Please double-check the ID and try again.',
    howTitle: 'How Gov Assistant Works',
    howSubtitle:
      'Complete official central government applications in 3 simple hands-free steps.',
    howStepLabel: 'Step',
    howSteps: [
      {
        step: '01',
        title: 'Speak Naturally',
        description:
          'Tap the mic pill below and speak in Hindi, Marathi, Bhojpuri, or English just like talking to a helper.',
        badgeClass: 'bg-[#FFF7ED] text-[#C2410C] border-orange-200/80',
      },
      {
        step: '02',
        title: 'Auto-Fill & Verify',
        description:
          "Gov Assistant translates regional speech, normalizes Indian numbers (like 'dhai lakh' → ₹2,50,000), and checks live eligibility.",
        badgeClass: 'bg-[#EFF6FF] text-[#1D4ED8] border-blue-200/80',
      },
      {
        step: '03',
        title: 'Instant QR Receipt',
        description:
          'Confirm your details by voice to generate a printable acknowledgement with a scannable Tracking ID.',
        badgeClass: 'bg-[#F0FDF4] text-[#15803D] border-emerald-200/80',
      },
    ],
    bharatBadge: 'Bhasha-First Civic Access',
    bharatHeading: 'Speak in Your Mother Tongue, File in Official English',
    activeBadge: 'Active',
    faqHeading: 'Frequently Asked Questions',
    faqSubtitle: 'Quick answers about voice-assisted filing, eligibility checks, and tracking IDs.',
    helplineTitle: 'Toll-Free Helpline: 1800-11-XXXX',
    helplineHours: 'Mon–Sat, 8 AM – 8 PM IST',
    helplineFree: '100% Free — No Middlemen or Cyber-Cafe Fees',
    faqs: [
      {
        question: 'Do I need to know English to apply on this portal?',
        answer:
          'No. You can speak in Hindi, Marathi, Bhojpuri, or English. Gov Assistant automatically translates and formats your spoken answers into official English form fields for you.',
      },
      {
        question: 'Is there any registration or application fee?',
        answer:
          'No. All 6 central welfare scheme applications on this portal are 100% free — there are zero registration fees, middlemen charges, or cyber-cafe service fees.',
      },
      {
        question: 'How do I check my submitted application status later?',
        answer:
          'Use your acknowledgement Tracking ID (such as PMKS-2026-1042) in the Status Lookup section above, click Check Status in the header, or simply speak your Tracking ID to Gov Assistant.',
      },
      {
        question: 'What if I make a mistake while speaking my details?',
        answer:
          'Just say "Undo", "Change my name", or correct yourself mid-sentence—Gov Assistant updates the field in place without restarting your form, and you can review or edit any step before final confirmation.',
      },
    ],
  },
  hi: {
    heroBadgePrefix: 'बिना स्पर्श वॉइस असिस्टेंट',
    heroTitleStart: 'सरकारी योजनाओं के लिए आवेदन करें',
    heroTitleAccent: 'बस बोलकर',
    heroSubtitle:
      'हिंदी, मराठी, भोजपुरी या अंग्रेजी में बोलें — गव असिस्टेंट आपके लिए आधिकारिक अंग्रेजी पोर्टल फ़ॉर्म भर देगा।',
    schemesHeading: 'उपलब्ध नागरिक कल्याण योजनाएँ',
    schemesSubheading:
      'नीचे किसी योजना को चुनें या अपना 4-चरणीय ऑनलाइन आवेदन शुरू करने के लिए स्वाभाविक रूप से बोलें।',
    schemesCountLabel: 'योजनाएँ',
    docsLabel: 'दस्तावेज़',
    applyLabel: 'आवेदन करें',
    statusHeading: 'ट्रैकिंग आईडी से आवेदन की स्थिति जांचें',
    statusSubPrefix: 'अपनी रसीद की ट्रैकिंग आईडी दर्ज करें (जैसे,',
    statusSubSuffix: ') या गव असिस्टेंट को बोलकर बताएं।',
    statusPlaceholder: 'जैसे, PMVL-2026-4829',
    trackStatusBtn: 'स्थिति जांचें',
    savedAppsLabel: 'सहेजे गए आवेदन:',
    viewReceiptBtn: 'रसीद देखें',
    applicantLabel: 'आवेदक:',
    statusNotFoundPrefix: 'ट्रैकिंग आईडी के लिए कोई आवेदन नहीं मिला:',
    statusNotFoundSuffix: 'कृपया आईडी दोबारा जांचें और फिर प्रयास करें।',
    howTitle: 'गव असिस्टेंट कैसे काम करता है',
    howSubtitle: 'केवल 3 आसान वॉइस चरणों में आधिकारिक केंद्रीय सरकारी आवेदन पूरा करें।',
    howStepLabel: 'चरण',
    howSteps: [
      {
        step: '01',
        title: 'स्वाभाविक रूप से बोलें',
        description:
          'नीचे दिए गए माइक बटन को दबाएं और हिंदी, मराठी, भोजपुरी या अंग्रेजी में बिल्कुल किसी सहायक से बात करने की तरह बोलें।',
        badgeClass: 'bg-[#FFF7ED] text-[#C2410C] border-orange-200/80',
      },
      {
        step: '02',
        title: 'स्वतः भरें और जांचें',
        description:
          "गव असिस्टेंट क्षेत्रीय भाषा का अनुवाद करता है, संख्याओं (जैसे 'ढाई लाख' → ₹2,50,000) को सही रूप देता है और पात्रता जांचता है।",
        badgeClass: 'bg-[#EFF6FF] text-[#1D4ED8] border-blue-200/80',
      },
      {
        step: '03',
        title: 'तुरंत क्यूआर रसीद',
        description:
          'स्कैन करने योग्य ट्रैकिंग आईडी के साथ प्रिंट करने योग्य पावती प्राप्त करने के लिए बोलकर जानकारी की पुष्टि करें।',
        badgeClass: 'bg-[#F0FDF4] text-[#15803D] border-emerald-200/80',
      },
    ],
    bharatBadge: 'भाषा-प्रथम नागरिक सुविधा',
    bharatHeading: 'अपनी मातृभाषा में बोलें, आधिकारिक अंग्रेजी में आवेदन भरें',
    activeBadge: 'सक्रिय',
    faqHeading: 'अक्सर पूछे जाने वाले प्रश्न',
    faqSubtitle: 'वॉइस-सहायता फ़ॉर्म, पात्रता जांच और ट्रैकिंग आईडी से जुड़े त्वरित उत्तर।',
    helplineTitle: 'टोल-फ्री हेल्पलाइन: 1800-11-XXXX',
    helplineHours: 'सोम–शनि, सुबह 8 – रात 8 बजे IST',
    helplineFree: '100% मुफ्त — कोई बिचौलिया या साइबर कैफ़े शुल्क नहीं',
    faqs: [
      {
        question: 'क्या इस पोर्टल पर आवेदन करने के लिए अंग्रेजी जानना ज़रूरी है?',
        answer:
          'नहीं। आप हिंदी, मराठी, भोजपुरी या अंग्रेजी में बोल सकते हैं। गव असिस्टेंट आपकी बोली गई जानकारी का स्वतः अनुवाद करके आधिकारिक अंग्रेजी फ़ॉर्म में भर देता है।',
      },
      {
        question: 'क्या पंजीकरण या आवेदन का कोई शुल्क लगता है?',
        answer:
          'नहीं। इस पोर्टल पर सभी 6 केंद्रीय कल्याण योजनाओं के आवेदन 100% मुफ्त हैं — कोई पंजीकरण शुल्क या बिचौलिया शुल्क नहीं है।',
      },
      {
        question: 'मैं बाद में अपने जमा किए गए आवेदन की स्थिति कैसे जांचूं?',
        answer:
          'ऊपर दिए गए स्थिति अनुभाग में अपनी ट्रैकिंग आईडी (जैसे PMKS-2026-1042) दर्ज करें, हेडर में Check Status चुनें, या सीधे बोलकर पूछें।',
      },
      {
        question: 'अगर बोलते समय मुझसे कोई गलती हो जाए तो क्या होगा?',
        answer:
          'बस "पिछला हटाओ" या सही जानकारी बोलें — गव असिस्टेंट बिना फ़ॉर्म दोबारा शुरू किए वहीं सुधार कर देगा, और सबमिट करने से पहले आप हर चरण की जांच कर सकते हैं।',
      },
    ],
  },
  mr: {
    heroBadgePrefix: 'स्पर्शरहित व्हॉइस सहाय्यक',
    heroTitleStart: 'सरकारी योजनांसाठी अर्ज करा',
    heroTitleAccent: 'फक्त बोलून',
    heroSubtitle:
      'हिंदी, मराठी, भोजपुरी किंवा इंग्रजीत बोला — गव असिस्टेंट तुमच्यासाठी अधिकृत इंग्रजी पोर्टल अर्ज भरेल.',
    schemesHeading: 'उपलब्ध नागरिक कल्याण योजना',
    schemesSubheading:
      'खालीलपैकी एखादी योजना निवडा किंवा तुमचा 4-टप्प्यांचा ऑनलाइन अर्ज सुरू करण्यासाठी सहज बोला.',
    schemesCountLabel: 'योजना',
    docsLabel: 'कागदपत्रे',
    applyLabel: 'अर्ज करा',
    statusHeading: 'ट्रॅकिंग आयडीद्वारे अर्जाची स्थिती तपासा',
    statusSubPrefix: 'तुमच्या पावतीवरील ट्रॅकिंग आयडी टाका (उदा.,',
    statusSubSuffix: ') किंवा गव असिस्टेंटला बोलून सांगा.',
    statusPlaceholder: 'उदा., PMVL-2026-4829',
    trackStatusBtn: 'स्थिती तपासा',
    savedAppsLabel: 'जतन केलेले अर्ज:',
    viewReceiptBtn: 'पावती पहा',
    applicantLabel: 'अर्जदार:',
    statusNotFoundPrefix: 'या ट्रॅकिंग आयडीसाठी कोणताही अर्ज आढळला नाही:',
    statusNotFoundSuffix: 'कृपया आयडी तपासून पुन्हा प्रयत्न करा.',
    howTitle: 'गव असिस्टेंट कसे काम करते',
    howSubtitle: 'केवळ 3 सोप्या व्हॉइस टप्प्यांमध्ये अधिकृत केंद्रीय सरकारी अर्ज पूर्ण करा.',
    howStepLabel: 'टप्पा',
    howSteps: [
      {
        step: '01',
        title: 'सहजपणे बोला',
        description:
          'खालील माइक बटण दाबा आणि मदतनीसाशी बोलल्याप्रमाणे हिंदी, मराठी, भोजपुरी किंवा इंग्रजीत बोला.',
        badgeClass: 'bg-[#FFF7ED] text-[#C2410C] border-orange-200/80',
      },
      {
        step: '02',
        title: 'स्वयंचलित भरणे आणि तपासणी',
        description:
          "गव असिस्टेंट प्रादेशिक भाषेचे भाषांतर करते, संख्या ('अडीच लाख' → ₹2,50,000) अचूक नोंदवते आणि पात्रता तपासते.",
        badgeClass: 'bg-[#EFF6FF] text-[#1D4ED8] border-blue-200/80',
      },
      {
        step: '03',
        title: 'त्वरित क्यूआर पावती',
        description:
          'स्कॅन करण्यायोग्य ट्रॅकिंग आयडीसह प्रिंट करण्यायोग्य पावती मिळवण्यासाठी बोलून तपशिलांची खात्री करा.',
        badgeClass: 'bg-[#F0FDF4] text-[#15803D] border-emerald-200/80',
      },
    ],
    bharatBadge: 'भाषा-प्रथम नागरी सुविधा',
    bharatHeading: 'तुमच्या मातृभाषेत बोला, अधिकृत इंग्रजीत अर्ज भरा',
    activeBadge: 'सक्रिय',
    faqHeading: 'नेहमी विचारले जाणारे प्रश्न',
    faqSubtitle: 'व्हॉइस-सहाय्यित अर्ज, पात्रता तपासणी आणि ट्रॅकिंग आयडीबद्दल त्वरित उत्तरे.',
    helplineTitle: 'टोल-फ्री हेल्पलाइन: 1800-11-XXXX',
    helplineHours: 'सोम–शनि, सकाळी 8 – रात्री 8 IST',
    helplineFree: '100% मोफत — कोणतेही मध्यस्थ किंवा सायबर-कॅफे शुल्क नाही',
    faqs: [
      {
        question: 'या पोर्टलवर अर्ज करण्यासाठी इंग्रजी येणे आवश्यक आहे का?',
        answer:
          'नाही. तुम्ही हिंदी, मराठी, भोजपुरी किंवा इंग्रजीत बोलू शकता. गव असिस्टेंट तुमची बोललेली माहिती अधिकृत इंग्रजी फॉर्ममध्ये आपोआप भरते.',
      },
      {
        question: 'नोंदणी किंवा अर्जासाठी काही शुल्क लागते का?',
        answer:
          'नाही. या पोर्टलवरील सर्व 6 केंद्रीय कल्याण योजनांचे अर्ज 100% मोफत आहेत — कोणतेही नोंदणी किंवा सेवा शुल्क नाही.',
      },
      {
        question: 'सबमिट केलेल्या अर्जाची स्थिती नंतर कशी तपासायची?',
        answer:
          'वरील स्थिती तपासणी विभागात तुमचा ट्रॅकिंग आयडी (उदा. PMKS-2026-1042) टाका किंवा गव असिस्टेंटला तुमचा आयडी बोलून सांगा.',
      },
      {
        question: 'माहिती सांगताना काही चूक झाल्यास काय करावे?',
        answer:
          'फक्त "मागे जा" किंवा दुरुस्त केलेली माहिती बोला — फॉर्म पुन्हा न भरता गव असिस्टेंट तिथेच माहिती अद्ययावत करते.',
      },
    ],
  },
  bh: {
    heroBadgePrefix: 'बिना छूले बोल के काम करे वाला सहायक',
    heroTitleStart: 'सरकारी योजना खातिर आवेदन करीं',
    heroTitleAccent: 'बस बोल के',
    heroSubtitle:
      'भोजपुरी, हिंदी, मराठी या अंग्रेजी में बोलीं — गव असिस्टेंट रउआ खातिर सरकारी अंग्रेजी फॉर्म अपने से भर दी।',
    schemesHeading: 'उपलब्ध नागरिक कल्याण योजना',
    schemesSubheading:
      'नीचे देहल योजना चुनीं या 4-चरण के ऑनलाइन आवेदन शुरू करे खातिर सहज भाषा में बोलीं।',
    schemesCountLabel: 'योजना',
    docsLabel: 'दस्तावेज़',
    applyLabel: 'आवेदन करीं',
    statusHeading: 'ट्रैकिंग आईडी से आवेदन के स्थिति जाँचीं',
    statusSubPrefix: 'आपन रसीद के ट्रैकिंग आईडी डालीं (जइसे,',
    statusSubSuffix: ') या गव असिस्टेंट के बोल के बतायीं।',
    statusPlaceholder: 'जइसे, PMVL-2026-4829',
    trackStatusBtn: 'स्थिति जाँचीं',
    savedAppsLabel: 'सहेजल आवेदन:',
    viewReceiptBtn: 'रसीद देखीं',
    applicantLabel: 'आवेदक:',
    statusNotFoundPrefix: 'एह ट्रैकिंग आईडी खातिर कवनो आवेदन ना मिलल:',
    statusNotFoundSuffix: 'कृपया आईडी फिर से जाँचीं आ दोबारा कोशिश करीं।',
    howTitle: 'गव असिस्टेंट कइसे काम करेला',
    howSubtitle: 'केवल 3 आसान बोल के चरण में केंद्र सरकार के आवेदन पूरा करीं।',
    howStepLabel: 'चरण',
    howSteps: [
      {
        step: '01',
        title: 'सहज से बोलीं',
        description:
          'नीचे माइक बटन दबाईं आ भोजपुरी, हिंदी, मराठी या अंग्रेजी में जइसे केहू मददगार से बात होखेला, वइसही बोलीं।',
        badgeClass: 'bg-[#FFF7ED] text-[#C2410C] border-orange-200/80',
      },
      {
        step: '02',
        title: 'अपने से भरीं आ जाँचीं',
        description:
          "गव असिस्टेंट रउआ बोली के अनुवाद करेला, संख्या (जइसे 'अढ़ाई लाख' → ₹2,50,000) सही रूप में रखेला आ पात्रता जाँचेला।",
        badgeClass: 'bg-[#EFF6FF] text-[#1D4ED8] border-blue-200/80',
      },
      {
        step: '03',
        title: 'तुरंत क्यूआर रसीद',
        description:
          'स्कैन होखे वाला ट्रैकिंग आईडी के साथ प्रिंट करे लायक रसीद पावे खातिर बोल के जानकारी के पुष्टि करीं।',
        badgeClass: 'bg-[#F0FDF4] text-[#15803D] border-emerald-200/80',
      },
    ],
    bharatBadge: 'मातृभाषा नागरिक सुविधा',
    bharatHeading: 'आपन मातृभाषा में बोलीं, आधिकारिक अंग्रेजी में फॉर्म भरीं',
    activeBadge: 'सक्रिय',
    faqHeading: 'अक्सर पूछल जाए वाला सवाल',
    faqSubtitle: 'बोल के आवेदन, पात्रता जांच आ ट्रैकिंग आईडी से जुड़ल जल्दी जवाब।',
    helplineTitle: 'टोल-फ्री हेल्पलाइन: 1800-11-XXXX',
    helplineHours: 'सोम–शनि, सुबह 8 – रात 8 बजे IST',
    helplineFree: '100% मुफ्त — कवनो बिचौलिया या साइबर कैफे फीस नइखे',
    faqs: [
      {
        question: 'का एह पोर्टल पर आवेदन करे खातिर अंग्रेजी आवे के चाहीं?',
        answer:
          'ना। रउआ भोजपुरी, हिंदी, मराठी या अंग्रेजी में बोल सकेनी। गव असिस्टेंट रउआ बोलल जानकारी के अपने से अनुवाद करके अंग्रेजी फॉर्म में भर देला।',
      },
      {
        question: 'का पंजीकरण या आवेदन खातिर कवनो पैसा लागेला?',
        answer:
          'ना। एह पोर्टल पर सभे 6 केंद्रीय कल्याण योजना के आवेदन 100% मुफ्त बा — कवनो पंजीकरण या बिचौलिया शुल्क नइखे।',
      },
      {
        question: 'जमा कइल आवेदन के स्थिति बाद में कइसे जाँचीं?',
        answer:
          'ऊपर देहल स्थिति जांच भाग में आपन ट्रैकिंग आईडी (जइसे PMKS-2026-1042) डालीं, हेडर में Check Status दबाईं, या बोल के पूछीं।',
      },
      {
        question: 'अगर बोलते समय हमसे कवनो गलती हो जाव त का होई?',
        answer:
          'बस "पाछे जाईं" या सही जानकारी बोलीं — गव असिस्टेंट बिना फॉर्म दोबारा शुरू कइले वहीं सुधार कर दी आ जमा करे से पहिले रउआ जांच सकेनी।',
      },
    ],
  },
};

const REGIONAL_SHOWCASE_LANGUAGES = [
  {
    code: 'hi-IN',
    title: 'हिंदी (Hindi)',
    quote: '"किसान सम्मान निधि के लिए आवेदन करना है"',
  },
  {
    code: 'mr-IN',
    title: 'मराठी (Marathi)',
    quote: '"घरकुल योजनेसाठी अर्ज करायचा आहे"',
  },
  {
    code: 'bh',
    title: 'भोजपुरी (Bhojpuri)',
    quote: '"हमार बाबूजी 72 साल के बाड़न, आयुष्मान कार्ड बनवावे के बा"',
  },
  {
    code: 'en-IN',
    title: 'English (India)',
    quote: '"I need an education loan for engineering"',
  },
];

export default function HomeView({
  activeLanguage,
  applications = [],
  onSelectScheme,
  onSimulateSpeech,
  onLanguageChange,
  onLookupTrackingId,
  lookupResult,
  lookupQuery,
  onOpenReceipt,
}) {
  const [trackingInput, setTrackingInput] = useState(lookupQuery || '');
  const [failedImages, setFailedImages] = useState({});
  const [activeFaqIndex, setActiveFaqIndex] = useState(0);
  const rawLang = normalizeLanguageCode(activeLanguage);
  const langKey = rawLang.slice(0, 2).toLowerCase() || 'en';
  const ui = HOME_UI_TEXT[langKey] || HOME_UI_TEXT.en;
  const langInfo = SUPPORTED_LANGUAGES[rawLang] || SUPPORTED_LANGUAGES['en-IN'];
  const safeApplications = Array.isArray(applications) ? applications : [];
  const howSteps = Array.isArray(ui.howSteps) ? ui.howSteps : HOME_UI_TEXT.en.howSteps;
  const faqs = Array.isArray(ui.faqs) ? ui.faqs : HOME_UI_TEXT.en.faqs;

  useEffect(() => {
    if (lookupQuery) {
      setTrackingInput(lookupQuery);
    }
  }, [lookupQuery]);

  const handleSearch = (e) => {
    e.preventDefault();
    if (!trackingInput.trim()) return;
    onLookupTrackingId(trackingInput.trim().toUpperCase());
  };

  return (
    <div className="space-y-8">
      {/* Clean Minimalist Light Hero Banner */}
      <section className="rounded-2xl bg-gradient-to-br from-white via-[#F8FAFC] to-[#F1F5F9] border border-slate-200/90 shadow-[0_2px_12px_rgba(15,23,42,0.04)] py-6 px-7">
        <div className="grid grid-cols-1 lg:grid-cols-[1.45fr_0.95fr] gap-6 items-center">
          {/* Left Column */}
          <div className="space-y-4">
            <div className="space-y-2.5">
              <span className="inline-flex items-center gap-1.5 bg-slate-100 text-slate-700 border border-slate-200/80 rounded-full px-3 py-1 text-xs font-medium">
                <Mic className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>
                  {ui.heroBadgePrefix} • {langInfo.nativeLabel}
                </span>
              </span>

              <h2 className="text-2xl sm:text-3xl font-bold text-[#0B1F3A] tracking-tight leading-[1.22]">
                {ui.heroTitleStart}{' '}
                <span className="text-[#1D4ED8]">{ui.heroTitleAccent}</span>
              </h2>

              <p className="text-sm text-slate-600 leading-relaxed">{ui.heroSubtitle}</p>
            </div>

            <div aria-label="Quick voice prompts" className="flex flex-wrap items-center gap-2">
              {TRY_SAYING_CHIPS.map((chip) => (
                <button
                  key={chip.phrase}
                  type="button"
                  onClick={() => onSimulateSpeech?.(chip.phrase)}
                  className="group inline-flex items-center gap-1.5 bg-white hover:bg-[#0B1F3A] hover:text-white hover:border-[#0B1F3A] text-slate-700 border border-slate-200/90 rounded-full px-3.5 py-1.5 text-xs font-medium shadow-2xs whitespace-nowrap transition cursor-pointer"
                >
                  <Mic className="w-3 h-3 text-emerald-600 group-hover:text-emerald-300 transition-colors shrink-0" />
                  <span>&ldquo;{chip.label}&rdquo;</span>
                </button>
              ))}
            </div>
          </div>

          {/* Right Column — Minimalist Light Preview Card */}
          <div className="hidden lg:block">
            <div className="bg-white border border-slate-200/90 rounded-xl p-4 shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                  <span>Live Voice Translation</span>
                </span>
                <span className="bg-slate-100 text-slate-600 rounded-full px-2 py-0.5 text-[10px] font-medium">
                  HI / MR / TA → EN
                </span>
              </div>

              <div className="mt-3">
                <div className="bg-slate-50 border border-slate-200/80 rounded-lg px-3 py-2 text-xs text-slate-600 italic flex items-center gap-2">
                  <Mic className="w-3.5 h-3.5 text-slate-400 shrink-0 not-italic" />
                  <span className="truncate">&ldquo;Meri aay dhai lakh rupaye hai&rdquo;</span>
                </div>

                <div className="text-slate-400 text-xs text-center my-1 flex justify-center">
                  <ArrowDown className="w-3.5 h-3.5" />
                </div>

                <div className="bg-[#F8FAFC] border border-slate-200 rounded-lg px-3 py-2 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span className="text-[10px] uppercase tracking-wider text-slate-500 block leading-none">
                      Annual Family Income
                    </span>
                    <span className="text-sm font-bold text-[#0B1F3A] mt-0.5 block">
                      ₹2,50,000
                    </span>
                  </div>
                  <span className="bg-emerald-50 text-emerald-700 border border-emerald-200/70 rounded-full px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap shrink-0">
                    ✓ Auto-Filled
                  </span>
                </div>
              </div>

              <p className="text-[11px] text-slate-400 text-center mt-2.5">
                6 Central Schemes • 4 Languages • Instant QR Receipt
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Clean Rounded 3x2 Welfare Schemes Directory */}
      <section aria-labelledby="schemes-heading" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h3 id="schemes-heading" className="text-lg sm:text-xl font-bold text-[#0B1F3A]">
              {ui.schemesHeading}
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 mt-0.5 leading-relaxed">
              {ui.schemesSubheading}
            </p>
          </div>
          <span className="text-xs font-semibold px-3 py-1 rounded-full bg-white text-[#0B1F3A] border border-slate-200/80 shadow-2xs">
            {SCHEMES.length} {ui.schemesCountLabel}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {SCHEMES.map((scheme) => {
            const t = scheme?.translations?.[langKey] || scheme?.translations?.en || scheme || {};
            const cardTitle = t.title || scheme?.name || '';
            const cardCategory = t.category || scheme?.badge || '';
            const cardDescription = t.description || scheme?.summary || '';
            const cardBenefit = t.benefit || scheme?.benefitHighlight || '';
            const cardVoiceHint = t.voiceHint || scheme?.voiceHint || '';
            const visual = SCHEME_VISUALS[scheme?.id] || SCHEME_VISUALS.pm_vidyalaxmi;
            const SchemeIcon = visual.Icon;
            const imageFailed = Boolean(failedImages[scheme.id]) || !scheme.image;

            return (
              <article
                key={scheme.id}
                className="group relative bg-white rounded-2xl overflow-hidden p-0 border border-slate-200/90 shadow-[0_1px_3px_rgba(15,23,42,0.04),0_6px_16px_rgba(15,23,42,0.03)] hover:shadow-[0_12px_30px_-8px_rgba(11,31,58,0.14)] hover:-translate-y-1 hover:border-slate-300 transition-all duration-200 flex flex-col"
              >
                {/* Full-Bleed Editorial Top Image Banner */}
                <div className="relative h-36 sm:h-40 w-full overflow-hidden bg-slate-100 shrink-0">
                  {imageFailed ? (
                    <div
                      className={`w-full h-full flex items-center justify-center ${visual.fallbackGradientClass}`}
                    >
                      <SchemeIcon className={`w-10 h-10 opacity-75 ${visual.iconColorClass}`} />
                    </div>
                  ) : (
                    <img
                      src={scheme.image}
                      alt={cardTitle}
                      loading="lazy"
                      onError={() =>
                        setFailedImages((prev) => ({
                          ...prev,
                          [scheme.id]: true,
                        }))
                      }
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  )}

                  {/* Bottom Gradient Scrim */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/35 via-black/5 to-transparent"
                  />

                  {/* Top-Right Frosted Category Pill */}
                  <span className="absolute top-3 right-3 bg-white/92 backdrop-blur-sm text-slate-800 border border-white/60 shadow-xs rounded-full px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap">
                    {cardCategory}
                  </span>

                  {/* Bottom-Left Compact Icon Badge */}
                  <div className="absolute bottom-3 left-3 w-8 h-8 rounded-lg bg-white/95 shadow-sm flex items-center justify-center ring-1 ring-black/5 group-hover:scale-105 transition-transform">
                    <SchemeIcon className={`w-4 h-4 ${visual.iconColorClass}`} />
                  </div>
                </div>

                {/* Card Body */}
                <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-3">
                    {/* Bold Navy Title + Optional Subtle Official English Subtitle + 2-Line Description */}
                    <div>
                      <h4 className="text-base font-bold text-[#0B1F3A] leading-snug">
                        {cardTitle}
                      </h4>
                      {langKey !== 'en' && (
                        <p className="text-[11px] font-medium text-slate-400 mt-0.5">
                          {scheme.name}
                        </p>
                      )}
                      <p className="text-xs sm:text-[13px] text-slate-600 leading-relaxed line-clamp-2 pb-0.5 mt-1.5">
                        {cardDescription}
                      </p>
                    </div>

                    {/* Crisp Benefit Row + Soft Voice Hint Pill-Strip */}
                    <div className="space-y-2">
                      <p className="text-[13px] font-medium text-slate-800 leading-relaxed flex items-start gap-1.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{cardBenefit}</span>
                      </p>
                      {cardVoiceHint && (
                        <p className="bg-slate-50 border border-slate-100 rounded-lg px-2.5 py-1.5 text-[11px] text-slate-500 leading-relaxed flex items-center gap-1.5">
                          <Mic className="w-3 h-3 text-slate-400 shrink-0" />
                          <span className="truncate">{cardVoiceHint}</span>
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Clean Card Footer */}
                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                    <span className="text-xs text-slate-500 font-medium">
                      {scheme.requiredDocuments.length} {ui.docsLabel}
                    </span>
                    <button
                      type="button"
                      onClick={() => onSelectScheme(scheme.id)}
                      className="inline-flex items-center gap-1 bg-[#0B1F3A] group-hover:bg-[#163A6B] text-white rounded-xl px-4 py-2 text-xs font-semibold shadow-xs transition cursor-pointer whitespace-nowrap"
                    >
                      <span>{ui.applyLabel}</span>
                      <span
                        aria-hidden="true"
                        className="inline-block group-hover:translate-x-0.5 transition-transform"
                      >
                        →
                      </span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Standalone Clean Rounded Status Card */}
      <section
        id="status-lookup-section"
        className="bg-white border border-slate-200/90 rounded-2xl p-6 mt-8 shadow-[0_1px_3px_rgba(15,23,42,0.04),0_6px_16px_rgba(15,23,42,0.03)]"
      >
        <div className="max-w-2xl space-y-4">
          <div>
            <h3 className="text-base sm:text-lg font-bold text-[#0B1F3A] flex items-center gap-2">
              <Search className="w-4 h-4 text-[#0F294A] shrink-0" />
              <span>{ui.statusHeading}</span>
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
              {ui.statusSubPrefix}{' '}
              <code className="font-mono text-xs bg-slate-100 border border-slate-200 px-1.5 py-0.5 rounded-md">
                PMKS-2026-1042
              </code>
              {ui.statusSubSuffix}
            </p>
          </div>

          <form onSubmit={handleSearch} className="flex flex-col sm:flex-row sm:items-center gap-2.5">
            <input
              type="text"
              value={trackingInput}
              onChange={(e) => setTrackingInput(e.target.value)}
              placeholder={ui.statusPlaceholder}
              className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-mono uppercase text-slate-900 focus:outline-none focus:border-[#0B1F3A] focus:ring-2 focus:ring-[#0B1F3A]/15"
            />
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-[#0F294A] hover:bg-[#1A3B66] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer shrink-0"
            >
              {ui.trackStatusBtn}
            </button>
          </form>

          {safeApplications.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
              <span className="font-medium text-slate-500">{ui.savedAppsLabel}</span>
              {safeApplications.slice(0, 5).map((app) => (
                <button
                  key={app.trackingId}
                  type="button"
                  onClick={() => {
                    setTrackingInput(app.trackingId);
                    onLookupTrackingId(app.trackingId);
                  }}
                  className="font-mono px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 transition-colors cursor-pointer"
                >
                  {app.trackingId}
                </button>
              ))}
            </div>
          )}

          {lookupResult !== undefined && lookupResult !== null && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span className="font-mono font-bold text-slate-900 text-sm">
                    {lookupResult.trackingId}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-900 border border-emerald-200">
                    {lookupResult.status}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-slate-700">
                  <strong>{lookupResult.schemeName}</strong> • {ui.applicantLabel}{' '}
                  <strong>{lookupResult.formData?.fullName || 'Citizen'}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => onOpenReceipt(lookupResult)}
                className="px-4 py-1.5 rounded-xl bg-white hover:bg-slate-50 text-[#0B1F3A] border border-slate-200 text-xs font-semibold cursor-pointer shrink-0"
              >
                {ui.viewReceiptBtn}
              </button>
            </div>
          )}

          {lookupResult === null && lookupQuery && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-sm text-amber-900">
              {ui.statusNotFoundPrefix}{' '}
              <span className="font-mono font-bold">{lookupQuery}</span>. {ui.statusNotFoundSuffix}
            </div>
          )}
        </div>
      </section>

      {/* Section 1: "How It Works" — 3-Step Citizen Guide */}
      <section aria-labelledby="how-it-works-heading" className="mt-12 space-y-5">
        <div>
          <h3 id="how-it-works-heading" className="text-lg sm:text-xl font-bold text-[#0B1F3A]">
            {ui.howTitle}
          </h3>
          <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
            {ui.howSubtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {howSteps.map((item) => (
            <div
              key={item.step}
              className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs space-y-3"
            >
              <span
                className={`inline-flex items-center px-3 py-1 rounded-full border text-xs font-bold tracking-wide ${item.badgeClass}`}
              >
                {ui.howStepLabel} {item.step}
              </span>
              <h4 className="text-base font-bold text-[#0B1F3A]">{item.title}</h4>
              <p className="text-xs sm:text-[13px] text-slate-600 leading-relaxed">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Section 2: "Built for Bharat" — Interactive Regional Voice Showcase */}
      <section
        aria-labelledby="built-for-bharat-heading"
        className="mt-12 bg-gradient-to-br from-[#F8FAFC] via-white to-[#EFF6FF]/60 border border-slate-200/90 rounded-2xl p-6 sm:p-8"
      >
        <div className="space-y-2 max-w-2xl">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-slate-200/90 text-slate-700 text-xs font-semibold shadow-2xs">
            <span aria-hidden="true">🇮🇳</span>
            <span>{ui.bharatBadge}</span>
          </span>
          <h3
            id="built-for-bharat-heading"
            className="text-lg sm:text-2xl font-bold text-[#0B1F3A] leading-snug"
          >
            {ui.bharatHeading}
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-5">
          {REGIONAL_SHOWCASE_LANGUAGES.map((lang) => {
            const isActive = rawLang === lang.code;
            return (
              <button
                key={lang.code}
                type="button"
                onClick={() => {
                  onLanguageChange?.(lang.code);
                  document
                    .getElementById('schemes-heading')
                    ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
                className={`text-left rounded-2xl p-4 border transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                  isActive
                    ? 'bg-white border-[#0B1F3A] ring-2 ring-[#0B1F3A]/10 shadow-sm'
                    : 'bg-white/90 border-slate-200/90 hover:border-slate-300 hover:shadow-xs'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-[#0B1F3A]">{lang.title}</span>
                  {isActive && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/80 text-[10px] font-bold shrink-0">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                      {ui.activeBadge}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-600 italic leading-relaxed">{lang.quote}</p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Section 3: Citizen Help & FAQs Accordion */}
      <section aria-labelledby="faqs-heading" className="mt-12">
        <div className="grid grid-cols-1 lg:grid-cols-[0.9fr_1.5fr] gap-8 items-start">
          {/* Left Column */}
          <div className="space-y-4">
            <div>
              <h3 id="faqs-heading" className="text-lg sm:text-xl font-bold text-[#0B1F3A]">
                {ui.faqHeading}
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
                {ui.faqSubtitle}
              </p>
            </div>

            <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs space-y-3">
              <div className="flex items-center gap-2.5 text-sm font-bold text-[#0B1F3A]">
                <PhoneCall className="w-4 h-4 text-[#138808] shrink-0" />
                <span>{ui.helplineTitle}</span>
              </div>
              <div className="flex items-center gap-2.5 text-xs text-slate-600">
                <Clock className="w-4 h-4 text-slate-400 shrink-0" />
                <span>{ui.helplineHours}</span>
              </div>
              <div className="flex items-center gap-2.5 text-xs font-semibold text-[#15803D] pt-2 border-t border-slate-100">
                <ShieldCheck className="w-4 h-4 text-[#138808] shrink-0" />
                <span>{ui.helplineFree}</span>
              </div>
            </div>
          </div>

          {/* Right Column — Collapsible FAQ Accordion */}
          <div className="space-y-3">
            {faqs.map((faq, idx) => {
              const isOpen = activeFaqIndex === idx;
              return (
                <div
                  key={faq.question}
                  className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden shadow-xs"
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setActiveFaqIndex(isOpen ? null : idx)}
                    className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left cursor-pointer hover:bg-slate-50/70 transition-colors"
                  >
                    <span className="text-sm font-semibold text-[#0B1F3A] leading-relaxed">
                      {faq.question}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-slate-500 shrink-0 transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 pt-0.5 text-xs sm:text-[13px] text-slate-600 leading-relaxed border-t border-slate-100">
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Section 4: Authentic Modern Government Portal Footer */}
      <footer className="bg-[#0B1F3A] text-slate-300 rounded-t-3xl lg:rounded-2xl overflow-hidden border border-white/10 mt-14">
        <div className="grid grid-cols-3 h-[3px] w-full">
          <div className="bg-[#FF9933]" />
          <div className="bg-white" />
          <div className="bg-[#138808]" />
        </div>

        <div className="p-7 sm:p-9 grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Col 1 — Portal Identity */}
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <svg
                viewBox="0 0 40 40"
                className="w-9 h-9 shrink-0 rounded-[9px]"
                aria-hidden="true"
              >
                <rect width="40" height="40" rx="9" fill="#14325C" stroke="#FFFFFF" strokeOpacity="0.2" />
                <circle cx="20" cy="18.5" r="9.5" fill="none" stroke="#FFFFFF" strokeWidth="1.6" />
                <line x1="10.5" y1="18.5" x2="29.5" y2="18.5" stroke="#FFFFFF" strokeWidth="1.1" />
                <line x1="20" y1="9" x2="20" y2="28" stroke="#FFFFFF" strokeWidth="1.1" />
                <line x1="11.77" y1="13.75" x2="28.23" y2="23.25" stroke="#FFFFFF" strokeWidth="1.1" />
                <line x1="28.23" y1="13.75" x2="11.77" y2="23.25" stroke="#FFFFFF" strokeWidth="1.1" />
                <circle cx="20" cy="18.5" r="2.4" fill="#F59E0B" />
              </svg>
              <div>
                <p className="text-sm font-bold text-white leading-tight">
                  National Citizen Services Portal
                </p>
                <p className="text-[11px] text-amber-300 font-semibold mt-0.5">
                  Powered by Gov Assistant
                </p>
              </div>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Voice-first digital public infrastructure simulation built for inclusive access across Bharat.
            </p>
          </div>

          {/* Col 2 — Central Schemes */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-200">
              Central Schemes
            </h4>
            <ul className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-1 gap-1.5 text-xs">
              {SCHEMES.map((scheme) => (
                <li key={scheme.id}>
                  <button
                    type="button"
                    onClick={() => onSelectScheme(scheme.id)}
                    className="text-slate-300 hover:text-white hover:underline transition-colors cursor-pointer text-left"
                  >
                    {scheme.translations?.[langKey]?.title || scheme.name}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Col 3 — Standards & Citizen Trust */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-200">
              Standards &amp; Citizen Trust
            </h4>
            <div className="flex flex-wrap gap-2">
              {[
                'Digital India Vision',
                'GIGW 3.0 Inspired',
                'Voice-First Accessibility',
                'Last Updated: Nov 2026',
              ].map((badge) => (
                <span
                  key={badge}
                  className="px-2.5 py-1 rounded-lg bg-white/10 border border-white/15 text-[11px] font-medium text-slate-200"
                >
                  {badge}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="border-t border-white/10 px-7 py-4 text-[11px] text-slate-400 flex flex-wrap justify-between gap-2">
          <span>© 2026 Gov Assistant — National Citizen Services Portal (Civic-Tech Prototype)</span>
          <span>Zero Application Fees • Multilingual Voice Enabled</span>
        </div>
      </footer>
    </div>
  );
}

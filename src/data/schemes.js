export const SUPPORTED_LANGUAGES = {
  'en-IN': {
    code: 'en-IN',
    shortCode: 'EN',
    label: 'English',
    nativeLabel: 'English',
    stepNames: [
      'Personal Details',
      'Scheme Details',
      'Bank & Documents',
      'Review & Receipt',
    ],
    greeting:
      'Namaste! Welcome to Gov Assistant on the National Citizen Services Portal. Which scheme would you like to apply for — PM Vidyalaxmi, PM-KISAN, PM Ujjwala, PM Jan Dhan, Ayushman Bharat, or PM Awas Yojana?',
    homePrompt:
      'Please tell me which scheme you want to apply for: education loan, PM-KISAN, Ujjwala gas, Jan Dhan bank account, Ayushman Bharat health card, or PM Awas housing.',
    statusPrompt:
      'You are on the Application Status screen. Please tell me your Tracking ID, like PMVL 2026 4829.',
    reviewIntro:
      'All your details are filled. Please check the screen and say Confirm or Submit to submit your application, or tell me if you want to change anything.',
    submittedReply:
      'Congratulations! Your application has been submitted. Your Tracking ID is {trackingId}. You can print your receipt now.',
    slowNotice: 'Okay, I will speak slowly now.',
    fastNotice: 'Okay, switching back to normal speaking speed.',
    undoNotice: 'Okay, I have cleared the last filled entry.',
    noUndoNotice: 'There is no previous entry to undo right now.',
    homeNotice: 'Returning to the main portal home page.',
    languageSwitched: 'Sure, I will speak in English from now on.',
    helpReply:
      'You can say a scheme name like PM-KISAN, speak your details naturally, or say Repeat, Speak slower, Undo, or Go back.',
  },
  'hi-IN': {
    code: 'hi-IN',
    shortCode: 'HI',
    label: 'Hindi',
    nativeLabel: 'हिंदी',
    stepNames: [
      'आपकी जानकारी',
      'योजना की जानकारी',
      'बैंक और कागज़ात',
      'जाँच और रसीद',
    ],
    greeting:
      'नमस्ते! गव असिस्टेंट सेवा में आपका स्वागत है। बताइए, आप किस योजना का फ़ॉर्म भरना चाहते हैं — पीएम विद्यालक्ष्मी, पीएम किसान, उज्ज्वला योजना, जन धन योजना, आयुष्मान भारत, या पीएम आवास योजना?',
    homePrompt:
      'बताइए आप किस योजना का फ़ॉर्म भरना चाहते हैं — पढ़ाई का लोन, पीएम किसान, उज्ज्वला गैस, जन धन बैंक खाता, आयुष्मान भारत कार्ड, या पीएम आवास योजना?',
    statusPrompt:
      'आप स्टेटस वाले पेज पर हैं। कृपया अपनी ट्रैकिंग आई डी बताइए।',
    reviewIntro:
      'आपकी सारी जानकारी भर गई है। कृपया एक बार स्क्रीन पर देख लीजिए, और फ़ॉर्म जमा करने के लिए हाँ या सबमिट बोलिए।',
    submittedReply:
      'बहुत बहुत बधाई हो! आपका फ़ॉर्म जमा हो गया है। आपकी ट्रैकिंग आई डी {trackingId} है। अब आप अपनी रसीद प्रिंट कर सकते हैं।',
    slowNotice: 'ठीक है, अब मैं थोड़ा धीरे बोलूँगी।',
    fastNotice: 'ठीक है, अब मैं सामान्य गति से बोलूँगी।',
    undoNotice: 'ठीक है, मैंने पिछली जानकारी हटा दी है।',
    noUndoNotice: 'अभी हटाने के लिए कोई पिछली जानकारी नहीं है।',
    homeNotice: 'हम मुख्य पेज पर वापस आ गए हैं।',
    languageSwitched: 'जी बिल्कुल, अब से मैं हिंदी में बात करूँगी।',
    helpReply:
      'आप किसी भी योजना का नाम बोल सकते हैं, अपनी जानकारी सीधे बता सकते हैं, या धीरे बोलो, फिर से बोलो, और पीछे जाओ कह सकते हैं।',
  },
  'mr-IN': {
    code: 'mr-IN',
    shortCode: 'MR',
    label: 'Marathi',
    nativeLabel: 'मराठी',
    stepNames: [
      'वैयक्तिक माहिती',
      'योजना तपशील',
      'बँक आणि कागदपत्रे',
      'पडताळणी आणि पावती',
    ],
    greeting:
      'नमस्कार! गव असिस्टेंटमध्ये आपलं स्वागत आहे. तुम्हाला कोणत्या योजनेसाठी अर्ज भरायचा आहे — पीएम विद्यालक्ष्मी, पीएम किसान, उज्ज्वला योजना, जन धन योजना, आयुष्मान भारत, की पीएम आवास योजना?',
    homePrompt:
      'कृपया सांगा, तुम्हाला कोणती योजना भरायची आहे — शिक्षणाचं कर्ज, पीएम किसान, उज्ज्वला गॅस, जन धन बँक खातं, आयुष्मान भारत विमा, की पीएम आवास घर योजना?',
    statusPrompt:
      'तुम्ही अर्जाची स्थिती पाहण्याच्या पानावर आहात. कृपया तुमचा ट्रॅकिंग आय डी सांगा.',
    reviewIntro:
      'तुमची सगळी माहिती भरून झाली आहे. कृपया एकदा तपासून घ्या आणि अर्ज जमा करण्यासाठी होय किंवा सबमिट म्हणा.',
    submittedReply:
      'खूप खूप अभिनंदन! तुमचा अर्ज जमा झाला आहे. तुमचा ट्रॅकिंग आय डी {trackingId} आहे. आता तुम्ही पावती प्रिंट करू शकता.',
    slowNotice: 'ठीक आहे, मी आता हळू बोलेन.',
    fastNotice: 'ठीक आहे, मी आता नेहमीच्या वेगाने बोलेन.',
    undoNotice: 'ठीक आहे, मी शेवटची माहिती काढून टाकली आहे.',
    noUndoNotice: 'काढण्यासाठी कोणतीही माहिती नाही.',
    homeNotice: 'आपण मुख्य पानावर परत आलो आहोत.',
    languageSwitched: 'हो नक्कीच, आतापासून मी मराठीत बोलेन.',
    helpReply:
      'तुम्ही योजनेचं नाव सांगू शकता, तुमची माहिती थेट बोलू शकता, किंवा हळू बोला, पुन्हा सांगा आणि मागे जा असं म्हणू शकता.',
  },
  bh: {
    code: 'bh',
    shortCode: 'BH',
    label: 'Bhojpuri',
    nativeLabel: 'भोजपुरी (Bhojpuri)',
    stepNames: [
      'निजी जानकारी',
      'योजना के जानकारी',
      'बैंक आ दस्तावेज़',
      'जाँच आ रसीद',
    ],
    greeting:
      'प्रणाम! गव असिस्टेंट सेवा में राउर स्वागत बा। बतायीं, रउआ कौन योजना के फ़ॉर्म भरे के चाहत बानी — पीएम विद्यालक्ष्मी, पीएम किसान, उज्ज्वला योजना, जन धन योजना, आयुष्मान भारत, या पीएम आवास योजना?',
    homePrompt:
      'बतायीं रउआ कौन सरकारी योजना खातिर आवेदन करे के चाहत बानी — पढ़ाई खातिर लोन, पीएम किसान, उज्ज्वला गैस, जन धन बैंक खाता, आयुष्मान भारत कार्ड, या पीएम आवास योजना?',
    statusPrompt:
      'रउआ आवेदन स्थिति वाला पेज पर बानी। कृपया आपन ट्रैकिंग आईडी बतायीं।',
    reviewIntro:
      'राउर सभे जानकारी भरा गइल बा। कृपया एक बेर स्क्रीन पर देख लीं, आ फ़ॉर्म जमा करे खातिर हँ या सबमिट बोलीं।',
    submittedReply:
      'बहुत बहुत बधाई हो! राउर फ़ॉर्म जमा हो गइल बा। राउर ट्रैकिंग आईडी {trackingId} बा। अब रउआ आपन रसीद प्रिंट कर सकेनी।',
    slowNotice: 'ठीक बा, अब हम तनी धीरे बोलब।',
    fastNotice: 'ठीक बा, अब हम सामान्य रफ्तार से बोलब।',
    undoNotice: 'ठीक बा, हम पिछला भरल जानकारी हटा देनी।',
    noUndoNotice: 'अभी हटावे खातिर कवनो पिछला जानकारी नइखे।',
    homeNotice: 'हम मुख्य पेज पर वापस आ गइल बानी।',
    languageSwitched: 'प्रणाम! अब हम भोजपुरी में बात करब।',
    helpReply:
      'रउआ कवनो योजना के नाम बोल सकेनी, आपन जानकारी सीधे बता सकेनी, या धीरे बोलीं, फिर से बोलीं आ पाछे जाईं कह सकेनी।',
  },
};

export const LANGUAGE_CYCLE = ['en-IN', 'hi-IN', 'mr-IN', 'bh'];

export function normalizeLanguageCode(lang) {
  const raw = (typeof lang === 'string' ? lang : lang?.code || '').trim().toLowerCase();
  if (raw.startsWith('hi')) return 'hi-IN';
  if (raw.startsWith('mr')) return 'mr-IN';
  if (raw.startsWith('bh') || raw.includes('bhojpuri') || raw.includes('भोजपुरी')) return 'bh';
  if (raw.startsWith('en')) return 'en-IN';
  return 'en-IN';
}

export const SCHEMES = [
  {
    id: 'pm_vidyalaxmi',
    prefix: 'PMVL',
    name: 'PM Vidyalaxmi Yojana',
    shortTitle: 'PM Vidyalaxmi',
    category: 'Education Loan & Interest Subsidy',
    department: 'Ministry of Education • Dept. of Higher Education',
    badge: 'Education Loan',
    accentColor: 'blue',
    image: '/images/schemes/pm-vidyalaxmi.png',
    summary:
      'Collateral-free, guarantor-free education loans for meritorious students pursuing higher studies in recognised institutions.',
    benefitHighlight: 'Up to ₹10L–₹20L Loan + 3% Interest Subvention',
    voiceHint: 'Say: "Education loan chahiye"',
    localizedNames: {
      'en-IN': 'PM Vidyalaxmi Education Loan',
      'hi-IN': 'पीएम विद्यालक्ष्मी पढ़ाई का लोन',
      'mr-IN': 'पीएम विद्यालक्ष्मी शैक्षणिक कर्ज योजना',
      bh: 'पीएम विद्यालक्ष्मी योजना',
    },
    translations: {
      en: {
        title: 'PM Vidyalaxmi Yojana',
        category: 'Education Loan',
        description:
          'Collateral-free, guarantor-free education loans for meritorious students pursuing higher studies in recognised institutions.',
        benefit: 'Up to ₹10L–₹20L Loan + 3% Interest Subvention',
        voiceHint: 'Say: "Education loan chahiye"',
      },
      hi: {
        title: 'पीएम विद्यालक्ष्मी योजना',
        category: 'शिक्षा ऋण',
        description:
          'मान्यता प्राप्त संस्थानों में उच्च शिक्षा के लिए मेधावी छात्रों को बिना गारंटी और बिना गिरवी शिक्षा ऋण सहायता।',
        benefit: '₹10 लाख से ₹20 लाख तक ऋण + 3% ब्याज सब्सिडी',
        voiceHint: 'कहें: "पढ़ाई के लिए एजुकेशन लोन चाहिए"',
      },
      mr: {
        title: 'पीएम विद्यालक्ष्मी योजना',
        category: 'शैक्षणिक कर्ज',
        description:
          'मान्यताप्राप्त संस्थांमध्ये उच्च शिक्षणासाठी गुणवंत विद्यार्थ्यांना कोणतीही तारण किंवा हमी न ठेवता शैक्षणिक कर्ज.',
        benefit: '₹10 लाख ते ₹20 लाखांपर्यंत कर्ज + 3% व्याज सवलत',
        voiceHint: 'म्हणा: "शिक्षणासाठी कर्ज हवे आहे"',
      },
      bh: {
        title: 'पीएम विद्यालक्ष्मी योजना',
        category: 'शिक्षा लोन',
        description:
          'उच्च पढ़ाई खातिर बिना गारंटी के शिक्षा लोन आ ब्याज में छूट।',
        benefit: '₹10 लाख से ₹20 लाख तक लोन + 3% ब्याज छूट',
        voiceHint: 'कहीं: "पढ़ाई खातिर लोन चाहीं"',
      },
    },
    steps: [
      {
        stepNumber: 1,
        key: 'personal',
        title: 'Personal Details',
        description: 'Applicant and residential particulars',
        fields: [
          {
            key: 'fullName',
            label: 'Applicant / Student Full Name',
            type: 'text',
            placeholder: 'e.g., Aarav Sharma',
            required: true,
            prompts: {
              'en-IN': 'What is the student or applicant’s full name?',
              'hi-IN': 'छात्र या फ़ॉर्म भरने वाले का पूरा नाम क्या है?',
              'mr-IN': 'विद्यार्थ्याचे किंवा अर्जदाराचे पूर्ण नाव काय आहे?',
              bh: 'विद्यार्थी या आवेदक के पूरा नाम का बा?',
            },
          },
          {
            key: 'parentName',
            label: 'Parent / Guardian Name',
            type: 'text',
            placeholder: 'e.g., Rajesh Sharma',
            required: true,
            prompts: {
              'en-IN': 'What is your parent or guardian’s full name?',
              'hi-IN': 'माता या पिता का पूरा नाम बताइए?',
              'mr-IN': 'तुमच्या पालकांचे पूर्ण नाव काय आहे?',
              bh: 'राउर माता-पिता या अभिभावक के पूरा नाम का बा?',
            },
          },
          {
            key: 'age',
            label: 'Age (Years)',
            type: 'number',
            placeholder: 'e.g., 20',
            required: true,
            prompts: {
              'en-IN': 'How old is the applicant?',
              'hi-IN': 'आपकी उम्र कितने साल है?',
              'mr-IN': 'अर्जदाराचे वय किती वर्षे आहे?',
              bh: 'आवेदक के उमर कतना साल बा?',
            },
          },
          {
            key: 'state',
            label: 'State / Union Territory',
            type: 'text',
            placeholder: 'e.g., Maharashtra',
            required: true,
            prompts: {
              'en-IN': 'Which state are you from?',
              'hi-IN': 'आप किस राज्य में रहते हैं?',
              'mr-IN': 'तुम्ही कोणत्या राज्यातील आहात?',
              bh: 'रउआ कौन राज्य से बानी?',
            },
          },
          {
            key: 'villageOrCity',
            label: 'Village / Town / City',
            type: 'text',
            placeholder: 'e.g., Pune',
            required: true,
            prompts: {
              'en-IN': 'Which village, town, or city do you live in?',
              'hi-IN': 'आप किस गाँव या शहर में रहते हैं?',
              'mr-IN': 'तुम्ही कोणत्या गावात किंवा शहरात राहता?',
              bh: 'रउआ कौन गाँव या शहर में रहेनी?',
            },
          },
        ],
      },
      {
        stepNumber: 2,
        key: 'scheme',
        title: 'Scheme Details',
        description: 'Academic admission and loan requirement details',
        fields: [
          {
            key: 'collegeName',
            label: 'College / Institution Name',
            type: 'text',
            placeholder: 'e.g., NIT Trichy',
            required: true,
            prompts: {
              'en-IN': 'Which college or institution have you got admission to?',
              'hi-IN': 'आपको किस कॉलेज में दाखिला मिला है? कॉलेज का नाम बताइए।',
              'mr-IN': 'तुम्हाला कोणत्या कॉलेजमध्ये किंवा संस्थेत प्रवेश मिळाला आहे?',
              bh: 'रउआ कौन कॉलेज या संस्थान में दाखिला लिहले बानी?',
            },
          },
          {
            key: 'courseName',
            label: 'Course Stream',
            type: 'select',
            options: [
              'Engineering',
              'Medical',
              'Management',
              'Arts & Science',
              'Diploma',
            ],
            required: true,
            prompts: {
              'en-IN':
                'Which course stream are you pursuing — Engineering, Medical, Management, Arts & Science, or Diploma?',
              'hi-IN':
                'आप कौन सा कोर्स कर रहे हैं — इंजीनियरिंग, मेडिकल, मैनेजमेंट, आर्ट्स एंड साइंस, या डिप्लोमा?',
              'mr-IN':
                'तुम्ही कोणता कोर्स करत आहात — इंजिनिअरिंग, मेडिकल, मॅनेजमेंट, आर्ट्स अँड सायन्स, की डिप्लोमा?',
              bh:
                'रउआ कौन कोर्स करत बानी — इंजीनियरिंग, मेडिकल, मैनेजमेंट, आर्ट्स एंड साइंस, कि डिप्लोमा?',
            },
          },
          {
            key: 'annualFamilyIncome',
            label: 'Annual Family Income (₹)',
            type: 'number',
            placeholder: 'e.g., 350000',
            required: true,
            prompts: {
              'en-IN': 'What is your annual family income in rupees?',
              'hi-IN': 'आपके परिवार की सालाना कमाई कितने रुपये है?',
              'mr-IN': 'तुमच्या कुटुंबाचे वार्षिक उत्पन्न किती रुपये आहे?',
              bh: 'राउर परिवार के सालाना आमदनी कतना रुपया बा?',
            },
          },
          {
            key: 'loanAmountRequired',
            label: 'Loan Amount Required (₹)',
            type: 'number',
            placeholder: 'e.g., 500000',
            required: true,
            prompts: {
              'en-IN': 'How much education loan amount do you need in rupees?',
              'hi-IN': 'आपको पढ़ाई के लिए कितने रुपये का लोन चाहिए?',
              'mr-IN': 'तुम्हाला किती रुपयांचे शैक्षणिक कर्ज हवे आहे?',
              bh: 'रउआ कतना रुपया के शिक्षा लोन चाहीं?',
            },
          },
        ],
      },
      {
        stepNumber: 3,
        key: 'bank',
        title: 'Bank & Documents',
        description: 'Disbursement bank details & required checklist',
        fields: [
          {
            key: 'bankName',
            label: 'Bank Name',
            type: 'text',
            placeholder: 'e.g., State Bank of India',
            required: true,
            prompts: {
              'en-IN': 'Which bank is your account in?',
              'hi-IN': 'आपका खाता किस बैंक में है?',
              'mr-IN': 'तुमचं खातं कोणत्या बँकेत आहे?',
              bh: 'राउर खाता कौन बैंक में बा?',
            },
          },
          {
            key: 'accountNumber',
            label: 'Bank Account Number',
            type: 'text',
            placeholder: 'e.g., 30124567890',
            required: true,
            prompts: {
              'en-IN': 'Please tell me your bank account number.',
              'hi-IN': 'कृपया अपना बैंक खाता नंबर बताइए।',
              'mr-IN': 'कृपया तुमचा बँक खाते क्रमांक सांगा.',
              bh: 'कृपया आपन बैंक खाता नंबर बतायीं।',
            },
          },
          {
            key: 'ifscCode',
            label: 'IFSC Code',
            type: 'text',
            placeholder: 'e.g., SBIN0001234',
            required: true,
            prompts: {
              'en-IN': 'What is your bank branch IFSC code?',
              'hi-IN': 'आपके बैंक की ब्रांच का आई एफ एस सी कोड क्या है?',
              'mr-IN': 'तुमच्या बँक शाखेचा आय एफ एस सी कोड काय आहे?',
              bh: 'राउर बैंक शाखा के आई एफ एस सी कोड का बा?',
            },
          },
        ],
      },
    ],
    requiredDocuments: [
      'Aadhaar Card',
      'Family Income Certificate',
      'College Admission Letter',
      'Previous Marksheet',
      'Bank Passbook',
    ],
  },
  {
    id: 'pm_kisan',
    prefix: 'PMKS',
    name: 'PM-KISAN Samman Nidhi',
    shortTitle: 'PM-KISAN',
    category: 'Farmer Income Support Subsidy',
    department: 'Ministry of Agriculture & Farmers Welfare',
    badge: 'Farmer Support',
    accentColor: 'emerald',
    image: '/images/schemes/pm-kisan.png',
    summary:
      'Direct income support of ₹6,000 per year in three equal installments transferred directly into eligible farmer families’ bank accounts.',
    benefitHighlight: '₹6,000 / Year Direct Benefit Transfer (DBT)',
    voiceHint: 'Say: "Kisan yojana bharna hai"',
    localizedNames: {
      'en-IN': 'PM-KISAN Farmer Income Support',
      'hi-IN': 'पीएम किसान सम्मान निधि',
      'mr-IN': 'पीएम-किसान सन्मान निधी योजना',
      bh: 'पीएम-किसान सम्मान निधि',
    },
    translations: {
      en: {
        title: 'PM-KISAN Samman Nidhi',
        category: 'Farmer Support',
        description:
          'Direct income support of ₹6,000 per year in three equal installments transferred directly into eligible farmer families’ bank accounts.',
        benefit: '₹6,000 / Year Direct Benefit Transfer (DBT)',
        voiceHint: 'Say: "Kisan yojana bharna hai"',
      },
      hi: {
        title: 'पीएम-किसान सम्मान निधि',
        category: 'किसान सहायता',
        description:
          'पात्र किसान परिवारों के बैंक खातों में तीन समान किस्तों में प्रति वर्ष ₹6,000 की सीधी आर्थिक सहायता।',
        benefit: '₹6,000 प्रति वर्ष सीधा बैंक खाता हस्तांतरण',
        voiceHint: 'कहें: "किसान सम्मान निधि का फ़ॉर्म भरना है"',
      },
      mr: {
        title: 'पीएम-किसान सन्मान निधी',
        category: 'शेतकरी सहाय्य',
        description:
          'पात्र शेतकरी कुटुंबांच्या बँक खात्यात तीन समान हप्त्यांमध्ये दरवर्षी ₹6,000 ची थेट आर्थिक मदत.',
        benefit: '₹6,000 प्रति वर्ष थेट बँक खात्यात लाभ',
        voiceHint: 'म्हणा: "किसान सन्मान निधी अर्ज भरायचा आहे"',
      },
      bh: {
        title: 'पीएम-किसान सम्मान निधि',
        category: 'किसान सहायता',
        description:
          'पात्र किसान परिवारन खातिर साल में ₹6,000 तीन किस्त में सीधा बैंक खाता में।',
        benefit: '₹6,000 / साल सीधा बैंक खाता में (DBT)',
        voiceHint: 'कहीं: "किसान सम्मान निधि खातिर आवेदन करे के बा"',
      },
    },
    steps: [
      {
        stepNumber: 1,
        key: 'personal',
        title: 'Personal Details',
        description: 'Farmer identity and contact particulars',
        fields: [
          {
            key: 'fullName',
            label: 'Farmer Full Name',
            type: 'text',
            placeholder: 'e.g., Ramesh Patil',
            required: true,
            prompts: {
              'en-IN': 'What is the farmer’s full name?',
              'hi-IN': 'किसान का पूरा नाम क्या है?',
              'mr-IN': 'शेतकऱ्याचे पूर्ण नाव काय आहे?',
              bh: 'किसान के पूरा नाम का बा?',
            },
          },
          {
            key: 'age',
            label: 'Age (Years)',
            type: 'number',
            placeholder: 'e.g., 46',
            required: true,
            prompts: {
              'en-IN': 'What is your age in years?',
              'hi-IN': 'आपकी उम्र कितने साल है?',
              'mr-IN': 'तुमचं वय किती वर्षे आहे?',
              bh: 'राउर उमर कतना साल बा?',
            },
          },
          {
            key: 'state',
            label: 'State / Union Territory',
            type: 'text',
            placeholder: 'e.g., Maharashtra',
            required: true,
            prompts: {
              'en-IN': 'Which state is your farm located in?',
              'hi-IN': 'आपकी खेती किस राज्य में है?',
              'mr-IN': 'तुमची शेती कोणत्या राज्यात आहे?',
              bh: 'राउर खेती के जमीन कौन राज्य में बा?',
            },
          },
          {
            key: 'villageOrCity',
            label: 'Village / Town / City',
            type: 'text',
            placeholder: 'e.g., Baramati',
            required: true,
            prompts: {
              'en-IN': 'Which village or town do you live in?',
              'hi-IN': 'आपके गाँव या शहर का नाम बताइए?',
              'mr-IN': 'तुमच्या गावाचे किंवा शहराचे नाव काय आहे?',
              bh: 'राउर गाँव या शहर के नाम का बा?',
            },
          },
          {
            key: 'mobileNumber',
            label: 'Mobile Number',
            type: 'tel',
            placeholder: 'e.g., 9876543210',
            required: true,
            prompts: {
              'en-IN': 'What is your 10-digit mobile number?',
              'hi-IN': 'आपका दस अंकों का मोबाइल नंबर बताइए?',
              'mr-IN': 'तुमचा दहा अंकी मोबाईल नंबर सांगा?',
              bh: 'राउर दस अंक के मोबाइल नंबर का बा?',
            },
          },
        ],
      },
      {
        stepNumber: 2,
        key: 'scheme',
        title: 'Scheme Details',
        description: 'Cultivable landholding and crop particulars',
        fields: [
          {
            key: 'landAreaAcres',
            label: 'Land Area (Acres)',
            type: 'number',
            placeholder: 'e.g., 2.5',
            required: true,
            prompts: {
              'en-IN': 'How many acres of agricultural land do you own?',
              'hi-IN': 'आपके पास कितने एकड़ खेती की ज़मीन है?',
              'mr-IN': 'तुमच्याकडे किती एकर शेतजमीन आहे?',
              bh: 'रउआ पास कतना एकड़ खेती के जमीन बा?',
            },
          },
          {
            key: 'cropType',
            label: 'Primary Crop Type',
            type: 'select',
            options: ['Wheat', 'Rice', 'Cotton', 'Sugarcane', 'Vegetables'],
            required: true,
            prompts: {
              'en-IN':
                'Which main crop do you grow — Wheat, Rice, Cotton, Sugarcane, or Vegetables?',
              'hi-IN':
                'आप मुख्य रूप से कौन सी फसल उगाते हैं — गेहूँ, चावल, कपास, गन्ना, या सब्ज़ी?',
              'mr-IN':
                'तुम्ही मुख्यतः कोणते पीक घेता — गहू, भात, कापूस, ऊस, की भाजीपाला?',
              bh:
                'रउआ मुख्य रूप से कौन फसल उगावेनी — गेहूँ, धान, कपास, ऊख, कि सब्जी?',
            },
          },
          {
            key: 'khasraNumber',
            label: 'Land Record / 7/12 / Khasra Number',
            type: 'text',
            placeholder: 'e.g., 142/2A',
            required: true,
            prompts: {
              'en-IN': 'What is your Land Record, Khasra, or 7/12 number?',
              'hi-IN': 'आपका खसरा नंबर या ज़मीन का खाता नंबर बताइए?',
              'mr-IN': 'तुमचा सातबारा (7/12) किंवा गट क्रमांक काय आहे?',
              bh: 'राउर जमीन के खाता या खसरा नंबर का बा?',
            },
          },
        ],
      },
      {
        stepNumber: 3,
        key: 'bank',
        title: 'Bank & Documents',
        description: 'Aadhaar-seeded bank account for DBT credit',
        fields: [
          {
            key: 'bankName',
            label: 'Bank Name',
            type: 'text',
            placeholder: 'e.g., State Bank of India',
            required: true,
            prompts: {
              'en-IN': 'Which bank is your DBT-linked account in?',
              'hi-IN': 'आपका खाता किस बैंक में है?',
              'mr-IN': 'तुमचं खातं कोणत्या बँकेत आहे?',
              bh: 'राउर खाता कौन बैंक में बा?',
            },
          },
          {
            key: 'accountNumber',
            label: 'Bank Account Number',
            type: 'text',
            placeholder: 'e.g., 30456789123',
            required: true,
            prompts: {
              'en-IN': 'Please tell me your bank account number.',
              'hi-IN': 'कृपया अपना बैंक खाता नंबर बताइए।',
              'mr-IN': 'कृपया तुमचा बँक खाते क्रमांक सांगा.',
              bh: 'कृपया आपन बैंक खाता नंबर बतायीं।',
            },
          },
          {
            key: 'aadhaarLast4',
            label: 'Aadhaar Number (Last 4 Digits)',
            type: 'text',
            placeholder: 'e.g., 4821',
            required: true,
            prompts: {
              'en-IN': 'What are the last 4 digits of your Aadhaar card?',
              'hi-IN': 'आपके आधार कार्ड के आखिरी चार अंक बताइए?',
              'mr-IN': 'तुमच्या आधार कार्डचे शेवटचे ४ अंक काय आहेत?',
              bh: 'राउर आधार कार्ड के आखिरी चार अंक का बा?',
            },
          },
        ],
      },
    ],
    requiredDocuments: [
      'Aadhaar Card',
      'Land Ownership Record (7/12 or Khatauni)',
      'Bank Passbook linked to Aadhaar',
    ],
  },
  {
    id: 'pm_ujjwala',
    prefix: 'PMUJ',
    name: 'PM Ujjwala Yojana',
    shortTitle: 'PM Ujjwala LPG',
    category: 'Clean Cooking Fuel LPG Subsidy',
    department: 'Ministry of Petroleum & Natural Gas',
    badge: 'LPG Subsidy',
    accentColor: 'amber',
    image: '/images/schemes/pm-ujjwala.png',
    summary:
      'Deposit-free LPG connection with free first refill and stove support for eligible households.',
    benefitHighlight: 'Free LPG Connection + Targeted Cylinder Subsidy',
    voiceHint: 'Say: "Gas cylinder subsidy chahiye"',
    localizedNames: {
      'en-IN': 'PM Ujjwala LPG Subsidy',
      'hi-IN': 'उज्ज्वला योजना गैस कनेक्शन',
      'mr-IN': 'पीएम उज्ज्वला गॅस सबसिडी योजना',
      bh: 'पीएम उज्ज्वला योजना',
    },
    translations: {
      en: {
        title: 'PM Ujjwala Yojana',
        category: 'LPG Subsidy',
        description:
          'Deposit-free LPG connection with free first refill and stove support for eligible households.',
        benefit: 'Free LPG Connection + Targeted Cylinder Subsidy',
        voiceHint: 'Say: "Gas cylinder subsidy chahiye"',
      },
      hi: {
        title: 'पीएम उज्ज्वला योजना',
        category: 'एलपीजी सब्सिडी',
        description:
          'पात्र परिवारों को बिना किसी जमा राशि के मुफ्त एलपीजी गैस कनेक्शन, पहला रिफिल और चूल्हा सहायता।',
        benefit: 'मुफ्त एलपीजी कनेक्शन + सिलेंडर सब्सिडी',
        voiceHint: 'कहें: "गैस सिलेंडर सब्सिडी चाहिए"',
      },
      mr: {
        title: 'पीएम उज्ज्वला योजना',
        category: 'एलपीजी अनुदान',
        description:
          'पात्र कुटुंबांसाठी ठेव रकमेविना मोफत एलपीजी गॅस जोडणी, पहिला मोफत सिलेंडर आणि शेगडी सहाय्य.',
        benefit: 'मोफत एलपीजी जोडणी + सिलेंडर अनुदान',
        voiceHint: 'म्हणा: "गॅस सिलेंडर सबसिडी हवी आहे"',
      },
      bh: {
        title: 'पीएम उज्ज्वला योजना',
        category: 'एलपीजी सब्सिडी',
        description:
          'पात्र परिवारन खातिर मुफ्त गैस कनेक्शन, पहिला सिलेंडर आ चूल्हा सहायता।',
        benefit: 'मुफ्त एलपीजी कनेक्शन + सिलेंडर सब्सिडी',
        voiceHint: 'कहीं: "गैस सिलेंडर कनेक्शन चाहीं"',
      },
    },
    steps: [
      {
        stepNumber: 1,
        key: 'personal',
        title: 'Personal Details',
        description: 'Applicant household & contact particulars',
        fields: [
          {
            key: 'fullName',
            label: 'Applicant Full Name',
            type: 'text',
            placeholder: 'e.g., Sunita Devi',
            required: true,
            prompts: {
              'en-IN': 'What is the applicant’s full name?',
              'hi-IN': 'जिनके नाम पर गैस कनेक्शन लेना है, उनका पूरा नाम बताइए?',
              'mr-IN': 'तुमचं पूर्ण नाव सांगा?',
              bh: 'आवेदक के पूरा नाम का बा?',
            },
          },
          {
            key: 'age',
            label: 'Age (Years)',
            type: 'number',
            placeholder: 'e.g., 38',
            required: true,
            prompts: {
              'en-IN': 'What is your age in years?',
              'hi-IN': 'आपकी उम्र कितने साल है?',
              'mr-IN': 'तुमचं वय किती वर्षे आहे?',
              bh: 'राउर उमर कतना साल बा?',
            },
          },
          {
            key: 'state',
            label: 'State / Union Territory',
            type: 'text',
            placeholder: 'e.g., Bihar',
            required: true,
            prompts: {
              'en-IN': 'Which state do you live in?',
              'hi-IN': 'आप किस राज्य में रहते हैं?',
              'mr-IN': 'तुम्ही कोणत्या राज्यात राहता?',
              bh: 'रउआ कौन राज्य में रहेनी?',
            },
          },
          {
            key: 'villageOrCity',
            label: 'Village / Town / City',
            type: 'text',
            placeholder: 'e.g., Gaya',
            required: true,
            prompts: {
              'en-IN': 'Which village, town, or city are you from?',
              'hi-IN': 'आप किस गाँव या शहर से हैं?',
              'mr-IN': 'तुम्ही कोणत्या गावातून किंवा शहरातून आहात?',
              bh: 'रउआ कौन गाँव या शहर से बानी?',
            },
          },
          {
            key: 'mobileNumber',
            label: 'Mobile Number',
            type: 'tel',
            placeholder: 'e.g., 9811223344',
            required: true,
            prompts: {
              'en-IN': 'What is your 10-digit mobile number?',
              'hi-IN': 'आपका दस अंकों का मोबाइल नंबर बताइए?',
              'mr-IN': 'तुमचा दहा अंकी मोबाईल नंबर सांगा?',
              bh: 'राउर दस अंक के मोबाइल नंबर का बा?',
            },
          },
        ],
      },
      {
        stepNumber: 2,
        key: 'scheme',
        title: 'Scheme Details',
        description: 'LPG distributor preference & household card category',
        fields: [
          {
            key: 'gasDistributor',
            label: 'Gas Distributor',
            type: 'select',
            options: ['Indane', 'Bharat Gas', 'HP Gas'],
            required: true,
            prompts: {
              'en-IN':
                'Which gas company do you prefer — Indane, Bharat Gas, or HP Gas?',
              'hi-IN':
                'आपको किस कंपनी का गैस सिलेंडर चाहिए — इंडेन, भारत गैस, या एच पी गैस?',
              'mr-IN':
                'तुम्हाला कोणती गॅस कंपनी हवी आहे — इंडेन, भारत गॅस, की एचपी गॅस?',
              bh:
                'रउआ कौन गैस कंपनी चुने के चाहत बानी — इंडेन, भारत गैस, कि एचपी गैस?',
            },
          },
          {
            key: 'rationCardType',
            label: 'Ration Card Type',
            type: 'select',
            options: ['BPL', 'Antyodaya', 'Priority Household'],
            required: true,
            prompts: {
              'en-IN':
                'What type of ration card do you have — BPL, Antyodaya, or Priority Household?',
              'hi-IN':
                'आपके पास कौन सा राशन कार्ड है — बी पी एल कार्ड, अंत्योदय कार्ड, या प्रायोरिटी कार्ड?',
              'mr-IN':
                'तुमच्याकडे कोणतं रेशन कार्ड आहे — बी पी एल, अंत्योदय, की प्राधान्य कुटुंब?',
              bh:
                'राउर पास कौन राशन कार्ड बा — बी पी एल, अंत्योदय, कि प्राथमिकता वाला परिवार कार्ड?',
            },
          },
          {
            key: 'familyMembersCount',
            label: 'Family Members Count',
            type: 'number',
            placeholder: 'e.g., 5',
            required: true,
            prompts: {
              'en-IN': 'How many family members live in your household?',
              'hi-IN': 'आपके परिवार में कुल कितने लोग हैं?',
              'mr-IN': 'तुमच्या कुटुंबात एकूण किती सदस्य आहेत?',
              bh: 'राउर परिवार में कुल कतना लोग बाड़न?',
            },
          },
        ],
      },
      {
        stepNumber: 3,
        key: 'bank',
        title: 'Bank & Documents',
        description: 'Subsidy bank account & nominee particulars',
        fields: [
          {
            key: 'bankName',
            label: 'Bank Name',
            type: 'text',
            placeholder: 'e.g., Bank of Baroda',
            required: true,
            prompts: {
              'en-IN': 'Which bank is your account in for LPG subsidy?',
              'hi-IN': 'सब्सिडी के लिए आपका बैंक खाता किस बैंक में है?',
              'mr-IN': 'सबसिडीसाठी तुमचं खातं कोणत्या बँकेत आहे?',
              bh: 'सब्सिडी खातिर राउर खाता कौन बैंक में बा?',
            },
          },
          {
            key: 'accountNumber',
            label: 'Bank Account Number',
            type: 'text',
            placeholder: 'e.g., 21098765432',
            required: true,
            prompts: {
              'en-IN': 'Please tell me your bank account number.',
              'hi-IN': 'कृपया अपना बैंक खाता नंबर बताइए।',
              'mr-IN': 'कृपया तुमचा बँक खाते क्रमांक सांगा.',
              bh: 'कृपया आपन बैंक खाता नंबर बतायीं।',
            },
          },
          {
            key: 'nomineeName',
            label: 'Nominee Name',
            type: 'text',
            placeholder: 'e.g., Rajesh Kumar',
            required: true,
            prompts: {
              'en-IN': 'Who would you like to name as your nominee?',
              'hi-IN': 'आप किसका नाम नॉमिनी बनाना चाहते हैं? उनका नाम बताइए।',
              'mr-IN': 'तुम्ही नॉमिनी म्हणून कोणाचे नाव देऊ इच्छिता?',
              bh: 'रउआ नॉमिनी में केकर नाम जोड़े के चाहत बानी?',
            },
          },
        ],
      },
    ],
    requiredDocuments: [
      'Aadhaar Card',
      'BPL Ration Card',
      'Address Proof',
      'Bank Passbook',
      'Passport Photo',
    ],
  },
  {
    id: 'pm_jandhan',
    prefix: 'PMJD',
    name: 'PM Jan Dhan Yojana',
    shortTitle: 'PM Jan Dhan',
    category: 'Basic Banking & Financial Inclusion',
    department: 'Ministry of Finance • Dept. of Financial Services',
    badge: 'Basic Banking',
    accentColor: 'indigo',
    image: '/images/schemes/pm-jan-dhan.png',
    summary:
      'Zero-balance basic savings bank account with free RuPay debit card and accidental cover.',
    benefitHighlight: 'Zero-Balance Savings Account + Free RuPay Debit Card',
    voiceHint: 'Say: "Bank khata kholna hai"',
    localizedNames: {
      'en-IN': 'PM Jan Dhan Yojana (Basic Banking)',
      'hi-IN': 'जन धन योजना बैंक खाता',
      'mr-IN': 'पीएम जन धन योजना (बँक खाते)',
      bh: 'पीएम जन धन योजना',
    },
    translations: {
      en: {
        title: 'PM Jan Dhan Yojana',
        category: 'Basic Banking',
        description:
          'Zero-balance basic savings bank account with free RuPay debit card and accidental cover.',
        benefit: 'Zero-Balance Savings Account + Free RuPay Debit Card',
        voiceHint: 'Say: "Bank khata kholna hai"',
      },
      hi: {
        title: 'पीएम जन धन योजना',
        category: 'बैंकिंग सेवा',
        description:
          'बिना न्यूनतम शेष राशि के बुनियादी बचत बैंक खाता, मुफ्त रुपे डेबिट कार्ड और दुर्घटना बीमा सुरक्षा।',
        benefit: 'जीरो-बैलेंस बचत खाता + मुफ्त रुपे डेबिट कार्ड',
        voiceHint: 'कहें: "जन धन बैंक खाता खोलना है"',
      },
      mr: {
        title: 'पीएम जन धन योजना',
        category: 'मूलभूत बँकिंग',
        description:
          'किमान शिल्लक अटीशिवाय बचत बँक खाते, मोफत रुपे डेबिट कार्ड आणि अपघात विमा संरक्षण.',
        benefit: 'शून्य-शिल्लक बचत खाते + मोफत रुपे डेबिट कार्ड',
        voiceHint: 'म्हणा: "जन धन बँक खाते उघडायचे आहे"',
      },
      bh: {
        title: 'पीएम जन धन योजना',
        category: 'बैंकिंग सेवा',
        description:
          'बिना न्यूनतम बैलेंस के बैंक खाता, रुपे डेबिट कार्ड आ दुर्घटना बीमा सुविधा।',
        benefit: 'जीरो बैलेंस खाता + ₹2 लाख बीमा सुरक्षा',
        voiceHint: 'कहीं: "जीरो बैलेंस बैंक खाता खोले के बा"',
      },
    },
    steps: [
      {
        stepNumber: 1,
        key: 'personal',
        title: 'Personal Details',
        description: 'Account holder identity & contact particulars',
        fields: [
          {
            key: 'fullName',
            label: 'Applicant Full Name',
            type: 'text',
            placeholder: 'e.g., Meena Kumari',
            required: true,
            prompts: {
              'en-IN': 'What is the applicant’s full name?',
              'hi-IN': 'खाता खुलवाने वाले का पूरा नाम बताइए?',
              'mr-IN': 'तुमचं पूर्ण नाव सांगा?',
              bh: 'आवेदक के पूरा नाम का बा?',
            },
          },
          {
            key: 'age',
            label: 'Age (Years)',
            type: 'number',
            placeholder: 'e.g., 35',
            required: true,
            prompts: {
              'en-IN': 'What is your age in years?',
              'hi-IN': 'आपकी उम्र कितने साल है?',
              'mr-IN': 'तुमचं वय किती वर्षे आहे?',
              bh: 'राउर उमर कतना साल बा?',
            },
          },
          {
            key: 'state',
            label: 'State / Union Territory',
            type: 'text',
            placeholder: 'e.g., Uttar Pradesh',
            required: true,
            prompts: {
              'en-IN': 'Which state do you live in?',
              'hi-IN': 'आप किस राज्य में रहते हैं?',
              'mr-IN': 'तुम्ही कोणत्या राज्यात राहता?',
              bh: 'रउआ कौन राज्य में रहेनी?',
            },
          },
          {
            key: 'villageOrCity',
            label: 'Village / Town / City',
            type: 'text',
            placeholder: 'e.g., Lucknow',
            required: true,
            prompts: {
              'en-IN': 'Which village, town, or city are you from?',
              'hi-IN': 'आप किस गाँव या शहर से हैं?',
              'mr-IN': 'तुम्ही कोणत्या गावातून किंवा शहरातून आहात?',
              bh: 'रउआ कौन गाँव या शहर से बानी?',
            },
          },
          {
            key: 'mobileNumber',
            label: 'Mobile Number',
            type: 'tel',
            placeholder: 'e.g., 9876501234',
            required: true,
            prompts: {
              'en-IN': 'What is your 10-digit mobile number?',
              'hi-IN': 'आपका दस अंकों का मोबाइल नंबर बताइए?',
              'mr-IN': 'तुमचा दहा अंकी मोबाईल नंबर सांगा?',
              bh: 'राउर दस अंक के मोबाइल नंबर का बा?',
            },
          },
        ],
      },
      {
        stepNumber: 2,
        key: 'scheme',
        title: 'Scheme Details',
        description: 'Occupation, preferred bank & RuPay card option',
        fields: [
          {
            key: 'occupation',
            label: 'Occupation',
            type: 'select',
            options: [
              'Daily Wage Worker',
              'Farmer',
              'Homemaker',
              'Self-Employed',
              'Student',
              'Senior Citizen',
            ],
            required: true,
            prompts: {
              'en-IN':
                'What is your occupation — Daily Wage Worker, Farmer, Homemaker, Self-Employed, Student, or Senior Citizen?',
              'hi-IN':
                'आप क्या काम करते हैं — दिहाड़ी मज़दूर, किसान, गृहिणी, अपना काम, छात्र, या वरिष्ठ नागरिक?',
              'mr-IN':
                'तुमचा व्यवसाय काय आहे — रोजंदारी कामगार, शेतकरी, गृहिणी, स्वयंरोजगार, विद्यार्थी, की ज्येष्ठ नागरिक?',
              bh:
                'राउर काम का बा — दिहाड़ी मजदूरी, खेती, गृहिणी, स्वरोजगार, विद्यार्थी, कि वरिष्ठ नागरिक?',
            },
          },
          {
            key: 'preferredBank',
            label: 'Preferred Bank',
            type: 'select',
            options: [
              'State Bank of India',
              'Bank of Baroda',
              'Punjab National Bank',
              'Union Bank of India',
              'India Post Payments Bank',
            ],
            required: true,
            prompts: {
              'en-IN':
                'Which bank do you prefer — State Bank of India, Bank of Baroda, Punjab National Bank, Union Bank of India, or India Post Payments Bank?',
              'hi-IN':
                'आप किस बैंक में खाता खुलवाना चाहते हैं — स्टेट बैंक ऑफ इंडिया, बैंक ऑफ बड़ौदा, पंजाब नेशनल बैंक, यूनियन बैंक, या इंडिया पोस्ट पेमेंट्स बैंक?',
              'mr-IN':
                'तुम्हाला कोणत्या बँकेत खातं उघडायचं आहे — स्टेट बँक ऑफ इंडिया, बँक ऑफ बडोदा, पंजाब नॅशनल बँक, युनियन बँक, की इंडिया पोस्ट पेमेंट्स बँक?',
              bh:
                'कौन बैंक में खाता खोले के चाहत बानी — स्टेट बैंक ऑफ इंडिया, बैंक ऑफ बड़ौदा, पंजाब नेशनल बैंक, यूनियन बैंक, कि इंडिया पोस्ट पेमेंट्स बैंक?',
            },
          },
          {
            key: 'rupayCardRequired',
            label: 'RuPay Debit Card Required',
            type: 'select',
            options: ['Yes', 'No'],
            required: true,
            prompts: {
              'en-IN': 'Would you like a free RuPay debit card — Yes or No?',
              'hi-IN': 'क्या आपको मुफ़्त रुपे डेबिट कार्ड चाहिए — हाँ या नहीं?',
              'mr-IN': 'तुम्हाला मोफत रुपे डेबिट कार्ड हवं आहे का — होय की नाही?',
              bh: 'का रउआ के मुफ्त रुपे डेबिट कार्ड चाहीं — हँ कि ना?',
            },
          },
        ],
      },
      {
        stepNumber: 3,
        key: 'bank',
        title: 'Bank & Documents',
        description: 'Nominee details & Aadhaar KYC verification',
        fields: [
          {
            key: 'nomineeName',
            label: 'Nominee Name',
            type: 'text',
            placeholder: 'e.g., Suresh Kumar',
            required: true,
            prompts: {
              'en-IN': 'Who would you like to name as your account nominee?',
              'hi-IN': 'आप खाते का नॉमिनी किसे बनाना चाहते हैं? उनका नाम बताइए।',
              'mr-IN': 'तुम्ही खात्याच्या नॉमिनीसाठी कोणाचे नाव देऊ इच्छिता?',
              bh: 'बैंक खाता के नॉमिनी में केकर नाम जोड़े के बा?',
            },
          },
          {
            key: 'nomineeRelation',
            label: 'Nominee Relationship',
            type: 'select',
            options: ['Spouse', 'Son', 'Daughter', 'Father', 'Mother'],
            required: true,
            prompts: {
              'en-IN':
                'What is your relationship with the nominee — Spouse, Son, Daughter, Father, or Mother?',
              'hi-IN':
                'नॉमिनी से आपका क्या रिश्ता है — जीवनसाथी, बेटा, बेटी, पिता, या माता?',
              'mr-IN':
                'नॉमिनीशी तुमचे नाते काय आहे — पती/पत्नी, मुलगा, मुलगी, वडील, की आई?',
              bh:
                'नॉमिनी से राउर का रिश्ता बा — जीवनसाथी, बेटा, बेटी, बाबूजी, कि महतारी?',
            },
          },
          {
            key: 'aadhaarLast4',
            label: 'Aadhaar Number (Last 4 Digits)',
            type: 'text',
            placeholder: 'e.g., 4821',
            required: true,
            prompts: {
              'en-IN': 'What are the last 4 digits of your Aadhaar card?',
              'hi-IN': 'आपके आधार कार्ड के आखिरी चार अंक बताइए?',
              'mr-IN': 'तुमच्या आधार कार्डचे शेवटचे ४ अंक काय आहेत?',
              bh: 'राउर आधार कार्ड के आखिरी चार अंक का बा?',
            },
          },
        ],
      },
    ],
    requiredDocuments: [
      'Aadhaar Card (or Voter ID)',
      'Passport-size Photograph',
      'Local Address Proof (if different from Aadhaar)',
    ],
  },
  {
    id: 'ayushman_bharat',
    prefix: 'PMJY',
    name: 'Ayushman Bharat — PM-JAY',
    shortTitle: 'Ayushman Bharat PM-JAY',
    category: 'Government Health Insurance',
    department: 'Ministry of Health & Family Welfare • NHA',
    badge: 'Health Insurance',
    accentColor: 'rose',
    image: '/images/schemes/ayushman-bharat.png',
    summary:
      'Up to ₹5 lakh/year cashless health insurance (including universal coverage for senior citizens aged 70+).',
    benefitHighlight: '₹5 Lakh / Year Cashless Hospital Cover (70+ Included)',
    voiceHint: 'Say: "Health insurance chahiye"',
    localizedNames: {
      'en-IN': 'Ayushman Bharat — PM-JAY Health Insurance',
      'hi-IN': 'आयुष्मान भारत स्वास्थ्य बीमा',
      'mr-IN': 'आयुष्मान भारत आरोग्य विमा योजना',
      bh: 'आयुष्मान भारत (पीएम-जेएवाई)',
    },
    translations: {
      en: {
        title: 'Ayushman Bharat — PM-JAY',
        category: 'Health Insurance',
        description:
          'Up to ₹5 lakh/year cashless health insurance (including universal coverage for senior citizens aged 70+).',
        benefit: '₹5 Lakh / Year Cashless Hospital Cover (70+ Included)',
        voiceHint: 'Say: "Health insurance chahiye"',
      },
      hi: {
        title: 'आयुष्मान भारत — पीएम-जय',
        category: 'स्वास्थ्य बीमा',
        description:
          '70 वर्ष से अधिक आयु के वरिष्ठ नागरिकों सहित पात्र परिवारों के लिए प्रति वर्ष ₹5 लाख तक का कैशलेस इलाज।',
        benefit: '₹5 लाख प्रति वर्ष कैशलेस अस्पताल बीमा (70+ शामिल)',
        voiceHint: 'कहें: "आयुष्मान स्वास्थ्य बीमा कार्ड बनाना है"',
      },
      mr: {
        title: 'आयुष्मान भारत — पीएम-जय',
        category: 'आरोग्य विमा',
        description:
          '70 वर्षांवरील ज्येष्ठ नागरिकांसह पात्र कुटुंबांसाठी दरवर्षी ₹5 लाखांपर्यंत कॅशलेस रुग्णालय उपचार विमा.',
        benefit: '₹5 लाख प्रति वर्ष कॅशलेस आरोग्य विमा (70+ समाविष्ट)',
        voiceHint: 'म्हणा: "आयुष्मान आरोग्य विमा कार्ड काढायचे आहे"',
      },
      bh: {
        title: 'आयुष्मान भारत (पीएम-जेएवाई)',
        category: 'स्वास्थ्य बीमा',
        description:
          'परिवार खातिर हर साल ₹5 लाख तक मुफ्त इलाज कवर (70+ बुजुर्ग भी शामिल)।',
        benefit: '₹5 लाख / साल मुफ्त इलाज + 70+ बुजुर्ग कवर',
        voiceHint: 'कहीं: "आयुष्मान हेल्थ कार्ड बनवावे के बा"',
      },
    },
    steps: [
      {
        stepNumber: 1,
        key: 'personal',
        title: 'Personal Details',
        description: 'Beneficiary identity & residential contact particulars',
        fields: [
          {
            key: 'fullName',
            label: 'Beneficiary Full Name',
            type: 'text',
            placeholder: 'e.g., Harish Chandra Verma',
            required: true,
            prompts: {
              'en-IN': 'What is the beneficiary’s full name?',
              'hi-IN': 'जिनके लिए आयुष्मान कार्ड बनाना है, उनका पूरा नाम बताइए?',
              'mr-IN': 'लाभार्थ्याचे पूर्ण नाव काय आहे?',
              bh: 'लाभार्थी के पूरा नाम का बा?',
            },
          },
          {
            key: 'age',
            label: 'Age (Years)',
            type: 'number',
            placeholder: 'e.g., 72',
            required: true,
            prompts: {
              'en-IN': 'What is the beneficiary’s age in years?',
              'hi-IN': 'उनकी उम्र कितने साल है?',
              'mr-IN': 'लाभार्थ्याचे वय किती वर्षे आहे?',
              bh: 'लाभार्थी के उमर कतना साल बा?',
            },
          },
          {
            key: 'state',
            label: 'State / Union Territory',
            type: 'text',
            placeholder: 'e.g., Madhya Pradesh',
            required: true,
            prompts: {
              'en-IN': 'Which state do you reside in?',
              'hi-IN': 'आप किस राज्य में रहते हैं?',
              'mr-IN': 'तुम्ही कोणत्या राज्यात राहता?',
              bh: 'रउआ कौन राज्य में रहेनी?',
            },
          },
          {
            key: 'villageOrCity',
            label: 'Village / Town / City',
            type: 'text',
            placeholder: 'e.g., Bhopal',
            required: true,
            prompts: {
              'en-IN': 'Which village, town, or city are you from?',
              'hi-IN': 'आप किस गाँव या शहर में रहते हैं?',
              'mr-IN': 'तुम्ही कोणत्या गावात किंवा शहरात राहता?',
              bh: 'रउआ कौन गाँव या शहर में रहेनी?',
            },
          },
          {
            key: 'mobileNumber',
            label: 'Mobile Number',
            type: 'tel',
            placeholder: 'e.g., 9826012345',
            required: true,
            prompts: {
              'en-IN': 'What is your active 10-digit mobile number?',
              'hi-IN': 'आपका चालू दस अंकों का मोबाइल नंबर बताइए?',
              'mr-IN': 'तुमचा चालू १० अंकी मोबाईल नंबर काय आहे?',
              bh: 'राउर चालू 10 अंक के मोबाइल नंबर का बा?',
            },
          },
        ],
      },
      {
        stepNumber: 2,
        key: 'scheme',
        title: 'Scheme Details',
        description: 'Eligibility category & family card details',
        fields: [
          {
            key: 'eligibilityCategory',
            label: 'Eligibility Category',
            type: 'select',
            options: [
              'Senior Citizen 70+',
              'BPL Family',
              'Rural Household',
              'Urban Informal Worker',
            ],
            required: true,
            prompts: {
              'en-IN':
                'Which eligibility category applies — Senior Citizen 70+, BPL Family, Rural Household, or Urban Informal Worker?',
              'hi-IN':
                'आप किस श्रेणी में आते हैं — सत्तर साल से ऊपर वरिष्ठ नागरिक, बी पी एल परिवार, गाँव का परिवार, या शहरी कामगार?',
              'mr-IN':
                'तुमची पात्रता श्रेणी कोणती आहे — सत्तर वर्षांवरील ज्येष्ठ नागरिक, बी पी एल कुटुंब, ग्रामीण कुटुंब, की शहरी कामगार?',
              bh:
                'राउर पात्रता श्रेणी कौन बा — सत्तर साल से ऊपर वरिष्ठ नागरिक, बी पी एल परिवार, ग्रामीण परिवार, कि शहरी कामगार?',
            },
          },
          {
            key: 'familyMembersCount',
            label: 'Family Members Count',
            type: 'number',
            placeholder: 'e.g., 4',
            required: true,
            prompts: {
              'en-IN': 'How many family members are covered in your household?',
              'hi-IN': 'आपके परिवार में कुल कितने लोग हैं?',
              'mr-IN': 'तुमच्या कुटुंबात एकूण किती सदस्य आहेत?',
              bh: 'राउर परिवार में कुल कतना लोग बाड़न?',
            },
          },
          {
            key: 'rationCardNumber',
            label: 'Ration Card / Family ID Number',
            type: 'text',
            placeholder: 'e.g., MP0412345678',
            required: true,
            prompts: {
              'en-IN': 'Please tell me your Ration Card or Family ID number.',
              'hi-IN': 'कृपया अपना राशन कार्ड या परिवार आई डी नंबर बताइए।',
              'mr-IN': 'कृपया तुमचा रेशन कार्ड किंवा कुटुंब आयडी क्रमांक सांगा.',
              bh: 'कृपया आपन राशन कार्ड या परिवार आईडी नंबर बतायीं।',
            },
          },
        ],
      },
      {
        stepNumber: 3,
        key: 'bank',
        title: 'Bank & Documents',
        description: 'Hospital preference, nominee & Aadhaar verification',
        fields: [
          {
            key: 'nomineeName',
            label: 'Nominee Name',
            type: 'text',
            placeholder: 'e.g., Kavita Verma',
            required: true,
            prompts: {
              'en-IN': 'Who would you like to name as your nominee?',
              'hi-IN': 'आप किसका नाम नॉमिनी बनाना चाहते हैं? उनका नाम बताइए।',
              'mr-IN': 'तुम्ही नॉमिनी म्हणून कोणाचे नाव देऊ इच्छिता?',
              bh: 'रउआ नॉमिनी में केकर नाम जोड़े के चाहत बानी?',
            },
          },
          {
            key: 'preferredHospitalType',
            label: 'Preferred Hospital Type',
            type: 'select',
            options: [
              'Government Hospital',
              'Empanelled Private Hospital',
              'Any Nearest Empanelled',
            ],
            required: true,
            prompts: {
              'en-IN':
                'Which hospital type do you prefer — Government Hospital, Empanelled Private Hospital, or Any Nearest Empanelled?',
              'hi-IN':
                'आप इलाज के लिए कौन सा अस्पताल चुनना चाहते हैं — सरकारी अस्पताल, जुड़ा हुआ प्राइवेट अस्पताल, या पास का कोई भी अस्पताल?',
              'mr-IN':
                'तुम्हाला कोणते रुग्णालय हवे आहे — सरकारी रुग्णालय, मान्यताप्राप्त खाजगी रुग्णालय, की कोणतेही जवळचे मान्यताप्राप्त रुग्णालय?',
              bh:
                'रउआ कौन तरह के अस्पताल पसंद करब — सरकारी अस्पताल, जुड़ल प्राइवेट अस्पताल, कि पास के कवनो जुड़ल अस्पताल?',
            },
          },
          {
            key: 'aadhaarLast4',
            label: 'Aadhaar Number (Last 4 Digits)',
            type: 'text',
            placeholder: 'e.g., 7392',
            required: true,
            prompts: {
              'en-IN': 'What are the last 4 digits of your Aadhaar card?',
              'hi-IN': 'आपके आधार कार्ड के आखिरी चार अंक बताइए?',
              'mr-IN': 'तुमच्या आधार कार्डचे शेवटचे ४ अंक काय आहेत?',
              bh: 'राउर आधार कार्ड के आखिरी चार अंक का बा?',
            },
          },
        ],
      },
    ],
    requiredDocuments: [
      'Aadhaar Card',
      'Ration Card / Family ID',
      'Age Proof (mandatory for Senior Citizen 70+ coverage)',
      'Active Mobile Number',
    ],
  },
  {
    id: 'pm_awas',
    prefix: 'PMAY',
    name: 'PM Awas Yojana (PMAY)',
    shortTitle: 'PM Awas Yojana',
    category: 'Housing Support',
    department: 'Ministry of Housing & Urban Affairs / Rural Development',
    badge: 'Housing Support',
    accentColor: 'teal',
    image: '/images/schemes/pm-awas.png',
    summary:
      'Financial assistance for rural and urban families to build or purchase their first pucca house.',
    benefitHighlight: 'Up to ₹1.2L–₹2.5L Housing Subsidy Support',
    voiceHint: 'Say: "Ghar ke liye awas yojana chahiye"',
    localizedNames: {
      'en-IN': 'PM Awas Yojana',
      'hi-IN': 'पीएम आवास योजना',
      'mr-IN': 'पीएम आवास योजना',
      bh: 'पीएम आवास योजना (PMAY)',
    },
    translations: {
      en: {
        title: 'PM Awas Yojana (PMAY)',
        category: 'Housing Support',
        description:
          'Financial assistance for rural and urban families to build or purchase their first pucca house.',
        benefit: 'Up to ₹1.2L–₹2.5L Housing Subsidy Support',
        voiceHint: 'Say: "Ghar ke liye awas yojana chahiye"',
      },
      hi: {
        title: 'पीएम आवास योजना',
        category: 'आवास सहायता',
        description:
          'ग्रामीण और शहरी परिवारों को अपना पहला पक्का घर बनाने या खरीदने के लिए सरकारी आर्थिक सहायता।',
        benefit: '₹1.2 लाख से ₹2.5 लाख तक आवास सब्सिडी सहायता',
        voiceHint: 'कहें: "घर के लिए आवास योजना चाहिए"',
      },
      mr: {
        title: 'पीएम आवास योजना',
        category: 'घरकुल सहाय्य',
        description:
          'ग्रामीण आणि शहरी कुटुंबांना पहिले पक्के घर बांधण्यासाठी किंवा खरेदी करण्यासाठी शासकीय आर्थिक मदत.',
        benefit: '₹1.2 लाख ते ₹2.5 लाखांपर्यंत घरकुल अनुदान सहाय्य',
        voiceHint: 'म्हणा: "घरकुल योजनेसाठी अर्ज करायचा आहे"',
      },
      bh: {
        title: 'पीएम आवास योजना (PMAY)',
        category: 'आवास सहायता',
        description:
          'पहिला पक्का घर बनावे या खरीदे खातिर सरकारी आर्थिक सहायता।',
        benefit: 'पक्का घर खातिर ₹1.2 लाख – ₹2.5 लाख मदद',
        voiceHint: 'कहीं: "आवास योजना खातिर आवेदन करे के बा"',
      },
    },
    steps: [
      {
        stepNumber: 1,
        key: 'personal',
        title: 'Personal Details',
        description: 'Applicant and residential particulars',
        fields: [
          {
            key: 'fullName',
            label: 'Applicant Full Name',
            type: 'text',
            placeholder: 'e.g., Sunita Devi',
            required: true,
            prompts: {
              'en-IN': 'What is your full name?',
              'hi-IN': 'फ़ॉर्म भरने वाले का पूरा नाम क्या है?',
              'mr-IN': 'अर्जदाराचे पूर्ण नाव काय आहे?',
              bh: 'आवेदक के पूरा नाम का बा?',
            },
          },
          {
            key: 'age',
            label: 'Age (Years)',
            type: 'number',
            placeholder: 'e.g., 38',
            required: true,
            prompts: {
              'en-IN': 'How old are you?',
              'hi-IN': 'आपकी उम्र कितने साल है?',
              'mr-IN': 'तुमचं वय किती वर्षं आहे?',
              bh: 'राउर उमर कतना साल बा?',
            },
          },
          {
            key: 'state',
            label: 'State / Union Territory',
            type: 'text',
            placeholder: 'e.g., Uttar Pradesh',
            required: true,
            prompts: {
              'en-IN': 'Which state do you live in?',
              'hi-IN': 'आप किस राज्य में रहते हैं?',
              'mr-IN': 'तुम्ही कोणत्या राज्यात राहता?',
              bh: 'रउआ कौन राज्य में रहेनी?',
            },
          },
          {
            key: 'villageOrCity',
            label: 'Village / Town / City',
            type: 'text',
            placeholder: 'e.g., Sitapur',
            required: true,
            prompts: {
              'en-IN': 'Which village, town, or city do you live in?',
              'hi-IN': 'आप किस गाँव या शहर में रहते हैं?',
              'mr-IN': 'तुम्ही कोणत्या गावात किंवा शहरात राहता?',
              bh: 'रउआ कौन गाँव या शहर में रहेनी?',
            },
          },
          {
            key: 'mobileNumber',
            label: 'Mobile Number',
            type: 'tel',
            placeholder: 'e.g., 9876543210',
            required: true,
            prompts: {
              'en-IN': 'What is your active 10-digit mobile number?',
              'hi-IN': 'आपका चालू दस अंकों का मोबाइल नंबर बताइए?',
              'mr-IN': 'तुमचा चालू दहा अंकी मोबाईल नंबर सांगा?',
              bh: 'राउर चालू दस अंक के मोबाइल नंबर का बा?',
            },
          },
        ],
      },
      {
        stepNumber: 2,
        key: 'scheme',
        title: 'Scheme Details',
        description: 'Housing area, household income & current home status',
        fields: [
          {
            key: 'areaType',
            label: 'Area Type',
            type: 'select',
            options: ['Rural (Gramin)', 'Urban (Shahri)'],
            required: true,
            prompts: {
              'en-IN': 'Do you live in a Rural Gramin area or an Urban Shahri area?',
              'hi-IN': 'आपका घर गाँव के ग्रामीण इलाके में बनेगा या शहर के शहरी इलाके में?',
              'mr-IN': 'तुमचं घर ग्रामीण भागात आहे की शहरी भागात?',
              bh: 'राउर घर ग्रामीण इलाका में बा कि शहरी इलाका में?',
            },
          },
          {
            key: 'annualFamilyIncome',
            label: 'Annual Family Income (₹)',
            type: 'number',
            placeholder: 'e.g., 180000',
            required: true,
            prompts: {
              'en-IN': 'What is your total annual family income in rupees?',
              'hi-IN': 'आपके पूरे परिवार की सालाना कमाई लगभग कितनी है?',
              'mr-IN': 'तुमच्या कुटुंबाचं एकूण वार्षिक उत्पन्न किती आहे?',
              bh: 'राउर परिवार के सालाना आमदनी कतना बा?',
            },
          },
          {
            key: 'ownsPuccaHouse',
            label: 'Already Owns a Pucca House?',
            type: 'select',
            options: ['No', 'Yes'],
            required: true,
            prompts: {
              'en-IN': 'Does your family already own a pucca concrete house anywhere in India — No or Yes?',
              'hi-IN': 'क्या आपके परिवार के पास पहले से कोई पक्का घर है — नहीं या हाँ?',
              'mr-IN': 'तुमच्या कुटुंबाकडे आधीपासून पक्कं घर आहे का — नाही की होय?',
              bh: 'का राउर परिवार के पास पहिले से पक्का घर बा — ना कि हँ?',
            },
          },
        ],
      },
      {
        stepNumber: 3,
        key: 'bank',
        title: 'Bank & Documents',
        description: 'Subsidy disbursement bank account & Aadhaar details',
        fields: [
          {
            key: 'bankName',
            label: 'Bank Name',
            type: 'text',
            placeholder: 'e.g., State Bank of India',
            required: true,
            prompts: {
              'en-IN': 'Which bank should receive your housing subsidy?',
              'hi-IN': 'मकान की सहायता राशि किस बैंक खाते में आनी चाहिए?',
              'mr-IN': 'घरकुल मदतीची रक्कम कोणत्या बँकेत यावी?',
              bh: 'आवास मदद के पइसा कौन बैंक में आवे के चाहीं?',
            },
          },
          {
            key: 'accountNumber',
            label: 'Bank Account Number',
            type: 'text',
            placeholder: 'e.g., 30124567890',
            required: true,
            prompts: {
              'en-IN': 'Please tell me your bank account number.',
              'hi-IN': 'कृपया अपना बैंक खाता नंबर बताइए।',
              'mr-IN': 'कृपया तुमचा बँक खाते क्रमांक सांगा.',
              bh: 'कृपया आपन बैंक खाता नंबर बतायीं।',
            },
          },
          {
            key: 'aadhaarLast4',
            label: 'Aadhaar Number (Last 4 Digits)',
            type: 'text',
            placeholder: 'e.g., 7392',
            required: true,
            prompts: {
              'en-IN': 'What are the last 4 digits of your Aadhaar card?',
              'hi-IN': 'आपके आधार कार्ड के आखिरी चार अंक बताइए?',
              'mr-IN': 'तुमच्या आधार कार्डचे शेवटचे चार अंक काय आहेत?',
              bh: 'राउर आधार कार्ड के आखिरी चार अंक का बा?',
            },
          },
        ],
      },
    ],
    requiredDocuments: [
      'Aadhaar Card',
      'Income Certificate',
      'Land / Plot Ownership Document (if applicable)',
      'Bank Passbook linked to Aadhaar',
    ],
  },
];

export function getSchemeById(schemeId) {
  return SCHEMES.find((s) => s.id === schemeId) || null;
}

export function getAllFieldsForScheme(scheme) {
  if (!scheme) return [];
  return scheme.steps.flatMap((step) =>
    step.fields.map((field) => ({ ...field, stepNumber: step.stepNumber }))
  );
}

export function getNextMissingField(scheme, formData, startFromStep = 1) {
  if (!scheme) return null;
  const orderedSteps = [
    ...scheme.steps.filter((s) => s.stepNumber >= startFromStep),
    ...scheme.steps.filter((s) => s.stepNumber < startFromStep),
  ];
  for (const step of orderedSteps) {
    for (const field of step.fields) {
      const val = formData?.[field.key];
      if (val === undefined || val === null || String(val).trim() === '') {
        return { ...field, stepNumber: step.stepNumber };
      }
    }
  }
  return null;
}

export function getStepCompletionStatus(scheme, formData) {
  if (!scheme) return {};
  const result = {};
  for (const step of scheme.steps) {
    const total = step.fields.length;
    const filled = step.fields.filter((f) => {
      const val = formData?.[f.key];
      return val !== undefined && val !== null && String(val).trim() !== '';
    }).length;
    result[step.stepNumber] = { total, filled, complete: filled === total };
  }
  return result;
}

export function generateTrackingId(prefix) {
  const randomDigits = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-2026-${randomDigits}`;
}

export const REQUIRED_DOCS_BY_LANG = {
  'hi-IN': {
    'Aadhaar Card': 'आधार कार्ड',
    'Aadhaar Card (or Voter ID)': 'आधार कार्ड या वोटर आई डी',
    'Family Income Certificate': 'परिवार का आय प्रमाणपत्र',
    'Income Certificate': 'आय प्रमाणपत्र',
    'College Admission Letter': 'कॉलेज का दाखिला पत्र',
    'Previous Marksheet': 'पिछली मार्कशीट',
    'Bank Passbook': 'बैंक पासबुक',
    'Bank Passbook linked to Aadhaar': 'आधार से जुड़ी बैंक पासबुक',
    'Land Ownership Record (7/12 or Khatauni)': 'ज़मीन का खसरा या खतौनी',
    'Land / Plot Ownership Document (if applicable)': 'ज़मीन या प्लॉट के कागज़ात',
    'BPL Ration Card': 'बी पी एल राशन कार्ड',
    'Ration Card / Family ID': 'राशन कार्ड या परिवार आई डी',
    'Address Proof': 'पते का प्रमाण',
    'Local Address Proof (if different from Aadhaar)': 'स्थानीय पते का प्रमाण',
    'Passport Photo': 'पासपोर्ट फोटो',
    'Passport-size Photograph': 'पासपोर्ट साइज फोटो',
    'Age Proof (mandatory for Senior Citizen 70+ coverage)': 'उम्र का प्रमाणपत्र',
    'Active Mobile Number': 'चालू मोबाइल नंबर',
  },
  'mr-IN': {
    'Aadhaar Card': 'आधार कार्ड',
    'Aadhaar Card (or Voter ID)': 'आधार कार्ड किंवा मतदान ओळखपत्र',
    'Family Income Certificate': 'कुटुंबाचा उत्पन्नाचा दाखला',
    'Income Certificate': 'उत्पन्नाचा दाखला',
    'College Admission Letter': 'कॉलेज प्रवेश पत्र',
    'Previous Marksheet': 'मागील गुणपत्रिका',
    'Bank Passbook': 'बँक पासबुक',
    'Bank Passbook linked to Aadhaar': 'आधारशी जोडलेले बँक पासबुक',
    'Land Ownership Record (7/12 or Khatauni)': 'जमिनीचा सातबारा उतारा',
    'Land / Plot Ownership Document (if applicable)': 'जमिनीचा किंवा प्लॉटचा उतारा',
    'BPL Ration Card': 'बी पी एल रेशन कार्ड',
    'Ration Card / Family ID': 'रेशन कार्ड किंवा कुटुंब ओळखपत्र',
    'Address Proof': 'पत्त्याचा पुरावा',
    'Local Address Proof (if different from Aadhaar)': 'स्थानिक पत्त्याचा पुरावा',
    'Passport Photo': 'पासपोर्ट फोटो',
    'Passport-size Photograph': 'पासपोर्ट आकाराचा फोटो',
    'Age Proof (mandatory for Senior Citizen 70+ coverage)': 'वयाचा दाखला',
    'Active Mobile Number': 'चालू मोबाईल नंबर',
  },
  bh: {
    'Aadhaar Card': 'आधार कार्ड',
    'Aadhaar Card (or Voter ID)': 'आधार कार्ड या वोटर आईडी',
    'Family Income Certificate': 'परिवार के आय प्रमाण पत्र',
    'Income Certificate': 'आय प्रमाण पत्र',
    'College Admission Letter': 'कॉलेज दाखिला पत्र',
    'Previous Marksheet': 'पिछला मार्कशीट',
    'Bank Passbook': 'बैंक पासबुक',
    'Bank Passbook linked to Aadhaar': 'आधार से जुड़ल बैंक पासबुक',
    'Land Ownership Record (7/12 or Khatauni)': 'जमीन के खतौनी या कागज',
    'Land / Plot Ownership Document (if applicable)': 'जमीन या प्लॉट के कागज',
    'BPL Ration Card': 'बी पी एल राशन कार्ड',
    'Ration Card / Family ID': 'राशन कार्ड या परिवार आईडी',
    'Address Proof': 'पता के प्रमाण पत्र',
    'Local Address Proof (if different from Aadhaar)': 'स्थानीय पता के प्रमाण पत्र',
    'Passport Photo': 'पासपोर्ट फोटो',
    'Passport-size Photograph': 'पासपोर्ट साइज फोटो',
    'Age Proof (mandatory for Senior Citizen 70+ coverage)': 'उमर के प्रमाण पत्र',
    'Active Mobile Number': 'चालू मोबाइल नंबर',
  },
};

export function formatRequiredDocsForSpeech(scheme, lang = 'en-IN') {
  if (!scheme?.requiredDocuments?.length) return '';
  const map = REQUIRED_DOCS_BY_LANG[lang] || {};
  const docs = scheme.requiredDocuments.map((d) => map[d] || d);
  if (docs.length === 1) return docs[0];
  const last = docs[docs.length - 1];
  const rest = docs.slice(0, -1).join(', ');
  if (lang === 'hi-IN') return `${rest}, और ${last}`;
  if (lang === 'mr-IN') return `${rest}, आणि ${last}`;
  if (lang === 'bh') return `${rest}, आ ${last}`;
  return `${rest}, and ${last}`;
}

export const STORAGE_KEY = 'gov_assistant_applications_v1';

export const SEEDED_APPLICATIONS = [
  {
    trackingId: 'PMKS-2026-1042',
    schemeId: 'pm_kisan',
    schemeName: 'PM-KISAN Samman Nidhi',
    submittedAt: '2026-11-18T10:25:00.000Z',
    status: 'Approved — DBT Installment Scheduled',
    formData: {
      fullName: 'Ramesh Tukaram Patil',
      age: '48',
      state: 'Maharashtra',
      villageOrCity: 'Baramati',
      mobileNumber: '9823456780',
      landAreaAcres: '2.5',
      cropType: 'Sugarcane',
      khasraNumber: '142/2A',
      bankName: 'Bank of Maharashtra',
      accountNumber: '60123498765',
      aadhaarLast4: '4821',
    },
    requiredDocuments: [
      'Aadhaar Card',
      'Land Ownership Record (7/12 or Khatauni)',
      'Bank Passbook linked to Aadhaar',
    ],
  },
  {
    trackingId: 'PMVL-2026-2088',
    schemeId: 'pm_vidyalaxmi',
    schemeName: 'PM Vidyalaxmi Yojana',
    submittedAt: '2026-11-22T14:10:00.000Z',
    status: 'Under Bank Verification',
    formData: {
      fullName: 'Ananya Deshmukh',
      parentName: 'Prakash Deshmukh',
      age: '19',
      state: 'Maharashtra',
      villageOrCity: 'Nagpur',
      collegeName: 'VNIT Nagpur',
      courseName: 'Engineering',
      annualFamilyIncome: '320000',
      loanAmountRequired: '450000',
      bankName: 'State Bank of India',
      accountNumber: '30987654321',
      ifscCode: 'SBIN0000432',
    },
    requiredDocuments: [
      'Aadhaar Card',
      'Family Income Certificate',
      'College Admission Letter',
      'Previous Marksheet',
      'Bank Passbook',
    ],
  },
];

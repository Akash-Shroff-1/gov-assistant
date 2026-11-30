import { getStepCompletionStatus } from '../data/schemes.js';

export function evaluateSchemeEligibility(scheme, formData) {
  if (!scheme) return [];
  const data = formData || {};
  const badges = [];

  if (scheme.id === 'pm_vidyalaxmi') {
    const rawIncome = String(data.annualFamilyIncome ?? '').trim();
    const income = rawIncome !== '' ? Number(rawIncome) : NaN;
    if (!Number.isNaN(income) && income >= 0) {
      if (income <= 450000) {
        badges.push({
          id: 'vidya_priority_tier',
          variant: 'emerald',
          text: '✓ Priority Full Interest Subvention Tier (Income ≤ ₹4.5 Lakh)',
          spokenByLang: {
            'hi-IN': 'बधाई हो, आप पूरी ब्याज सब्सिडी वाली श्रेणी के लिए पात्र हैं।',
            'mr-IN': 'अभिनंदन, तुम्ही पूर्ण व्याज सवलतीसाठी पात्र आहात.',
            bh: 'बधाई हो, रउआ पूरा ब्याज सब्सिडी वाला श्रेणी खातिर पात्र बानी।',
            'en-IN': 'Great news, your income qualifies for the priority full interest subvention tier.',
          },
        });
      }
      if (income <= 800000) {
        badges.push({
          id: 'vidya_3pct_subvention',
          variant: 'emerald',
          text: '✓ Eligible for 3% Interest Subvention (Income ≤ ₹8 Lakh)',
          spokenByLang: {
            'hi-IN': 'बधाई हो, आप तीन प्रतिशत ब्याज सब्सिडी के लिए पात्र हैं।',
            'mr-IN': 'अभिनंदन, तुम्ही तीन टक्के व्याज सवलतीसाठी पात्र आहात.',
            bh: 'बधाई हो, रउआ तीन प्रतिशत ब्याज सब्सिडी खातिर पात्र बानी।',
            'en-IN': 'Good news, you qualify for the 3 percent interest subvention.',
          },
        });
      }
    }
  }

  if (scheme.id === 'ayushman_bharat') {
    const rawAge = String(data.age ?? '').trim();
    const age = rawAge !== '' ? Number(rawAge) : NaN;
    if (
      (!Number.isNaN(age) && age >= 70) ||
      data.eligibilityCategory === 'Senior Citizen 70+'
    ) {
      badges.push({
        id: 'ayushman_senior_70',
        variant: 'emerald',
        text: '✓ Auto-Eligible: Universal Senior Citizen 70+ Cover (₹5 Lakh/yr, No Income Cap)',
        spokenByLang: {
          'hi-IN': 'बधाई हो, सत्तर साल से ऊपर होने के कारण आप पाँच लाख रुपये के आयुष्मान भारत बीमा के लिए सीधे पात्र हैं।',
          'mr-IN': 'अभिनंदन, सत्तर वर्षांवरील ज्येष्ठ नागरिक असल्यामुळे तुम्ही पाच लाख रुपयांच्या आयुष्मान विम्यासाठी थेट पात्र आहात.',
          bh: 'बधाई हो, सत्तर साल से ऊपर होखे के कारण रउआ पाँच लाख रुपया के आयुष्मान भारत बीमा खातिर सीधे पात्र बानी।',
          'en-IN': 'Great news, applicants aged 70 or older automatically qualify for the 5 lakh rupee Ayushman Bharat cover.',
        },
      });
    }
  }

  if (scheme.id === 'pm_kisan') {
    const land = Number(data.landAreaAcres);
    if (!Number.isNaN(land) && land > 0) {
      badges.push({
        id: 'kisan_dbt',
        variant: 'emerald',
        text: '✓ Eligible for ₹6,000/year Direct Benefit Transfer (3 installments of ₹2,000)',
        spokenByLang: {
          'hi-IN': 'आप सालाना छह हज़ार रुपये की किसान सम्मान सहायता के लिए पात्र हैं।',
          'mr-IN': 'तुम्ही वार्षिक सहा हजार रुपयांच्या किसान सन्मान मदतीसाठी पात्र आहात.',
          bh: 'रउआ सालाना छह हजार रुपया के किसान सम्मान मदद खातिर पात्र बानी।',
          'en-IN': 'You qualify for the 6,000 rupee annual PM-KISAN benefit.',
        },
      });
    }
  }

  if (scheme.id === 'pm_ujjwala') {
    if (data.rationCardType === 'BPL' || data.rationCardType === 'Antyodaya') {
      badges.push({
        id: 'ujjwala_bpl',
        variant: 'emerald',
        text: '✓ Eligible for Deposit-Free LPG Connection + Targeted Subsidy',
        spokenByLang: {
          'hi-IN': 'बधाई हो, आपका राशन कार्ड मुफ़्त गैस कनेक्शन और सब्सिडी के लिए पात्र है।',
          'mr-IN': 'अभिनंदन, तुमचं रेशन कार्ड मोफत गॅस कनेक्शन आणि सबसिडीसाठी पात्र आहे.',
          bh: 'बधाई हो, राउर राशन कार्ड मुफ्त गैस कनेक्शन आ सब्सिडी खातिर पात्र बा।',
          'en-IN': 'Great news, your ration card qualifies for a deposit-free LPG connection and subsidy.',
        },
      });
    }
  }

  if (scheme.id === 'pm_jandhan') {
    const completion = getStepCompletionStatus(scheme, data);
    if (completion[1]?.complete) {
      badges.push({
        id: 'jandhan_cover',
        variant: 'info',
        text: '✓ Zero-Balance Account + ₹2 Lakh Accidental Cover with RuPay Card',
        spokenByLang: {
          'hi-IN': 'इस खाते के साथ आपको ज़ीरो बैलेंस सुविधा और दो लाख रुपये का दुर्घटना बीमा भी मिलता है।',
          'mr-IN': 'या खात्यासोबत तुम्हाला झिरो बॅलन्स सुविधा आणि दोन लाख रुपयांचे अपघात विमा संरक्षण मिळते.',
          bh: 'एह खाता के साथे रउआ के जीरो बैलेंस सुविधा आ दू लाख रुपया के दुर्घटना बीमा भी मिलेला।',
          'en-IN': 'Your Jan Dhan account includes zero-balance banking and a 2 lakh rupee accident cover.',
        },
      });
    }
  }

  if (scheme.id === 'pm_awas') {
    const incomeNum = Number(String(data.annualFamilyIncome || '').replace(/[^0-9]/g, ''));
    if (
      data.ownsPuccaHouse === 'No' &&
      Number.isFinite(incomeNum) &&
      incomeNum > 0 &&
      incomeNum <= 600000
    ) {
      badges.push({
        id: 'pmay_first_home',
        variant: 'emerald',
        text: '✓ Eligible for PMAY First-Home Housing Assistance (EWS/LIG Tier)',
        spokenByLang: {
          'hi-IN': 'बधाई हो, आप पीएम आवास योजना के तहत पहले पक्के घर की सहायता के लिए पात्र हैं।',
          'mr-IN': 'अभिनंदन, तुम्ही पीएम आवास योजनेअंतर्गत पहिल्या पक्क्या घराच्या मदतीसाठी पात्र आहात.',
          bh: 'बधाई हो, रउआ पीएम आवास योजना के तहत पहिला पक्का घर के मदद खातिर पात्र बानी।',
          'en-IN': 'Great news, you are eligible for PMAY First-Home Housing Assistance under the EWS or LIG tier.',
        },
      });
    }
  }

  return badges;
}

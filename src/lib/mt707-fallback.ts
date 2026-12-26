import { formatFxRate, formatMoneyMinor, formatScaled } from '@/lib/finance-engine';
import type {
  CountryBaseline,
  RecoveryLevers,
  SimulationResult,
  SmePreset,
} from './types';

export interface SwiftMt707Bundle {
  mt707Draft: string;
  headline: string;
  bullets: Array<{ title: string; action: string; metricImpact: string }>;
  bankerMemoSummary: string;
}

/**
 * Generates a bank-ready SWIFT MT707 LC Amendment Request strictly grounded on
 * BigInt-verified simulation metrics. Used both directly and as zero-hallucination fallback.
 */
export function buildDeterministicMt707Bundle(params: {
  country: CountryBaseline;
  preset: SmePreset;
  result: SimulationResult;
  levers: RecoveryLevers;
  lang: 'en' | 'bn' | 'hi';
  lcReference: string;
  sealShortHash?: string;
}): SwiftMt707Bundle {
  const { country, preset, result, levers, lang, lcReference, sealShortHash } = params;
  const shocked = result.shocked;
  const mitigated = result.mitigated;
  const ccy = country.currencySymbol;
  const today = new Date().toISOString().slice(2, 10).replace(/-/g, '');
  const extDays = levers.tenorExtensionDays > 0 ? levers.tenorExtensionDays : 30;
  const targetTenor = shocked.financingDays + (levers.tenorExtensionDays > 0 ? levers.tenorExtensionDays : 0);

  const landedDeltaStr = formatMoneyMinor(result.landedCostDeltaLocalMinor, ccy, false);
  const breakevenStr = `${formatFxRate(shocked.breakevenFxScaled, 2)} ${country.currencyCode}/USD`;
  const shockedDscrStr = `${formatScaled(shocked.dscrX100, 2)}x`;
  const mitigatedDscrStr = `${formatScaled(mitigated.dscrX100, 2)}x`;
  const thresholdStr = `${formatScaled(preset.covenantThresholdX100, 2)}x`;
  const dscrChanged = shocked.dscrX100 !== mitigated.dscrX100;
  const passPct = formatScaled(BigInt(levers.pricePassThroughBps), 2);
  const sealRef = sealShortHash ? `SHA256-${sealShortHash}` : 'BIGINT-VERIFIED';

  const mt707Draft = [
    `:20:AMD-${lcReference.replace(/[^A-Z0-9-]/gi, '').slice(0, 12)}`,
    `:21:${lcReference}`,
    `:26E:1`,
    `:30:${today}`,
    `:42C:UPAS ${shocked.financingDays + extDays} DAYS FROM B/L DATE`,
    `:71D:AMENDMENT CHARGES FOR APPLICANT ACCOUNT`,
    `:79:PROACTIVE COVENANT ALIGNMENT REQUEST FOR ${preset.title.toUpperCase()} (${country.currencyCode}).`,
    `UNDER CURRENT FX AND FREIGHT STRESS, POST-SHOCK DSCR IS ${shockedDscrStr} (${shocked.covenantStatus}) VS ${thresholdStr} COVENANT.`,
    `BREAKEVEN FX: ${breakevenStr}. LANDED COST DELTA: ${landedDeltaStr}.`,
    `BORROWER COMMITS +${passPct}% PRICE PASS-THROUGH AND REQUESTS +${extDays} DAY UPAS TENOR ROLLOVER`,
    `TO ALIGN REPAYMENT WITH RECEIVABLES (MITIGATED DSCR: ${mitigatedDscrStr}, RUNWAY: ${mitigated.cashRunwayDays} DAYS).`,
    `VERIFICATION REF: ${sealRef} (LCRADAR DETERMINISTIC LEDGER).`,
  ].join('\n');

  if (lang === 'bn') {
    const headline = result.covenantRecovered
      ? `রিকভারি প্ল্যান DSCR ${shockedDscrStr} (${shocked.covenantStatus}) থেকে ${mitigatedDscrStr} (SAFE)-এ ফিরিয়ে এনেছে।`
      : shocked.covenantStatus === 'SAFE'
        ? `শকের পরেও DSCR ${shockedDscrStr} (SAFE, লক্ষ্য ${thresholdStr}); ব্রেকইভেন FX ${breakevenStr}।`
        : `জরুরি পদক্ষেপ প্রয়োজন: DSCR নেমে ${shockedDscrStr} (${shocked.covenantStatus}), লক্ষ্য ${thresholdStr}।`;

    return {
      mt707Draft,
      headline,
      bullets: [
        {
          title: 'মূল্য সমন্বয় ও মার্জিন সুরক্ষা',
          action: `অতিরিক্ত খরচ ${landedDeltaStr} সামলাতে ধাপে ধাপে পাইকারি মূল্য সমন্বয় পর্যালোচনা করুন (বর্তমান লিভার +${passPct}%) এবং ব্রেকইভেন রেট ${breakevenStr}-এর নিচে থাকার চেষ্টা করুন।`,
          metricImpact: `ব্রেকইভেন FX: ${breakevenStr}`,
        },
        {
          title: 'কাস্টমস ডিউটি ও ক্যাশ রিজার্ভ',
          action: `ক্যাশ রানওয়ে ${mitigated.cashRunwayDays} দিন বনাম LC সাইকেল ${mitigated.financingDays} দিন। কাস্টমস ক্লিয়ারেন্সের আগে প্রয়োজনীয় তারল্য আলাদা করে রাখুন।`,
          metricImpact: `রানওয়ে: ${mitigated.cashRunwayDays} দিন`,
        },
        {
          title: 'ব্যাংক কভেন্যান্ট ও UPAS রোলওভার',
          action: `ব্যাংকের ক্রেডিট ডেস্কে প্রস্তুতকৃত SWIFT MT707 খসড়া পাঠিয়ে +${extDays} দিনের UPAS মেয়াদ বৃদ্ধির অনুমোদন নিন (টার্গেট মেয়াদ ${targetTenor} দিন)।`,
          metricImpact: dscrChanged
            ? `DSCR: ${shockedDscrStr} -> ${mitigatedDscrStr}`
            : `Baseline DSCR: ${shockedDscrStr}`,
        },
      ],
      bankerMemoSummary: `বিষয়: ${preset.title} (${country.currencyCode}) এর জন্য LC কভেন্যান্ট পর্যালোচনা। পোস্ট-শক DSCR ${shockedDscrStr} (${shocked.covenantStatus}), মিটিগেটেড DSCR ${mitigatedDscrStr} (${mitigated.covenantStatus}), ব্রেকইভেন FX ${breakevenStr}।`,
    };
  }

  if (lang === 'hi') {
    const headline = result.covenantRecovered
      ? `रिकवरी प्लान ने DSCR को ${shockedDscrStr} (${shocked.covenantStatus}) से ${mitigatedDscrStr} (SAFE) पर वापस ला दिया।`
      : shocked.covenantStatus === 'SAFE'
        ? `शॉक के बाद भी DSCR ${shockedDscrStr} (SAFE, लक्ष्य ${thresholdStr}); ब्रेकइवन FX ${breakevenStr}।`
        : `कार्रवाई आवश्यक: शॉक से DSCR ${shockedDscrStr} (${shocked.covenantStatus}) हो गया, लक्ष्य ${thresholdStr}।`;

    return {
      mt707Draft,
      headline,
      bullets: [
        {
          title: 'मूल्य पास-थ्रू और मार्जिन सुरक्षा',
          action: `${landedDeltaStr} अतिरिक्त लागत संभालने के लिए क्रमिक मूल्य समायोजन (वर्तमान लीवर +${passPct}%) की समीक्षा करें और ब्रेकइवन दर ${breakevenStr} से नीचे रहें।`,
          metricImpact: `ब्रेकइवन FX: ${breakevenStr}`,
        },
        {
          title: 'कस्टम ड्यूटी और कैश बफर',
          action: `प्रक्षेपित रनवे ${mitigated.cashRunwayDays} दिन बनाम ${mitigated.financingDays}-दिन LC साइकिल। क्लीयरेंस से पहले आवश्यक तरलता अलग रखें।`,
          metricImpact: `रनवे: ${mitigated.cashRunwayDays} दिन`,
        },
        {
          title: 'SWIFT MT707 रोलओवर अनुरोध',
          action: `तैयार MT707 संशोधन ड्राफ्ट बैंक को भेजकर +${extDays} दिन UPAS अवधि बढ़ाने का अनुरोध करें (लक्ष्य अवधि ${targetTenor} दिन)।`,
          metricImpact: dscrChanged
            ? `DSCR: ${shockedDscrStr} -> ${mitigatedDscrStr}`
            : `Baseline DSCR: ${shockedDscrStr}`,
        },
      ],
      bankerMemoSummary: `विषय: ${preset.title} (${country.currencyCode}) के लिए LC कॉवेनेंट समीक्षा। पोस्ट-शॉक DSCR ${shockedDscrStr} (${shocked.covenantStatus}), मिटिगेटेड DSCR ${mitigatedDscrStr} (${mitigated.covenantStatus}), ब्रेकइवन FX ${breakevenStr}।`,
    };
  }

  const headline = result.covenantRecovered
    ? `Mitigation plan restores DSCR from ${shockedDscrStr} (${shocked.covenantStatus}) to ${mitigatedDscrStr} (SAFE).`
    : shocked.covenantStatus === 'SAFE'
      ? `LC remains within ${thresholdStr} bank covenant at ${shockedDscrStr} DSCR, with breakeven at ${breakevenStr}.`
      : `Action required: Shock pushes DSCR to ${shockedDscrStr} (${shocked.covenantStatus}) vs. ${thresholdStr} covenant.`;

  return {
    mt707Draft,
    headline,
    bullets: [
      {
        title: 'Price Pass-Through & Margin Defense',
        action: `Current pass-through lever is +${passPct}%. Align phased domestic pricing before customs clearance to absorb the ${landedDeltaStr} landed cost delta and protect breakeven at ${breakevenStr}.`,
        metricImpact: `Breakeven FX: ${breakevenStr}`,
      },
      {
        title: 'Customs & Cash Buffer Liquidity',
        action: `Projected runway is ${mitigated.cashRunwayDays} days against a ${mitigated.financingDays}-day LC cycle. Ring-fence cash before duty settlement.`,
        metricImpact: `Runway: ${mitigated.cashRunwayDays} days`,
      },
      {
        title: 'SWIFT MT707 Rollover Request',
        action: `Submit the bank-ready MT707 amendment draft requesting +${extDays} day UPAS tenor alignment with verified cash waterfall projections.`,
        metricImpact: dscrChanged
          ? `DSCR: ${shockedDscrStr} -> ${mitigatedDscrStr}`
          : `Baseline DSCR: ${shockedDscrStr}`,
      },
    ],
    bankerMemoSummary: `Subject: Proactive LC Covenant Review for ${preset.title} (${country.currencyCode}). Baseline DSCR: ${formatScaled(result.baseline.dscrX100, 2)}x | Post-Shock DSCR: ${shockedDscrStr} (${shocked.covenantStatus}) | Mitigated DSCR: ${mitigatedDscrStr} (${mitigated.covenantStatus}). Landed Cost Delta: ${landedDeltaStr}. Breakeven FX: ${breakevenStr}.`,
  };
}

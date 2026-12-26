export type UiLang = 'en' | 'bn' | 'hi';

export interface LanguageOption {
  code: UiLang;
  nativeLabel: string;
  englishLabel: string;
  dir: 'ltr' | 'rtl';
}

/**
 * Extensible language registry.
 * Adding another language (e.g. 'es', 'ar', 'fr', 'ja', 'de') only requires
 * appending an entry here and adding a Partial<TranslationDict> below.
 * Missing keys automatically fall back to English.
 */
export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { code: 'en', nativeLabel: 'English', englishLabel: 'English', dir: 'ltr' },
  { code: 'bn', nativeLabel: 'বাংলা', englishLabel: 'Bengali', dir: 'ltr' },
  { code: 'hi', nativeLabel: 'हिन्दी', englishLabel: 'Hindi', dir: 'ltr' },
];

export const DEFAULT_LANG: UiLang = 'en';

export function isSupportedLang(value: string | null | undefined): value is UiLang {
  return SUPPORTED_LANGUAGES.some((item) => item.code === value);
}

const EN_DICT = {
  // Navigation & Chrome
  navSimulator: 'Simulator',
  navPortfolio: 'Portfolio',
  navCorridors: 'Corridors',
  navMethodology: 'Methodology',
  btnReport: 'Report',
  btnShare: 'Share',
  btnCopied: 'Copied',
  btnOpenSimulator: 'Open Simulator',
  btnInspectDealRoom: 'Inspect Live RLS Deal Room',
  brandTagline: 'Global LC Command',
  langMenuTitle: 'Language (more coming soon)',
  footerSummary:
    'Deterministic Letter of Credit, FX, and freight stress-testing platform with AWS Amplify Gen 3 Managed PostgreSQL 17 RLS and Amazon Bedrock Nova.',
  footerPlatform: 'Platform',
  footerRepoStack: 'Repository & Stack',
  footerRlsLink: 'Banker Deal Room (RLS Demo)',

  // Workbench Banner & Bar
  whatDoesLabel: 'What LCRadar does:',
  whatDoesBody:
    'Test whether FX swings, shipping detours, or hidden LC clauses push your import order toward default, auto-solve the lowest-cost fix, and share proof with your bank without exposing private profit margins.',
  hubsFeedsBadge: '18 Hubs · 3 Live Feeds',
  tryLive: 'Try Live:',
  tryScan: '1. Scan Hidden LC Clauses',
  tryRedSea: '2. Simulate Red Sea Reroute',
  tryAutoFix: '3. Auto-Fix Covenant',
  tryVault: '4. Banker Privacy Vault (RLS)',
  simulatorHeading: 'LC & FX Shock Simulator',
  scanMt700: 'Scan MT700 / PDF',
  step1Title: 'Corridor & Shocks',
  step2Title: 'Cash & Recovery',
  step3Title: 'Bank Brief & Seal',
  activeHubBadge: 'Active Hub Preset',

  // Atlas
  atlasTitle: 'Global Maritime Risk Atlas',
  atlasSubtitle: '18 Hubs · 6 Continents',
  modeRoute: 'Route View',
  modeHeat: 'Risk Heat',
  btnExpand: 'Expand',
  btnClose: 'Close',
  dragToPan: 'Drag to pan',
  liveFxLabel: 'Live FX (OpenER)',
  lcRateLabel: 'LC Rate',
  wbCpiLabel: 'WB CPI Inflation',
  wbTariffLabel: 'WB Tariff / Duty',
  ecbVolLabel: 'ECB 30d Vol',
  volBandLabel: 'Vol Band',
  benchNotePrefix: 'Model bench:',
  benchNoteSuffix: 'pinned for SHA-256 continuity',
  riskLow: 'Low',
  riskMed: 'Med',
  riskHigh: 'High',
  detourLabel: 'DETOUR',
  fullscreenLegendTitle: 'Map Legend & Active Chokepoint',
  clickChokepointHint: 'Click any diamond pin (SUEZ, PANAMA, MALACCA) to simulate a route detour.',
  regionAll: 'All',
  regionSouthAsia: 'South Asia',
  regionAsiaPacific: 'Asia-Pacific',
  regionMenaAfrica: 'MENA & Africa',
  regionEurope: 'Europe',
  regionAmericas: 'Americas',
  cpNormal: 'Normal',
  cpRedSea: 'Red Sea',
  cpPanama: 'Panama',
  cpMalacca: 'Malacca',

  // Corridors Leaderboard
  corridorsBadge: 'Live 18-Hub Global Risk Leaderboard',
  corridorsHeadlinePre: 'Compare import risk across',
  corridorsHeadlineAccent: '6 continents',
  corridorsHeadlinePost: 'live.',
  corridorsDesc:
    'Ranked dynamically using live OpenER FX rates, ECB 30-day volatility, and World Bank CPI inflation & tariff data.',
  sortByLabel: 'Sort:',
  sortRisk: 'Risk Score',
  sortRate: 'LC Rate',
  sortDuty: 'Customs Duty',
  sortTransit: 'Transit Days',
  openHubBtn: 'Simulate',

  // Methodology
  methBadge: 'Engine, Security & Cost Architecture',
  methHeadlinePre: 'AI reads messy documents,',
  methHeadlineAccent: 'deterministic rules decide.',
  methDesc:
    'LCRadar separates probabilistic document extraction from exact financial math. Every number across all 18 global trade hubs traces to BigInt arithmetic sealed with SHA-256 and enforced by PostgreSQL 17 Row-Level Security.',
  methHealthTitle: 'Live System Health Strip',
  methHealthChecking: 'Checking live cloud endpoints...',
  methHealthIntel: 'Global Intel API',
  methHealthRls: 'PostgreSQL 17 RLS',
  methHealthSeal: 'SHA-256 Verifier',
  methHealthBedrock: 'Bedrock Nova Tier',
  methPipelineTitle: '4-Stage Deterministic Pipeline',
  methArchTitle: 'Live AWS Amplify Gen 3 System Architecture',
  methFormulasTitle: 'Core Accounting Identities',
  methCostTitle: 'Transparent Live Cloud Running Cost',
  methTestsNote:
    'Verified across 84 automated Vitest invariants (BigInt, 18-Hub Presets, MT700, Collision, Auto-Solver, SHA-256, Numeric Guardrail, i18n, and RLS).',
};

export type TranslationDict = typeof EN_DICT;
export type TranslationKey = keyof TranslationDict;

const BN_DICT: Partial<TranslationDict> = {
  navSimulator: 'সিমুলেটর',
  navPortfolio: 'পোর্টফোলিও',
  navCorridors: 'করিডর',
  navMethodology: 'পদ্ধতি',
  btnReport: 'রিপোর্ট',
  btnShare: 'শেয়ার',
  btnCopied: 'কপি হয়েছে',
  btnOpenSimulator: 'সিমুলেটর খুলুন',
  btnInspectDealRoom: 'লাইভ RLS ডিল রুম দেখুন',
  brandTagline: 'গ্লোবাল LC কমান্ড',
  langMenuTitle: 'ভাষা (আরও আসছে)',
  footerSummary:
    'AWS Amplify Gen 3 Managed PostgreSQL 17 RLS এবং Amazon Bedrock Nova-সহ নির্ভুল Letter of Credit, FX এবং সমুদ্রপথ ঝুঁকি সিমুলেটর।',
  footerPlatform: 'প্ল্যাটফর্ম',
  footerRepoStack: 'রিপোজিটরি ও স্ট্যাক',
  footerRlsLink: 'ব্যাংকার ডিল রুম (RLS ডেমো)',

  whatDoesLabel: 'LCRadar কী করে:',
  whatDoesBody:
    'USD Letter of Credit খোলার আগে বা রোলওভারের সময় FX পরিবর্তন, সমুদ্রপথের জট ও গোপন শর্তে ব্যবসা ডিফল্টের ঝুঁকিতে পড়বে কি না তা যাচাই করুন, সর্বনিম্ন খরচের সমাধান বের করুন এবং প্রাইভেট মার্জিন না দেখিয়েই ব্যাংকের সাথে প্রমাণ শেয়ার করুন।',
  hubsFeedsBadge: '১৮ হাব · ৩ লাইভ ফিড',
  tryLive: 'লাইভ দেখুন:',
  tryScan: '১. গোপন LC শর্ত স্ক্যান',
  tryRedSea: '২. লোহিত সাগর রিরুট টেস্ট',
  tryAutoFix: '৩. অটো-ফিক্স কভেন্যান্ট',
  tryVault: '৪. ব্যাংকার প্রাইভেসি ভল্ট (RLS)',
  simulatorHeading: 'LC ও FX শক সিমুলেটর',
  scanMt700: 'MT700 / PDF স্ক্যান',
  step1Title: 'করিডর ও শক',
  step2Title: 'ক্যাশ ও রিকভারি',
  step3Title: 'ব্যাংক ব্রিফ ও সিল',
  activeHubBadge: 'সক্রিয় হাব প্রিসেট',

  atlasTitle: 'গ্লোবাল মেরিটাইম রিস্ক অ্যাটলাস',
  atlasSubtitle: '১৮ হাব · ৬ মহাদেশ',
  modeRoute: 'রুট ভিউ',
  modeHeat: 'রিস্ক হিট',
  btnExpand: 'বড় করুন',
  btnClose: 'বন্ধ করুন',
  dragToPan: 'টেনে সরান',
  liveFxLabel: 'লাইভ FX (OpenER)',
  lcRateLabel: 'LC সুদের হার',
  wbCpiLabel: 'WB মুদ্রাস্ফীতি (CPI)',
  wbTariffLabel: 'WB শুল্ক / ডিউটি',
  ecbVolLabel: 'ECB ৩০-দিন ভোল',
  volBandLabel: 'ভোল ব্যান্ড',
  benchNotePrefix: 'মডেল বেঞ্চমার্ক:',
  benchNoteSuffix: 'SHA-256 সামঞ্জস্যের জন্য পিন করা',
  riskLow: 'কম',
  riskMed: 'মাঝারি',
  riskHigh: 'বেশি',
  detourLabel: 'ঘুরপথ',
  fullscreenLegendTitle: 'ম্যাপ লেজেন্ড ও সক্রিয় চোকপয়েন্ট',
  clickChokepointHint: 'যেকোনো ডায়মন্ড পিনে (SUEZ, PANAMA, MALACCA) ক্লিক করে রুট জট টেস্ট করুন।',
  regionAll: 'সব',
  regionSouthAsia: 'দক্ষিণ এশিয়া',
  regionAsiaPacific: 'এশিয়া-প্যাসিফিক',
  regionMenaAfrica: 'মেনা ও আফ্রিকা',
  regionEurope: 'ইউরোপ',
  regionAmericas: 'আমেরিকা',
  cpNormal: 'স্বাভাবিক',
  cpRedSea: 'লোহিত সাগর',
  cpPanama: 'পানামা',
  cpMalacca: 'মালাক্কা',

  corridorsBadge: 'লাইভ ১৮-হাব গ্লোবাল রিস্ক লিডারবোর্ড',
  corridorsHeadlinePre: 'লাইভ তুলনা করুন আমদানি ঝুঁকি',
  corridorsHeadlineAccent: '৬ মহাদেশে',
  corridorsHeadlinePost: 'একসাথে।',
  corridorsDesc:
    'লাইভ OpenER FX রেট, ECB ৩০-দিনের ভোলাটিলিটি এবং World Bank CPI মুদ্রাস্ফীতি ও শুল্ক তথ্যের ভিত্তিতে তাৎক্ষণিক র‍্যাংকিং।',
  sortByLabel: 'সাজান:',
  sortRisk: 'রিস্ক স্কোর',
  sortRate: 'LC রেট',
  sortDuty: 'কাস্টমস ডিউটি',
  sortTransit: 'ট্রানজিট দিন',
  openHubBtn: 'সিমুলেট',

  methBadge: 'ইঞ্জিন, নিরাপত্তা ও খরচ আর্কিটেকচার',
  methHeadlinePre: 'AI জটিল ডকুমেন্ট পড়ে,',
  methHeadlineAccent: 'নির্ভুল নিয়ম সিদ্ধান্ত নেয়।',
  methDesc:
    'LCRadar ডকুমেন্ট বিশ্লেষণ ও আর্থিক হিসাবকে আলাদা রাখে। ১৮টি গ্লোবাল ট্রেড হাবের প্রতিটি সংখ্যা BigInt গণনা, SHA-256 সিল এবং PostgreSQL 17 Row-Level Security দ্বারা সুরক্ষিত।',
  methHealthTitle: 'লাইভ সিস্টেম হেলথ স্ট্রিপ',
  methHealthChecking: 'লাইভ ক্লাউড এন্ডপয়েন্ট যাচাই হচ্ছে...',
  methHealthIntel: 'গ্লোবাল ইন্টেল API',
  methHealthRls: 'PostgreSQL 17 RLS',
  methHealthSeal: 'SHA-256 ভেরিফায়ার',
  methHealthBedrock: 'Bedrock Nova টিয়ার',
  methPipelineTitle: '৪-ধাপের ডিটারমিনিস্টিক পাইপলাইন',
  methArchTitle: 'লাইভ AWS Amplify Gen 3 সিস্টেম আর্কিটেকচার',
  methFormulasTitle: 'মূল হিসাবের সূত্রসমূহ',
  methCostTitle: 'স্বচ্ছ লাইভ ক্লাউড রানিং খরচ',
  methTestsNote:
    '৮৪টি অটোমেটেড Vitest ইনভ্যারিয়েন্টে যাচাইকৃত (BigInt, ১৮-হাব প্রিসেট, MT700, কলিশন, Auto-Solver, SHA-256, Numeric Guardrail, i18n ও RLS)।',
};

const HI_DICT: Partial<TranslationDict> = {
  navSimulator: 'सिमुलेटर',
  navPortfolio: 'पोर्टफोलियो',
  navCorridors: 'कॉरिडोर',
  navMethodology: 'पद्धति',
  btnReport: 'रिपोर्ट',
  btnShare: 'शेयर',
  btnCopied: 'कॉपी हो गया',
  btnOpenSimulator: 'सिमुलेटर खोलें',
  btnInspectDealRoom: 'लाइव RLS डील रूम देखें',
  brandTagline: 'ग्लोबल LC कमांड',
  langMenuTitle: 'भाषा (और भाषाएं जल्द)',
  footerSummary:
    'AWS Amplify Gen 3 Managed PostgreSQL 17 RLS और Amazon Bedrock Nova के साथ सटीक Letter of Credit, FX और समुद्री जोखिम सिमुलेटर।',
  footerPlatform: 'प्लेटफ़ॉर्म',
  footerRepoStack: 'रिपॉजिटरी और स्टैक',
  footerRlsLink: 'बैंकर डील रूम (RLS डेमो)',

  whatDoesLabel: 'LCRadar क्या करता है:',
  whatDoesBody:
    'USD Letter of Credit खोलने या रोलओवर से पहले जांचें कि FX उतार-चढ़ाव, समुद्री रूट बाधा या छिपी शर्तें आपके आयात को डिफ़ॉल्ट के करीब ले जाती हैं या नहीं, सबसे कम लागत वाला समाधान निकालें और निजी मार्जिन बताए बिना बैंक को प्रमाण भेजें।',
  hubsFeedsBadge: '18 हब · 3 लाइव फ़ीड',
  tryLive: 'लाइव देखें:',
  tryScan: '1. छिपी LC शर्तें स्कैन करें',
  tryRedSea: '2. रेड सी रूट टेस्ट करें',
  tryAutoFix: '3. ऑटो-फिक्स कॉवेनेंट',
  tryVault: '4. बैंकर प्राइवेसी वॉल्ट (RLS)',
  simulatorHeading: 'LC और FX शॉक सिमुलेटर',
  scanMt700: 'MT700 / PDF स्कैन',
  step1Title: 'कॉरिडोर और शॉक',
  step2Title: 'कैश और रिकवरी',
  step3Title: 'बैंक ब्रीफ और सील',
  activeHubBadge: 'सक्रिय हब प्रीसेट',

  atlasTitle: 'ग्लोबल मैरिटाइम रिस्क एटलस',
  atlasSubtitle: '18 हब · 6 महाद्वीप',
  modeRoute: 'रूट व्यू',
  modeHeat: 'रिस्क हीट',
  btnExpand: 'बड़ा करें',
  btnClose: 'बंद करें',
  dragToPan: 'खींचकर घुमाएं',
  liveFxLabel: 'लाइव FX (OpenER)',
  lcRateLabel: 'LC ब्याज दर',
  wbCpiLabel: 'WB मुद्रास्फीति (CPI)',
  wbTariffLabel: 'WB शुल्क / ड्यूटी',
  ecbVolLabel: 'ECB 30-दिन वोल',
  volBandLabel: 'वोल बैंड',
  benchNotePrefix: 'मॉडल बेंचमार्क:',
  benchNoteSuffix: 'SHA-256 स्थिरता के लिए पिन किया गया',
  riskLow: 'कम',
  riskMed: 'मध्यम',
  riskHigh: 'उच्च',
  detourLabel: 'बदला रूट',
  fullscreenLegendTitle: 'मैप लेजेंड और सक्रिय चोकपॉइंट',
  clickChokepointHint: 'रूट बाधा देखने के लिए किसी भी डायमंड पिन (SUEZ, PANAMA, MALACCA) पर क्लिक करें।',
  regionAll: 'सभी',
  regionSouthAsia: 'दक्षिण एशिया',
  regionAsiaPacific: 'एशिया-पैसिफिक',
  regionMenaAfrica: 'मेना और अफ्रीका',
  regionEurope: 'यूरोप',
  regionAmericas: 'अमेरिका',
  cpNormal: 'सामान्य',
  cpRedSea: 'रेड सी',
  cpPanama: 'पनामा',
  cpMalacca: 'मलक्का',

  corridorsBadge: 'लाइव 18-हब ग्लोबल रिस्क लीडरबोर्ड',
  corridorsHeadlinePre: 'आयात जोखिम की लाइव तुलना करें',
  corridorsHeadlineAccent: '6 महाद्वीपों',
  corridorsHeadlinePost: 'में।',
  corridorsDesc:
    'लाइव OpenER FX दरों, ECB 30-दिन वोलैटिलिटी और World Bank CPI व टैरिफ डेटा पर आधारित रैंकिंग।',
  sortByLabel: 'क्रम:',
  sortRisk: 'रिस्क स्कोर',
  sortRate: 'LC दर',
  sortDuty: 'कस्टम ड्यूटी',
  sortTransit: 'ट्रांजिट दिन',
  openHubBtn: 'सिमुलेट',

  methBadge: 'इंजन, सुरक्षा और लागत आर्किटेक्चर',
  methHeadlinePre: 'AI जटिल दस्तावेज़ पढ़ता है,',
  methHeadlineAccent: 'सटीक नियम निर्णय लेते हैं।',
  methDesc:
    'LCRadar दस्तावेज़ निकालने और सटीक वित्तीय गणित को अलग रखता है। सभी 18 ग्लोबल ट्रेड हब के हर आंकड़े BigInt गणना, SHA-256 सील और PostgreSQL 17 Row-Level Security से सत्यापित हैं।',
  methHealthTitle: 'लाइव सिस्टम हेल्थ स्ट्रिप',
  methHealthChecking: 'लाइव क्लाउड एंडपॉइंट की जांच जारी...',
  methHealthIntel: 'ग्लोबल इंटेल API',
  methHealthRls: 'PostgreSQL 17 RLS',
  methHealthSeal: 'SHA-256 सत्यापक',
  methHealthBedrock: 'Bedrock Nova स्तर',
  methPipelineTitle: '4-चरणीय डिटरमिनिस्टिक पाइपलाइन',
  methArchTitle: 'लाइव AWS Amplify Gen 3 सिस्टम आर्किटेक्चर',
  methFormulasTitle: 'मुख्य लेखा सूत्र',
  methCostTitle: 'पारदर्शी लाइव क्लाउड लागत',
  methTestsNote:
    '84 ऑटोमेटेड Vitest परीक्षणों से सत्यापित (BigInt, 18-हब प्रीसेट, MT700, कॉलिजन, Auto-Solver, SHA-256, Numeric Guardrail, i18n और RLS)।',
};

const DICTIONARIES: Record<UiLang, Partial<TranslationDict>> = {
  en: EN_DICT,
  bn: BN_DICT,
  hi: HI_DICT,
};

export function translate(lang: UiLang, key: TranslationKey): string {
  return DICTIONARIES[lang]?.[key] ?? EN_DICT[key];
}

export function getDictionaryKeys(): TranslationKey[] {
  return Object.keys(EN_DICT) as TranslationKey[];
}

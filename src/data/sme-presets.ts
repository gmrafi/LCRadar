import type { CountryCode, LcTenorDays, SmePreset } from '../lib/types';
import { COUNTRY_BASELINES } from './country-baselines';

const FX_SCALE = 10_000n;
const BPS_SCALE = 10_000n;
const DAYS_IN_YEAR = 365n;

function divRound(num: bigint, den: bigint): bigint {
  const neg = (num < 0n) !== (den < 0n);
  const a = num < 0n ? -num : num;
  const b = den < 0n ? -den : den;
  const q = a / b;
  const r = a % b;
  const rounded = r * 2n >= b ? q + 1n : q;
  return neg && rounded !== 0n ? -rounded : rounded;
}

/**
 * 1-Click Mid-Market Importer Presets for zero-login judge exploration.
 * Values are exact integer minor units (USD cents and local currency minor units).
 * Keep these 4 canonical objects byte-exact to preserve live Postgres SHA-256 seeds.
 */
export const SME_PRESETS: SmePreset[] = [
  {
    id: 'dhaka-textile-120k',
    title: 'Dhaka Textile Importer',
    subtitle: '$120K 90-Day USD LC · BDT',
    countryCode: 'BD',
    sector: 'RMG Yarn & Dye Chemicals',
    fobUsdCents: 11_000_000n, // $110,000.00
    baseFreightUsdCents: 1_000_000n, // $10,000.00
    insuranceBps: 50n, // 0.50%
    portHandlingLocalMinor: 45_000_000n, // ৳450,000.00
    baseRevenueLocalMinor: 2_380_000_000n, // ৳23,800,000.00
    fixedOperatingExpenseLocalMinor: 220_000_000n, // ৳2,200,000.00
    baseDebtServiceLocalMinor: 160_000_000n, // ৳1,600,000.00
    startingCashLocalMinor: 650_000_000n, // ৳6,500,000.00
    defaultTenorDays: 90,
    covenantThresholdX100: 125n, // 1.25x DSCR
  },
  {
    id: 'mumbai-api-180k',
    title: 'Mumbai Industrial / API',
    subtitle: '$180K 90-Day USD LC · INR',
    countryCode: 'IN',
    sector: 'Specialty Chemicals & APIs',
    fobUsdCents: 16_500_000n, // $165,000.00
    baseFreightUsdCents: 1_500_000n, // $15,000.00
    insuranceBps: 45n, // 0.45%
    portHandlingLocalMinor: 50_000_000n, // ₹500,000.00
    baseRevenueLocalMinor: 2_420_000_000n, // ₹24,200,000.00
    fixedOperatingExpenseLocalMinor: 250_000_000n, // ₹2,500,000.00
    baseDebtServiceLocalMinor: 185_000_000n, // ₹1,850,000.00
    startingCashLocalMinor: 720_000_000n, // ₹7,200,000.00
    defaultTenorDays: 90,
    covenantThresholdX100: 125n,
  },
  {
    id: 'singapore-electronics-300k',
    title: 'Singapore Electronics Hub',
    subtitle: '$300K 90-Day USD LC · SGD',
    countryCode: 'SG',
    sector: 'Semiconductors & PCB Subassemblies',
    fobUsdCents: 27_800_000n, // $278,000.00
    baseFreightUsdCents: 2_200_000n, // $22,000.00
    insuranceBps: 35n, // 0.35%
    portHandlingLocalMinor: 1_200_000n, // S$12,000.00
    baseRevenueLocalMinor: 54_800_000n, // S$548,000.00
    fixedOperatingExpenseLocalMinor: 5_200_000n, // S$52,000.00
    baseDebtServiceLocalMinor: 3_600_000n, // S$36,000.00
    startingCashLocalMinor: 16_500_000n, // S$165,000.00
    defaultTenorDays: 90,
    covenantThresholdX100: 125n,
  },
  {
    id: 'hcmc-manufacturing-160k',
    title: 'HCMC Manufacturing Importer',
    subtitle: '$160K 120-Day USD LC · VND',
    countryCode: 'VN',
    sector: 'Precision Tooling & Components',
    fobUsdCents: 14_700_000n, // $147,000.00
    baseFreightUsdCents: 1_300_000n, // $13,000.00
    insuranceBps: 40n, // 0.40%
    portHandlingLocalMinor: 10_000_000_000n, // ₫100,000,000
    baseRevenueLocalMinor: 590_000_000_000n, // ₫5,900,000,000
    fixedOperatingExpenseLocalMinor: 55_000_000_000n, // ₫550,000,000
    baseDebtServiceLocalMinor: 42_000_000_000n, // ₫420,000,000
    startingCashLocalMinor: 170_000_000_000n, // ₫1,700,000,000
    defaultTenorDays: 120,
    covenantThresholdX100: 125n,
  },
];

interface HubTemplateSpec {
  id: string;
  countryCode: Exclude<CountryCode, 'BD' | 'IN' | 'SG' | 'VN'>;
  title: string;
  sector: string;
  fobUsdCents: bigint;
  baseFreightUsdCents: bigint;
  insuranceBps: bigint;
  defaultTenorDays: LcTenorDays;
  targetBaselineDscrX100: bigint;
}

const REGIONAL_HUB_SPECS: HubTemplateSpec[] = [
  {
    id: 'colombo-food-140k',
    countryCode: 'LK',
    title: 'Colombo Food & Grain',
    sector: 'Staple Commodities & Edible Oil',
    fobUsdCents: 12_800_000n,
    baseFreightUsdCents: 1_200_000n,
    insuranceBps: 45n,
    defaultTenorDays: 90,
    targetBaselineDscrX100: 162n,
  },
  {
    id: 'karachi-textile-130k',
    countryCode: 'PK',
    title: 'Karachi Textile & Cotton',
    sector: 'Synthetic Fiber & Dyes',
    fobUsdCents: 11_900_000n,
    baseFreightUsdCents: 1_100_000n,
    insuranceBps: 50n,
    defaultTenorDays: 90,
    targetBaselineDscrX100: 158n,
  },
  {
    id: 'bangkok-auto-180k',
    countryCode: 'TH',
    title: 'Bangkok Auto Parts',
    sector: 'EV Harnesses & Die-Cast Assemblies',
    fobUsdCents: 16_600_000n,
    baseFreightUsdCents: 1_400_000n,
    insuranceBps: 40n,
    defaultTenorDays: 90,
    targetBaselineDscrX100: 165n,
  },
  {
    id: 'busan-petrochem-240k',
    countryCode: 'KR',
    title: 'Busan Specialty Resin',
    sector: 'Petrochemicals & Industrial Polymers',
    fobUsdCents: 22_000_000n,
    baseFreightUsdCents: 2_000_000n,
    insuranceBps: 38n,
    defaultTenorDays: 90,
    targetBaselineDscrX100: 164n,
  },
  {
    id: 'tokyo-precision-260k',
    countryCode: 'JP',
    title: 'Tokyo Precision Parts',
    sector: 'Optics & Robotics Subcomponents',
    fobUsdCents: 24_000_000n,
    baseFreightUsdCents: 2_000_000n,
    insuranceBps: 35n,
    defaultTenorDays: 90,
    targetBaselineDscrX100: 162n,
  },
  {
    id: 'dubai-reexport-220k',
    countryCode: 'AE',
    title: 'Jebel Ali Re-Export',
    sector: 'Consumer Tech & HVAC Units',
    fobUsdCents: 20_200_000n,
    baseFreightUsdCents: 1_800_000n,
    insuranceBps: 38n,
    defaultTenorDays: 90,
    targetBaselineDscrX100: 166n,
  },
  {
    id: 'cairo-grain-190k',
    countryCode: 'EG',
    title: 'Cairo Grain & Mill',
    sector: 'Wheat, Pulse & Agri Inputs',
    fobUsdCents: 17_300_000n,
    baseFreightUsdCents: 1_700_000n,
    insuranceBps: 50n,
    defaultTenorDays: 90,
    targetBaselineDscrX100: 160n,
  },
  {
    id: 'mombasa-agri-125k',
    countryCode: 'KE',
    title: 'Mombasa Pharma & Agri',
    sector: 'Medical Supplies & Fertilizers',
    fobUsdCents: 11_400_000n,
    baseFreightUsdCents: 1_100_000n,
    insuranceBps: 48n,
    defaultTenorDays: 90,
    targetBaselineDscrX100: 160n,
  },
  {
    id: 'lagos-machinery-150k',
    countryCode: 'NG',
    title: 'Lagos Industrial Gear',
    sector: 'Generators & Packaging Lines',
    fobUsdCents: 13_600_000n,
    baseFreightUsdCents: 1_400_000n,
    insuranceBps: 55n,
    defaultTenorDays: 120,
    targetBaselineDscrX100: 158n,
  },
  {
    id: 'durban-mining-175k',
    countryCode: 'ZA',
    title: 'Durban Mining Tooling',
    sector: 'Drilling & Conveyor Hardware',
    fobUsdCents: 16_000_000n,
    baseFreightUsdCents: 1_500_000n,
    insuranceBps: 45n,
    defaultTenorDays: 90,
    targetBaselineDscrX100: 163n,
  },
  {
    id: 'hamburg-cnc-280k',
    countryCode: 'DE',
    title: 'Hamburg CNC Tooling',
    sector: 'Precision Industrial Machinery',
    fobUsdCents: 25_800_000n,
    baseFreightUsdCents: 2_200_000n,
    insuranceBps: 35n,
    defaultTenorDays: 90,
    targetBaselineDscrX100: 165n,
  },
  {
    id: 'istanbul-polymers-165k',
    countryCode: 'TR',
    title: 'Istanbul Polymer Trade',
    sector: 'Packaging Resins & Coatings',
    fobUsdCents: 15_100_000n,
    baseFreightUsdCents: 1_400_000n,
    insuranceBps: 45n,
    defaultTenorDays: 90,
    targetBaselineDscrX100: 158n,
  },
  {
    id: 'santos-agro-200k',
    countryCode: 'BR',
    title: 'Santos Agrochemicals',
    sector: 'Crop Inputs & Specialty Salts',
    fobUsdCents: 18_200_000n,
    baseFreightUsdCents: 1_800_000n,
    insuranceBps: 45n,
    defaultTenorDays: 120,
    targetBaselineDscrX100: 162n,
  },
  {
    id: 'manzanillo-elec-195k',
    countryCode: 'MX',
    title: 'Manzanillo Electronics',
    sector: 'Assembly Sensors & Modules',
    fobUsdCents: 17_900_000n,
    baseFreightUsdCents: 1_600_000n,
    insuranceBps: 40n,
    defaultTenorDays: 90,
    targetBaselineDscrX100: 164n,
  },
];

function buildCalibratedHubPreset(spec: HubTemplateSpec): SmePreset {
  const country = COUNTRY_BASELINES[spec.countryCode];
  const orderUsdCents = spec.fobUsdCents + spec.baseFreightUsdCents;
  const totalK = Math.round(Number(orderUsdCents) / 100_000);

  const insuranceUsdCents = divRound(orderUsdCents * spec.insuranceBps, BPS_SCALE);
  const cifUsdCents = orderUsdCents + insuranceUsdCents;
  const cifLocalMinor = divRound(cifUsdCents * country.baseFxScaled, FX_SCALE);
  const dutyLocalMinor = divRound(cifLocalMinor * country.customsDutyBps, BPS_SCALE);
  const financingLocalMinor = divRound(
    cifLocalMinor * country.baseBorrowingRateBps * BigInt(spec.defaultTenorDays),
    BPS_SCALE * DAYS_IN_YEAR
  );

  // Calibrate realistic SME local balance sheet proportional to the USD order size
  const portUsdCents = divRound(orderUsdCents * 32n, 1_000n); // ~3.2% port handling
  const opexUsdCents = divRound(orderUsdCents * 150n, 1_000n); // ~15% fixed opex
  const debtUsdCents = divRound(orderUsdCents * 110n, 1_000n); // ~11% debt service due
  const cashUsdCents = divRound(orderUsdCents * 440n, 1_000n); // ~44% opening cash reserve

  const portHandlingLocalMinor = divRound(portUsdCents * country.baseFxScaled, FX_SCALE);
  const fixedOperatingExpenseLocalMinor = divRound(opexUsdCents * country.baseFxScaled, FX_SCALE);
  const baseDebtServiceLocalMinor = divRound(debtUsdCents * country.baseFxScaled, FX_SCALE);
  const startingCashLocalMinor = divRound(cashUsdCents * country.baseFxScaled, FX_SCALE);

  const baseLandedLocalMinor =
    cifLocalMinor + dutyLocalMinor + financingLocalMinor + portHandlingLocalMinor;
  const targetCashAvail = divRound(
    baseDebtServiceLocalMinor * spec.targetBaselineDscrX100,
    100n
  );
  const baseRevenueLocalMinor =
    baseLandedLocalMinor + fixedOperatingExpenseLocalMinor + targetCashAvail;

  return {
    id: spec.id,
    title: spec.title,
    subtitle: `$${totalK}K ${spec.defaultTenorDays}-Day USD LC · ${country.currencyCode}`,
    countryCode: spec.countryCode,
    sector: spec.sector,
    fobUsdCents: spec.fobUsdCents,
    baseFreightUsdCents: spec.baseFreightUsdCents,
    insuranceBps: spec.insuranceBps,
    portHandlingLocalMinor,
    baseRevenueLocalMinor,
    fixedOperatingExpenseLocalMinor,
    baseDebtServiceLocalMinor,
    startingCashLocalMinor,
    defaultTenorDays: spec.defaultTenorDays,
    covenantThresholdX100: 125n,
  };
}

export const REGIONAL_HUB_PRESETS: SmePreset[] = REGIONAL_HUB_SPECS.map(
  buildCalibratedHubPreset
);

export const ALL_HUB_PRESETS: SmePreset[] = [
  ...SME_PRESETS,
  ...REGIONAL_HUB_PRESETS,
];

/**
 * Resolves a mathematically FX-calibrated preset for any of the 18 global trade hubs.
 * Always prioritizes an explicit presetId match, then the matching country hub preset.
 */
export function resolvePresetForCountry(
  countryCode: CountryCode,
  preferredPresetId?: string | null
): SmePreset {
  if (preferredPresetId) {
    const exact = ALL_HUB_PRESETS.find((p) => p.id === preferredPresetId);
    if (exact && exact.countryCode === countryCode) {
      return exact;
    }
  }
  const byCountry = ALL_HUB_PRESETS.find((p) => p.countryCode === countryCode);
  return byCountry ?? SME_PRESETS[0]!;
}

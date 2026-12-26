import type { SmePreset } from '../lib/types';

/**
 * 1-Click Mid-Market Importer Presets for zero-login judge exploration.
 * Values are exact integer minor units (USD cents and local currency minor units).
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

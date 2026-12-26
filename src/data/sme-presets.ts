import type { SmePreset } from '../lib/types';

/**
 * 1-Click SME Presets for zero-login judge exploration.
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
    id: 'cairo-grain-250k',
    title: 'Cairo Grain Importer',
    subtitle: '$250K 120-Day USD LC · EGP',
    countryCode: 'EG',
    sector: 'Bulk Wheat & Edible Oils',
    fobUsdCents: 22_800_000n, // $228,000.00
    baseFreightUsdCents: 2_200_000n, // $22,000.00
    insuranceBps: 60n, // 0.60%
    portHandlingLocalMinor: 35_000_000n, // E£350,000.00
    baseRevenueLocalMinor: 2_120_000_000n, // E£21,200,000.00
    fixedOperatingExpenseLocalMinor: 210_000_000n, // E£2,100,000.00
    baseDebtServiceLocalMinor: 185_000_000n, // E£1,850,000.00
    startingCashLocalMinor: 520_000_000n, // E£5,200,000.00
    defaultTenorDays: 120,
    covenantThresholdX100: 125n,
  },
  {
    id: 'colombo-pharma-85k',
    title: 'Colombo Pharma Importer',
    subtitle: '$85K 90-Day USD LC · LKR',
    countryCode: 'LK',
    sector: 'Active Pharma Ingredients',
    fobUsdCents: 7_900_000n, // $79,000.00
    baseFreightUsdCents: 600_000n, // $6,000.00
    insuranceBps: 45n, // 0.45%
    portHandlingLocalMinor: 85_000_000n, // Rs 850,000.00
    baseRevenueLocalMinor: 4_120_000_000n, // Rs 41,200,000.00
    fixedOperatingExpenseLocalMinor: 420_000_000n, // Rs 4,200,000.00
    baseDebtServiceLocalMinor: 290_000_000n, // Rs 2,900,000.00
    startingCashLocalMinor: 1_100_000_000n, // Rs 11,000,000.00
    defaultTenorDays: 90,
    covenantThresholdX100: 125n,
  },
  {
    id: 'nairobi-agri-150k',
    title: 'Nairobi Agri-Input Importer',
    subtitle: '$150K 120-Day USD LC · KES',
    countryCode: 'KE',
    sector: 'Fertilizer & Seed Inputs',
    fobUsdCents: 13_600_000n, // $136,000.00
    baseFreightUsdCents: 1_400_000n, // $14,000.00
    insuranceBps: 55n, // 0.55%
    portHandlingLocalMinor: 60_000_000n, // KSh 600,000.00
    baseRevenueLocalMinor: 3_320_000_000n, // KSh 33,200,000.00
    fixedOperatingExpenseLocalMinor: 340_000_000n, // KSh 3,400,000.00
    baseDebtServiceLocalMinor: 240_000_000n, // KSh 2,400,000.00
    startingCashLocalMinor: 820_000_000n, // KSh 8,200,000.00
    defaultTenorDays: 120,
    covenantThresholdX100: 125n,
  },
];

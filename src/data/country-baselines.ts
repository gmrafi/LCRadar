import type { CountryBaseline, CountryCode } from '../lib/types';

/**
 * Curated institutional baseline macro profiles for emerging-market import corridors.
 * All rates use fixed-point BigInt scaling to avoid IEEE-754 float drift.
 * Note: Representative baseline figures for simulation benchmarking (clearly timestamped).
 */
export const COUNTRY_BASELINES: Record<CountryCode, CountryBaseline> = {
  BD: {
    code: 'BD',
    name: 'Bangladesh',
    currencyCode: 'BDT',
    currencySymbol: '৳',
    baseFxScaled: 1_200_000n, // 120.0000 BDT/USD
    baseBorrowingRateBps: 1350n, // 13.50%
    customsDutyBps: 2500n, // 25.00%
    fxVolatilityBand: 'Medium–High (8%–14%)',
    primaryCorridor: 'Chattogram Port — East Asia / Suez',
    macroNote: 'RMG raw materials and capital goods rely heavily on 90–120 day USD sight/UPAS LCs.',
    baselineDate: 'Q4 2026 Benchmark',
  },
  EG: {
    code: 'EG',
    name: 'Egypt',
    currencyCode: 'EGP',
    currencySymbol: 'E£',
    baseFxScaled: 495_000n, // 49.5000 EGP/USD
    baseBorrowingRateBps: 2400n, // 24.00%
    customsDutyBps: 1800n, // 18.00%
    fxVolatilityBand: 'High (12%–22%)',
    primaryCorridor: 'Alexandria / Port Said — Red Sea & Med',
    macroNote: 'Grain and food importers face elevated local borrowing costs and Red Sea freight surcharges.',
    baselineDate: 'Q4 2026 Benchmark',
  },
  LK: {
    code: 'LK',
    name: 'Sri Lanka',
    currencyCode: 'LKR',
    currencySymbol: 'Rs ',
    baseFxScaled: 2_980_000n, // 298.0000 LKR/USD
    baseBorrowingRateBps: 1150n, // 11.50%
    customsDutyBps: 2000n, // 20.00%
    fxVolatilityBand: 'Medium (6%–12%)',
    primaryCorridor: 'Colombo Port — India / Singapore',
    macroNote: 'Pharmaceutical and essential food importers carry tight margins on 90-day USD credit.',
    baselineDate: 'Q4 2026 Benchmark',
  },
  KE: {
    code: 'KE',
    name: 'Kenya',
    currencyCode: 'KES',
    currencySymbol: 'KSh ',
    baseFxScaled: 1_295_000n, // 129.5000 KES/USD
    baseBorrowingRateBps: 1550n, // 15.50%
    customsDutyBps: 2200n, // 22.00%
    fxVolatilityBand: 'Medium (7%–13%)',
    primaryCorridor: 'Mombasa Port — Gulf / Asia',
    macroNote: 'Agri-input importers experience seasonal revenue lag against fixed USD LC maturities.',
    baselineDate: 'Q4 2026 Benchmark',
  },
  PK: {
    code: 'PK',
    name: 'Pakistan',
    currencyCode: 'PKR',
    currencySymbol: 'PKR ',
    baseFxScaled: 2_785_000n, // 278.5000 PKR/USD
    baseBorrowingRateBps: 1750n, // 17.50%
    customsDutyBps: 2600n, // 26.00%
    fxVolatilityBand: 'High (10%–18%)',
    primaryCorridor: 'Karachi / Port Qasim — Gulf & China',
    macroNote: 'Industrial chemical and machinery SMEs face compounding duty/VAT exposure on CIF spikes.',
    baselineDate: 'Q4 2026 Benchmark',
  },
  NG: {
    code: 'NG',
    name: 'Nigeria',
    currencyCode: 'NGN',
    currencySymbol: '₦',
    baseFxScaled: 16_000_000n, // 1,600.0000 NGN/USD
    baseBorrowingRateBps: 2800n, // 28.00%
    customsDutyBps: 2400n, // 24.00%
    fxVolatilityBand: 'Very High (15%–28%)',
    primaryCorridor: 'Apapa / Tin Can Island — Europe & Asia',
    macroNote: 'High policy rates and rapid FX repricing compress SME working-capital buffers sharply.',
    baselineDate: 'Q4 2026 Benchmark',
  },
};

export const COUNTRY_LIST: CountryBaseline[] = Object.values(COUNTRY_BASELINES);

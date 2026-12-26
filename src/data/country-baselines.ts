import type { CountryBaseline, CountryCode } from '../lib/types';

/**
 * Curated institutional baseline profiles for 7 diverse Indo-Pacific & Gulf trade hubs.
 * Covers South Asia, ASEAN, East Asia, and a USD-pegged transshipment benchmark.
 * All rates use fixed-point BigInt scaling to avoid IEEE-754 float drift.
 * Representative Q4 2026 benchmark values for simulation (not live bank quotes).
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
    macroNote: 'RMG and industrial importers rely on 90–120 day USD sight/UPAS LCs with compounding duty exposure.',
    baselineDate: 'Q4 2026 Benchmark',
  },
  IN: {
    code: 'IN',
    name: 'India',
    currencyCode: 'INR',
    currencySymbol: '₹',
    baseFxScaled: 845_000n, // 84.5000 INR/USD
    baseBorrowingRateBps: 980n, // 9.80%
    customsDutyBps: 1800n, // 18.00% (composite BCD + IGST benchmark)
    fxVolatilityBand: 'Low–Medium (3%–6%)',
    primaryCorridor: 'Nhava Sheva / Mundra — Gulf & East Asia',
    macroNote: 'Mid-market pharma, API, and engineering importers balance Buyer’s Credit rates against GST/duty timing.',
    baselineDate: 'Q4 2026 Benchmark',
  },
  SG: {
    code: 'SG',
    name: 'Singapore',
    currencyCode: 'SGD',
    currencySymbol: 'S$',
    baseFxScaled: 13_400n, // 1.3400 SGD/USD
    baseBorrowingRateBps: 460n, // 4.60%
    customsDutyBps: 900n, // 9.00% (GST benchmark on imports)
    fxVolatilityBand: 'Low (2%–4%)',
    primaryCorridor: 'Port of Singapore — Global Transshipment Hub',
    macroNote: 'Regional trade-finance benchmark: low funding costs and tight FX band make freight shocks the primary driver.',
    baselineDate: 'Q4 2026 Benchmark',
  },
  VN: {
    code: 'VN',
    name: 'Vietnam',
    currencyCode: 'VND',
    currencySymbol: '₫',
    baseFxScaled: 254_000_000n, // 25,400.0000 VND/USD
    baseBorrowingRateBps: 820n, // 8.20%
    customsDutyBps: 1000n, // 10.00%
    fxVolatilityBand: 'Low–Medium (3%–6%)',
    primaryCorridor: 'Cat Lai (HCMC) — Intra-Asia Supply Chain',
    macroNote: 'High-growth electronics and manufacturing SMEs import USD-priced subassemblies with tight working-capital turns.',
    baselineDate: 'Q4 2026 Benchmark',
  },
  TH: {
    code: 'TH',
    name: 'Thailand',
    currencyCode: 'THB',
    currencySymbol: '฿',
    baseFxScaled: 342_000n, // 34.2000 THB/USD
    baseBorrowingRateBps: 650n, // 6.50%
    customsDutyBps: 1200n, // 12.00%
    fxVolatilityBand: 'Medium (4%–8%)',
    primaryCorridor: 'Laem Chabang — Pacific & ASEAN',
    macroNote: 'Automotive parts and agri-industrial importers manage moderate FX swings across 90-day USD trade cycles.',
    baselineDate: 'Q4 2026 Benchmark',
  },
  KR: {
    code: 'KR',
    name: 'South Korea',
    currencyCode: 'KRW',
    currencySymbol: '₩',
    baseFxScaled: 13_800_000n, // 1,380.0000 KRW/USD
    baseBorrowingRateBps: 510n, // 5.10%
    customsDutyBps: 1000n, // 10.00%
    fxVolatilityBand: 'Medium (5%–9%)',
    primaryCorridor: 'Busan Port — Trans-Pacific & Asia',
    macroNote: 'Industrial component buyers operate on razor-thin margins sensitive to KRW moves and ocean freight spikes.',
    baselineDate: 'Q4 2026 Benchmark',
  },
  AE: {
    code: 'AE',
    name: 'UAE',
    currencyCode: 'AED',
    currencySymbol: 'AED ',
    baseFxScaled: 36_725n, // 3.6725 AED/USD (USD peg)
    baseBorrowingRateBps: 620n, // 6.20%
    customsDutyBps: 1000n, // 10.00% (duty + VAT benchmark)
    fxVolatilityBand: 'Pegged (<0.5%)',
    primaryCorridor: 'Jebel Ali Port — Red Sea / Europe / Asia',
    macroNote: 'USD-pegged transshipment hub: minimal FX risk isolates pure maritime freight and borrowing-rate stress.',
    baselineDate: 'Q4 2026 Benchmark',
  },
  JP: {
    code: 'JP',
    name: 'Japan',
    currencyCode: 'JPY',
    currencySymbol: '¥',
    baseFxScaled: 1_520_000n, // 152.0000 JPY/USD
    baseBorrowingRateBps: 180n, // 1.80%
    customsDutyBps: 1000n, // 10.00% (consumption tax + duty benchmark)
    fxVolatilityBand: 'Medium (6%–10%)',
    primaryCorridor: 'Yokohama / Tokyo — Trans-Pacific',
    macroNote: 'Low local funding cost contrasts sharply with USD/JPY volatility on imported raw materials and energy.',
    baselineDate: 'Q4 2026 Benchmark',
  },
  DE: {
    code: 'DE',
    name: 'Germany',
    currencyCode: 'EUR',
    currencySymbol: '€',
    baseFxScaled: 9_200n, // 0.9200 EUR/USD
    baseBorrowingRateBps: 420n, // 4.20%
    customsDutyBps: 1900n, // 19.00% (EU import VAT benchmark)
    fxVolatilityBand: 'Low–Medium (4%–7%)',
    primaryCorridor: 'Port of Hamburg — Asia–Europe Suez / Cape',
    macroNote: 'European industrial benchmark illustrating Cape of Good Hope freight rerouting and EUR/USD import exposure.',
    baselineDate: 'Q4 2026 Benchmark',
  },
};

export const COUNTRY_LIST: CountryBaseline[] = Object.values(COUNTRY_BASELINES);

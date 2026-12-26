export const CORRIDOR_CODES = [
  'BD',
  'IN',
  'LK',
  'PK',
  'SG',
  'VN',
  'TH',
  'KR',
  'JP',
  'AE',
  'EG',
  'KE',
  'NG',
  'ZA',
  'DE',
  'TR',
  'BR',
  'MX',
] as const;

export type CountryCode = (typeof CORRIDOR_CODES)[number];

export type CovenantStatus = 'SAFE' | 'WATCHLIST' | 'BREACH';

export type LcTenorDays = 60 | 90 | 120 | 180;

export type ChokepointId = 'normal' | 'red-sea' | 'panama' | 'malacca';

export interface CountryBaseline {
  code: CountryCode;
  iso3: string;
  isoNumeric: string;
  region: 'South Asia' | 'Asia-Pacific' | 'MENA & Africa' | 'Europe' | 'Americas';
  name: string;
  currencyCode: string;
  currencySymbol: string;
  /** Exchange rate scaled by 10_000 (e.g., 124.9400 BDT/USD = 1_249_400n) */
  baseFxScaled: bigint;
  /** Annual local working-capital borrowing rate in bps (e.g., 1350 = 13.50%) */
  baseBorrowingRateBps: bigint;
  /** Typical customs duty + VAT composite in bps on CIF (e.g., 2500 = 25.00%) */
  customsDutyBps: bigint;
  /** 90-day historical FX volatility band label */
  fxVolatilityBand: string;
  /** Primary maritime import corridor */
  primaryCorridor: string;
  /** Destination port coordinates [lon, lat] */
  portCoords: [number, number];
  /** Primary supplier origin coordinates [lon, lat] */
  originCoords: [number, number];
  originPortName: string;
  /** Base maritime transit days */
  baseTransitDays: number;
  /** Short institutional context note */
  macroNote: string;
  /** Data snapshot label */
  baselineDate: string;
}

export interface GlobalIntelPayload {
  updatedAt: string;
  sources: {
    openErLive: boolean;
    openErAsOf: string | null;
    ecbLive: boolean;
    ecbAsOf: string | null;
    worldBankCpiLive: boolean;
    worldBankTariffLive: boolean;
  };
  fxRates: Record<string, { rate: number; source: 'open-er-live' | 'ecb-live' | 'baseline' }>;
  realizedVol30dPct: Record<string, number>;
  worldBankCpi: Record<string, { value: number; year: string }>;
  worldBankTariff: Record<string, { value: number; year: string }>;
}

export interface SmePreset {
  id: string;
  title: string;
  subtitle: string;
  countryCode: CountryCode;
  sector: string;
  fobUsdCents: bigint;
  baseFreightUsdCents: bigint;
  insuranceBps: bigint;
  portHandlingLocalMinor: bigint;
  baseRevenueLocalMinor: bigint;
  fixedOperatingExpenseLocalMinor: bigint;
  baseDebtServiceLocalMinor: bigint;
  startingCashLocalMinor: bigint;
  defaultTenorDays: LcTenorDays;
  covenantThresholdX100: bigint;
}

export interface ShockParameters {
  fxDepreciationBps: number;
  freightSurgeBps: number;
  localRateShiftBps: number;
  lcTenorDays: LcTenorDays;
  toleranceBps?: number;
  clauseFeeUsdCents?: number;
  customFobUsdCents?: string;
  lcReference?: string;
}

export interface RecoveryLevers {
  pricePassThroughBps: number;
  cashBufferInjectionLocalMinor: bigint;
  tenorExtensionDays: 0 | 30 | 60;
}

export interface LedgerEntry {
  step: number;
  label: string;
  formula: string;
  rawValue: string;
  unit: string;
}

export interface WaterfallMilestone {
  day: number;
  label: string;
  event: string;
  cashDeltaLocalMinor: bigint;
  cumulativeCashLocalMinor: bigint;
}

export interface ScenarioMetrics {
  effectiveFxScaled: bigint;
  effectiveRateBps: bigint;
  financingDays: number;
  freightUsdCents: bigint;
  insuranceUsdCents: bigint;
  cifUsdCents: bigint;
  cifLocalMinor: bigint;
  customsDutyLocalMinor: bigint;
  lcFinancingCostLocalMinor: bigint;
  totalLandedCostLocalMinor: bigint;
  totalLandedCostUsdCents: bigint;
  revenueLocalMinor: bigint;
  grossMarginLocalMinor: bigint;
  availableDebtServiceLocalMinor: bigint;
  debtServiceDueLocalMinor: bigint;
  dscrX100: bigint;
  covenantStatus: CovenantStatus;
  breakevenFxScaled: bigint;
  cashRunwayDays: number;
  waterfall: WaterfallMilestone[];
  proofLedger: LedgerEntry[];
}

export interface SimulationResult {
  countryCode: CountryCode;
  currencyCode: string;
  baseline: ScenarioMetrics;
  shocked: ScenarioMetrics;
  mitigated: ScenarioMetrics;
  landedCostDeltaUsdCents: bigint;
  landedCostDeltaLocalMinor: bigint;
  mitigatedCostDeltaLocalMinor: bigint;
  dscrDeltaX100: bigint;
  covenantRecovered: boolean;
  safeFrontier: FrontierCell[][];
}

export interface FrontierCell {
  fxDepreciationBps: number;
  freightSurgeBps: number;
  dscrX100: bigint;
  covenantStatus: CovenantStatus;
}

export interface PlaybookBullet {
  title: string;
  action: string;
  metricImpact: string;
}

export interface CfoPlaybook {
  source: 'bedrock' | 'deterministic-fallback';
  headline: string;
  bullets: [PlaybookBullet, PlaybookBullet, PlaybookBullet];
  bankerMemoSummary: string;
}

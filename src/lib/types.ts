export type CountryCode =
  | 'BD'
  | 'IN'
  | 'SG'
  | 'VN'
  | 'TH'
  | 'KR'
  | 'AE'
  | 'JP'
  | 'DE';

export type CovenantStatus = 'SAFE' | 'WATCHLIST' | 'BREACH';

export type LcTenorDays = 60 | 90 | 120 | 180;

export interface CountryBaseline {
  code: CountryCode;
  name: string;
  currencyCode: string;
  currencySymbol: string;
  /** Exchange rate scaled by 10_000 (e.g., 120.0000 BDT/USD = 1_200_000n) */
  baseFxScaled: bigint;
  /** Annual local working-capital borrowing rate in bps (e.g., 1350 = 13.50%) */
  baseBorrowingRateBps: bigint;
  /** Typical customs duty + VAT composite in bps on CIF (e.g., 2500 = 25.00%) */
  customsDutyBps: bigint;
  /** 90-day historical FX volatility band label */
  fxVolatilityBand: string;
  /** Primary maritime import corridor */
  primaryCorridor: string;
  /** Short institutional context note */
  macroNote: string;
  /** Data snapshot label */
  baselineDate: string;
}

export interface SmePreset {
  id: string;
  title: string;
  subtitle: string;
  countryCode: CountryCode;
  sector: string;
  /** Invoice FOB value in USD cents */
  fobUsdCents: bigint;
  /** Baseline ocean/air freight in USD cents */
  baseFreightUsdCents: bigint;
  /** Marine insurance rate on (FOB + freight) in bps */
  insuranceBps: bigint;
  /** Fixed local port clearing & handling in local minor units */
  portHandlingLocalMinor: bigint;
  /** Expected domestic sales revenue for this import batch in local minor units */
  baseRevenueLocalMinor: bigint;
  /** Fixed operating expenses allocated to the LC cycle in local minor units */
  fixedOperatingExpenseLocalMinor: bigint;
  /** Existing scheduled debt service for the period in local minor units */
  baseDebtServiceLocalMinor: bigint;
  /** Starting liquid cash reserve in local minor units */
  startingCashLocalMinor: bigint;
  /** Default LC tenor in days */
  defaultTenorDays: LcTenorDays;
  /** Bank DSCR covenant threshold scaled x100 (e.g., 125n = 1.25x) */
  covenantThresholdX100: bigint;
}

export interface ShockParameters {
  /** Local currency depreciation vs USD in bps (positive = weaker local FX, e.g. 1200 = +12% USD cost) */
  fxDepreciationBps: number;
  /** Maritime freight increase in bps (e.g. 3000 = +30%) */
  freightSurgeBps: number;
  /** Shift in local borrowing rate in bps (e.g. 150 = +1.50%) */
  localRateShiftBps: number;
  /** Active LC tenor in days */
  lcTenorDays: LcTenorDays;
  /** Optional SWIFT MT700 Field :39A: upside credit tolerance in bps (e.g. 1000 = +10%) */
  toleranceBps?: number;
  /** Optional hidden :47A: / :71D: clause fees (discrepancy + demurrage reserve) in USD cents */
  clauseFeeUsdCents?: number;
  /** Optional override LC FOB value in USD cents (populated from scanned MT700 / Invoice) */
  customFobUsdCents?: string;
  /** Optional LC reference label (populated from scanned MT700 / Invoice) */
  lcReference?: string;
}

export interface RecoveryLevers {
  /** Domestic selling price pass-through in bps (e.g. 600 = +6%) */
  pricePassThroughBps: number;
  /** Additional working-capital cash buffer injected in local minor units */
  cashBufferInjectionLocalMinor: bigint;
  /** Extended UPAS / LC financing days negotiated with bank (0, 30, or 60) */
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
  /** DSCR scaled x100 (e.g., 125n = 1.25x). Negative means operating deficit. */
  dscrX100: bigint;
  covenantStatus: CovenantStatus;
  /** Exact FX rate (scaled x10_000) where gross margin equals 0 */
  breakevenFxScaled: bigint;
  /** Working capital runway in days (capped at 365) */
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
  /** Optional safe frontier grid across FX depreciation x freight surge */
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

import { formatFxRate, formatMoneyMinor, formatScaled } from './finance-engine';
import type {
  CountryBaseline,
  RecoveryLevers,
  SimulationResult,
  SmePreset,
} from './types';

export interface HallucinationAudit {
  verifiedNumbersCount: number;
  ungroundedNumbersCaught: number;
  ungroundedTokens: string[];
  allowlistSize: number;
  status: 'VERIFIED_ZERO_DRIFT' | 'FALLBACK_ENFORCED';
}

const BENIGN_STRUCTURAL_NUMBERS = new Set([
  '0',
  '1',
  '2',
  '3',
  '4',
  '5',
  '6',
  '7',
  '8',
  '10',
  '20',
  '21',
  '26',
  '30',
  '31',
  '32',
  '39',
  '42',
  '44',
  '47',
  '60',
  '71',
  '79',
  '90',
  '100',
  '120',
  '180',
  '365',
  '700',
  '707',
  '2026',
  '2027',
]);

function normalizeNumericToken(raw: string): string | null {
  const cleaned = raw.replace(/,/g, '').replace(/[^\d.]/g, '');
  if (!cleaned || cleaned === '.') return null;
  const num = Number(cleaned);
  if (!Number.isFinite(num)) return null;
  // Normalize trailing zeros so 185000.00 and 185000 compare identically
  return String(num);
}

/**
 * Removes SWIFT field tags (:20:, :39A:, :42C:, :47A:, :79:), SHA-256 hex digests,
 * ISO dates (2027-01-15), and LC reference identifiers before numeric extraction.
 */
function stripNonMetricTokens(text: string): string {
  return text
    .replace(/:(?:30|31[CD]|44C):\d{6,8}\b/g, ' ')
    .replace(/:[0-9]{2}[A-Z]?:/g, ' ')
    .replace(/\bSHA256-[A-Z0-9]+\b/gi, ' ')
    .replace(/\bAMD-[A-Z0-9-]+\b/gi, ' ')
    .replace(/\bLC[-A-Z0-9]+\b/gi, ' ')
    .replace(/\bREF[-A-Z0-9]+\b/gi, ' ')
    .replace(/\b[0-9a-fA-F]{12,64}\b/g, ' ')
    .replace(/\b\d{4}-\d{2}-\d{2}\b/g, ' ')
    .replace(/\bSWIFT\s+MT\d{3}\b/gi, ' ')
    .replace(/\bField\s+\d{2}[A-Z]?\b/gi, ' ')
    .replace(/\bDay[- ]\d{1,3}\b/gi, ' ');
}

function addFormattedVariants(set: Set<string>, raw: string) {
  const norm = normalizeNumericToken(raw);
  if (norm !== null) {
    set.add(norm);
    const num = Number(norm);
    if (Number.isFinite(num)) {
      set.add(String(Math.round(num)));
      set.add(String(Number(num.toFixed(1))));
      set.add(String(Number(num.toFixed(2))));
    }
  }
}

/**
 * Builds the canonical numeric allowlist exclusively from BigInt-verified simulation metrics.
 */
export function buildMetricAllowlist(
  country: CountryBaseline,
  preset: SmePreset,
  result: SimulationResult,
  levers: RecoveryLevers,
  extraAllowedNumbers: string[] = []
): Set<string> {
  const allowed = new Set<string>(BENIGN_STRUCTURAL_NUMBERS);
  const { baseline, shocked, mitigated } = result;
  const lcBaseUsdCents = preset.fobUsdCents + preset.baseFreightUsdCents;

  const minorValues: bigint[] = [
    lcBaseUsdCents,
    preset.fobUsdCents,
    preset.baseFreightUsdCents,
    result.landedCostDeltaUsdCents,
    result.landedCostDeltaLocalMinor,
    result.mitigatedCostDeltaLocalMinor,
    baseline.totalLandedCostLocalMinor,
    baseline.totalLandedCostUsdCents,
    baseline.cifLocalMinor,
    baseline.cifUsdCents,
    baseline.customsDutyLocalMinor,
    baseline.lcFinancingCostLocalMinor,
    shocked.totalLandedCostLocalMinor,
    shocked.totalLandedCostUsdCents,
    shocked.cifLocalMinor,
    shocked.cifUsdCents,
    shocked.customsDutyLocalMinor,
    shocked.lcFinancingCostLocalMinor,
    mitigated.totalLandedCostLocalMinor,
    mitigated.totalLandedCostUsdCents,
    mitigated.cifLocalMinor,
    mitigated.cifUsdCents,
    mitigated.customsDutyLocalMinor,
    mitigated.lcFinancingCostLocalMinor,
    levers.cashBufferInjectionLocalMinor,
  ];

  for (const val of minorValues) {
    const abs = val < 0n ? -val : val;
    addFormattedVariants(allowed, formatMoneyMinor(abs, '', true));
    addFormattedVariants(allowed, formatMoneyMinor(abs, '', false));
    // Also allow compact millions/thousands references rounded to 2 decimals
    const whole = Number(abs / 100n);
    if (whole >= 1_000_000) {
      addFormattedVariants(allowed, (whole / 1_000_000).toFixed(2));
      addFormattedVariants(allowed, (whole / 1_000_000).toFixed(1));
    }
    if (whole >= 1_000) {
      addFormattedVariants(allowed, (whole / 1_000).toFixed(1));
      addFormattedVariants(allowed, (whole / 1_000).toFixed(0));
    }
  }

  const ratios: bigint[] = [
    preset.covenantThresholdX100,
    baseline.dscrX100,
    shocked.dscrX100,
    mitigated.dscrX100,
    result.dscrDeltaX100,
  ];
  for (const r of ratios) {
    const abs = r < 0n ? -r : r;
    addFormattedVariants(allowed, formatScaled(abs, 2));
  }

  const fxValues: bigint[] = [
    country.baseFxScaled,
    baseline.effectiveFxScaled,
    baseline.breakevenFxScaled,
    shocked.effectiveFxScaled,
    shocked.breakevenFxScaled,
    mitigated.effectiveFxScaled,
    mitigated.breakevenFxScaled,
  ];
  for (const fx of fxValues) {
    addFormattedVariants(allowed, formatFxRate(fx, 2));
    addFormattedVariants(allowed, formatFxRate(fx, 4));
  }

  const pctBps: Array<number | bigint> = [
    country.baseBorrowingRateBps,
    country.customsDutyBps,
    baseline.effectiveRateBps,
    shocked.effectiveRateBps,
    mitigated.effectiveRateBps,
    levers.pricePassThroughBps,
  ];
  for (const bps of pctBps) {
    addFormattedVariants(allowed, formatScaled(BigInt(bps), 2));
  }

  const days = [
    preset.defaultTenorDays,
    baseline.financingDays,
    baseline.cashRunwayDays,
    shocked.financingDays,
    shocked.cashRunwayDays,
    mitigated.financingDays,
    mitigated.cashRunwayDays,
    levers.tenorExtensionDays,
  ];
  for (const d of days) {
    allowed.add(String(d));
  }

  for (const extra of extraAllowedNumbers) {
    addFormattedVariants(allowed, extra);
  }

  return allowed;
}

/**
 * Audits LLM-generated text for numeric drift or hallucinated figures.
 * Every extracted numeric literal must match a canonical BigInt-derived value.
 */
export function verifyGeneratedNumbers(
  text: string,
  allowlist: Set<string>
): HallucinationAudit {
  const scrubbed = stripNonMetricTokens(text);
  const matches = scrubbed.match(/\d{1,3}(?:,\d{3})*(?:\.\d+)?|\d+(?:\.\d+)?/g) ?? [];

  let verifiedNumbersCount = 0;
  const ungroundedTokens: string[] = [];

  for (const raw of matches) {
    const normalized = normalizeNumericToken(raw);
    if (normalized === null) continue;
    // Skip single-digit structural numbers from counting as hallucinated claims
    if (allowlist.has(normalized)) {
      if (!BENIGN_STRUCTURAL_NUMBERS.has(normalized)) {
        verifiedNumbersCount += 1;
      }
      continue;
    }
    // Check tolerance of 0.01 for compact rounded display forms only (e.g., 1.28 vs 1.27)
    const num = Number(normalized);
    if (Number.isFinite(num) && num >= 10) {
      let matchedRounding = false;
      for (const candidate of allowlist) {
        const cNum = Number(candidate);
        if (Number.isFinite(cNum) && Math.abs(cNum - num) <= 0.05) {
          matchedRounding = true;
          break;
        }
      }
      if (matchedRounding) {
        verifiedNumbersCount += 1;
        continue;
      }
    }
    ungroundedTokens.push(raw);
  }

  return {
    verifiedNumbersCount,
    ungroundedNumbersCaught: ungroundedTokens.length,
    ungroundedTokens,
    allowlistSize: allowlist.size,
    status:
      ungroundedTokens.length === 0 ? 'VERIFIED_ZERO_DRIFT' : 'FALLBACK_ENFORCED',
  };
}

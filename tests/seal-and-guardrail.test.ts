import { describe, expect, it } from 'vitest';
import { COUNTRY_BASELINES } from '@/data/country-baselines';
import { SME_PRESETS } from '@/data/sme-presets';
import { formatFxRate, formatScaled, runLcSimulation } from '@/lib/finance-engine';
import {
  buildMetricAllowlist,
  verifyGeneratedNumbers,
} from '@/lib/numeric-guardrail';
import {
  canonicalStringify,
  computeAiCacheKey,
  computeLedgerSeal,
  verifyLedgerSeal,
} from '@/lib/seal';

describe('SHA-256 Proof Seal & Bedrock Numeric Hallucination Guardrail', () => {
  const country = COUNTRY_BASELINES.BD;
  const preset = SME_PRESETS[0]!;
  const shock = {
    fxDepreciationBps: 1200,
    freightSurgeBps: 3000,
    localRateShiftBps: 150,
    lcTenorDays: 90 as const,
  };
  const levers = {
    pricePassThroughBps: 600,
    cashBufferInjectionLocalMinor: 150_000_000n,
    tenorExtensionDays: 30 as const,
  };
  const result = runLcSimulation(country, preset, shock, levers);

  it('produces identical canonical JSON regardless of key order', () => {
    const a = canonicalStringify({ z: 1, a: { d: 4, b: 2 } });
    const b = canonicalStringify({ a: { b: 2, d: 4 }, z: 1 });
    expect(a).toBe(b);
  });

  it('serializes BigInt cleanly inside canonical JSON', () => {
    expect(canonicalStringify({ amt: 18500000n })).toBe('{"amt":"18500000"}');
  });

  it('verifies untampered SHA-256 ledger seal byte-for-byte', () => {
    const payload = {
      corridorCode: 'BD',
      currencyCode: 'BDT',
      lcReference: 'LCBD2027-88412',
      lcFaceAmountMinor: '12000000',
      toleranceBps: 1000,
      tenorDays: 90,
      fxShockBps: 1200,
      freightShockBps: 3000,
      rateShockBps: 150,
      postShockDscrBps: Number(result.shocked.dscrX100) * 100,
      breakevenFxScaled: result.shocked.breakevenFxScaled.toString(),
      covenantStatus: result.shocked.covenantStatus,
      recommendedTenorExtDays: 30,
      recommendedPricePassBps: 600,
      fxRateSource: 'BASELINE',
      ledgerSteps: result.shocked.proofLedger,
    };
    const seal = computeLedgerSeal(payload);
    expect(seal.sha256Hash).toHaveLength(64);
    expect(verifyLedgerSeal(payload, seal.sha256Hash).verified).toBe(true);
  });

  it('detects a single-cent tamper immediately via SHA-256 mismatch', () => {
    const payload = {
      corridorCode: 'BD',
      currencyCode: 'BDT',
      lcReference: 'LCBD2027-88412',
      lcFaceAmountMinor: '12000000',
      toleranceBps: 0,
      tenorDays: 90,
      fxShockBps: 1200,
      freightShockBps: 3000,
      rateShockBps: 150,
      postShockDscrBps: -1300,
      breakevenFxScaled: '1467700',
      covenantStatus: 'BREACH',
      recommendedTenorExtDays: 0,
      recommendedPricePassBps: 0,
      fxRateSource: 'BASELINE',
      ledgerSteps: result.shocked.proofLedger,
    };
    const seal = computeLedgerSeal(payload);
    const tampered = { ...payload, lcFaceAmountMinor: '12000001' };
    expect(verifyLedgerSeal(tampered, seal.sha256Hash).verified).toBe(false);
  });

  it('rejects malformed or truncated hash strings', () => {
    const payload = {
      corridorCode: 'SG',
      currencyCode: 'SGD',
      lcReference: 'LC-SG-1',
      lcFaceAmountMinor: '1000000',
      toleranceBps: 0,
      tenorDays: 60,
      fxShockBps: 0,
      freightShockBps: 0,
      rateShockBps: 0,
      postShockDscrBps: 15000,
      breakevenFxScaled: '13000',
      covenantStatus: 'SAFE',
      recommendedTenorExtDays: 0,
      recommendedPricePassBps: 0,
      fxRateSource: 'ECB',
      ledgerSteps: [],
    };
    expect(verifyLedgerSeal(payload, 'deadbeef').verified).toBe(false);
  });

  it('produces distinct AI cache keys for different purposes or languages', () => {
    const k1 = computeAiCacheKey('MT707_BRIEF', 'nova-micro', { lang: 'en' });
    const k2 = computeAiCacheKey('MT707_BRIEF', 'nova-micro', { lang: 'bn' });
    const k3 = computeAiCacheKey('MT700_EXTRACT', 'nova-micro', { lang: 'en' });
    expect(k1).not.toBe(k2);
    expect(k1).not.toBe(k3);
  });

  it('passes numeric guardrail for grounded outputs matching BigInt ledger', () => {
    const allowlist = buildMetricAllowlist(country, preset, result, levers);
    const text = `Post-shock DSCR is ${formatScaled(result.shocked.dscrX100, 2)}x and breakeven FX is ${formatFxRate(result.shocked.breakevenFxScaled, 2)} BDT/USD.`;
    const audit = verifyGeneratedNumbers(text, allowlist);
    expect(audit.ungroundedNumbersCaught).toBe(0);
    expect(audit.status).toBe('VERIFIED_ZERO_DRIFT');
    expect(audit.verifiedNumbersCount).toBeGreaterThanOrEqual(2);
  });

  it('catches injected hallucinated DSCR ratio immediately', () => {
    const allowlist = buildMetricAllowlist(country, preset, result, levers);
    const hallucinated = `Post-shock DSCR magically improved to 3.97x with zero risk.`;
    const audit = verifyGeneratedNumbers(hallucinated, allowlist);
    expect(audit.ungroundedNumbersCaught).toBeGreaterThanOrEqual(1);
    expect(audit.ungroundedTokens).toContain('3.97');
    expect(audit.status).toBe('FALLBACK_ENFORCED');
  });

  it('catches fabricated currency figures like $999,999 immediately', () => {
    const allowlist = buildMetricAllowlist(country, preset, result, levers);
    const hallucinated = `You can borrow $999,999 easily under Field :39A:.`;
    const audit = verifyGeneratedNumbers(hallucinated, allowlist);
    expect(audit.ungroundedNumbersCaught).toBeGreaterThanOrEqual(1);
    expect(audit.status).toBe('FALLBACK_ENFORCED');
  });

  it('ignores SWIFT field tags (:20:, :30:YYMMDD, :39A:, :47A:) and ISO dates safely', () => {
    const allowlist = buildMetricAllowlist(country, preset, result, levers);
    const swift = `:20:AMD-LCBD2027-884 :21:LCBD2027-88412 :30:261226 :39A: :47A: :79: DATE 2027-01-15 SHA256-BF51B08162B7 DSCR ${formatScaled(result.shocked.dscrX100, 2)}x`;
    const audit = verifyGeneratedNumbers(swift, allowlist);
    expect(audit.ungroundedNumbersCaught).toBe(0);
    expect(audit.status).toBe('VERIFIED_ZERO_DRIFT');
  });
});

import { describe, expect, it } from 'vitest';
import { COUNTRY_BASELINES, COUNTRY_LIST } from '../src/data/country-baselines';
import { CRISIS_SCENARIOS } from '../src/data/crisis-scenarios';
import { SME_PRESETS } from '../src/data/sme-presets';
import { formatCorridorCompact, getDisplayDecimals } from '../src/lib/currency';
import {
  classifyCovenant,
  computeScenarioMetrics,
  divRoundHalfUp,
  formatFxRate,
  runLcSimulation,
  ZERO_LEVERS,
} from '../src/lib/finance-engine';
import { buildDeterministicMt707Bundle } from '../src/lib/mt707-fallback';
import { buildDeterministicPlaybook } from '../src/lib/playbook-fallback';

const dhakaPreset = SME_PRESETS[0]!;
const bd = COUNTRY_BASELINES.BD;

describe('divRoundHalfUp (BigInt exact rounding)', () => {
  it('rounds half away from zero deterministically', () => {
    expect(divRoundHalfUp(5n, 2n)).toBe(3n);
    expect(divRoundHalfUp(-5n, 2n)).toBe(-3n);
    expect(divRoundHalfUp(4n, 2n)).toBe(2n);
    expect(divRoundHalfUp(1n, 3n)).toBe(0n);
    expect(divRoundHalfUp(2n, 3n)).toBe(1n);
  });

  it('throws on zero denominator', () => {
    expect(() => divRoundHalfUp(100n, 0n)).toThrow('Division by zero');
  });
});

describe('Deterministic LC accounting invariants', () => {
  it('preserves exact additive identity for total landed cost (zero float drift)', () => {
    const result = runLcSimulation(bd, dhakaPreset, {
      fxDepreciationBps: 1200,
      freightSurgeBps: 3000,
      localRateShiftBps: 150,
      lcTenorDays: 90,
    });

    const m = result.shocked;
    expect(m.totalLandedCostLocalMinor).toBe(
      m.cifLocalMinor +
        m.customsDutyLocalMinor +
        m.lcFinancingCostLocalMinor +
        dhakaPreset.portHandlingLocalMinor
    );
    expect(m.grossMarginLocalMinor).toBe(
      m.revenueLocalMinor - m.totalLandedCostLocalMinor
    );
    expect(m.availableDebtServiceLocalMinor).toBe(
      m.grossMarginLocalMinor - dhakaPreset.fixedOperatingExpenseLocalMinor
    );
    expect(m.proofLedger.length).toBe(8);
  });

  it('produces zero landed cost delta when shocks are zero', () => {
    const result = runLcSimulation(bd, dhakaPreset, {
      fxDepreciationBps: 0,
      freightSurgeBps: 0,
      localRateShiftBps: 0,
      lcTenorDays: 90,
    });

    expect(result.landedCostDeltaLocalMinor).toBe(0n);
    expect(result.landedCostDeltaUsdCents).toBe(0n);
    expect(result.baseline.covenantStatus).toBe('SAFE');
  });

  it('validates closed-form Breakeven FX rate drives gross margin near zero', () => {
    const shocked = computeScenarioMetrics(
      bd,
      dhakaPreset,
      {
        fxDepreciationBps: 1000,
        freightSurgeBps: 2000,
        localRateShiftBps: 100,
        lcTenorDays: 90,
      },
      ZERO_LEVERS
    );

    const countryAtBreakeven = {
      ...bd,
      baseFxScaled: shocked.breakevenFxScaled,
    };
    const atBreakeven = computeScenarioMetrics(
      countryAtBreakeven,
      dhakaPreset,
      {
        fxDepreciationBps: 0,
        freightSurgeBps: 2000,
        localRateShiftBps: 100,
        lcTenorDays: 90,
      },
      ZERO_LEVERS
    );

    const tolerance = dhakaPreset.baseRevenueLocalMinor / 10_000n;
    const absMargin =
      atBreakeven.grossMarginLocalMinor < 0n
        ? -atBreakeven.grossMarginLocalMinor
        : atBreakeven.grossMarginLocalMinor;
    expect(absMargin <= tolerance).toBe(true);
  });

  it('classifies covenant thresholds strictly', () => {
    expect(classifyCovenant(125n, 125n)).toBe('SAFE');
    expect(classifyCovenant(124n, 125n)).toBe('WATCHLIST');
    expect(classifyCovenant(100n, 125n)).toBe('WATCHLIST');
    expect(classifyCovenant(99n, 125n)).toBe('BREACH');
    expect(classifyCovenant(-40n, 125n)).toBe('BREACH');
  });

  it('models multiplicative customs compounding under FX + freight shock', () => {
    const result = runLcSimulation(bd, dhakaPreset, {
      fxDepreciationBps: 1200,
      freightSurgeBps: 3000,
      localRateShiftBps: 150,
      lcTenorDays: 90,
    });

    expect(result.shocked.cifLocalMinor > result.baseline.cifLocalMinor).toBe(true);
    expect(
      result.shocked.customsDutyLocalMinor > result.baseline.customsDutyLocalMinor
    ).toBe(true);
    expect(result.shocked.dscrX100 < result.baseline.dscrX100).toBe(true);
  });

  it('prices Field :39A: +10% credit tolerance surge cleanly into CIF and landed cost', () => {
    const noTol = runLcSimulation(bd, dhakaPreset, {
      fxDepreciationBps: 500,
      freightSurgeBps: 0,
      localRateShiftBps: 0,
      lcTenorDays: 90,
      toleranceBps: 0,
    });
    const withTol = runLcSimulation(bd, dhakaPreset, {
      fxDepreciationBps: 500,
      freightSurgeBps: 0,
      localRateShiftBps: 0,
      lcTenorDays: 90,
      toleranceBps: 1000,
    });

    expect(withTol.shocked.cifUsdCents > noTol.shocked.cifUsdCents).toBe(true);
    expect(withTol.shocked.dscrX100 < noTol.shocked.dscrX100).toBe(true);
  });

  it('adds hidden :47A: discrepancy and demurrage clause fees strictly in USD cents', () => {
    const base = runLcSimulation(bd, dhakaPreset, {
      fxDepreciationBps: 0,
      freightSurgeBps: 0,
      localRateShiftBps: 0,
      lcTenorDays: 90,
      clauseFeeUsdCents: 0,
    });
    const withFees = runLcSimulation(bd, dhakaPreset, {
      fxDepreciationBps: 0,
      freightSurgeBps: 0,
      localRateShiftBps: 0,
      lcTenorDays: 90,
      clauseFeeUsdCents: 105_000, // $1,050.00 hidden fees
    });

    expect(withFees.shocked.cifUsdCents - base.shocked.cifUsdCents).toBe(105_000n);
  });

  it('enforces exact waterfall conservation: openingCash + sum(deltas) === closingCash', () => {
    const res = runLcSimulation(bd, dhakaPreset, {
      fxDepreciationBps: 1200,
      freightSurgeBps: 3000,
      localRateShiftBps: 150,
      lcTenorDays: 90,
    });
    const sumDeltas = res.shocked.waterfall.reduce(
      (sum, pt) => sum + pt.cashDeltaLocalMinor,
      0n
    );
    const closing = res.shocked.waterfall[res.shocked.waterfall.length - 1]!.cumulativeCashLocalMinor;
    expect(dhakaPreset.startingCashLocalMinor + sumDeltas).toBe(closing);
  });

  it('handles extreme shocks (FX +50%, Freight +200%) without overflow or NaN', () => {
    const res = runLcSimulation(bd, dhakaPreset, {
      fxDepreciationBps: 5000,
      freightSurgeBps: 20000,
      localRateShiftBps: 600,
      lcTenorDays: 180,
    });
    expect(res.shocked.totalLandedCostLocalMinor > 0n).toBe(true);
    expect(res.shocked.covenantStatus).toBe('BREACH');
    expect(res.shocked.cashRunwayDays).toBeGreaterThanOrEqual(0);
  });
});

describe('All 9 global trade hubs & 0-decimal vs 2-decimal invariants', () => {
  it('distinguishes 0-decimal currencies (JPY, KRW, VND) from 2-decimal currencies', () => {
    expect(getDisplayDecimals('JPY')).toBe(0);
    expect(getDisplayDecimals('KRW')).toBe(0);
    expect(getDisplayDecimals('VND')).toBe(0);
    expect(getDisplayDecimals('BDT')).toBe(2);
    expect(getDisplayDecimals('INR')).toBe(2);
    expect(getDisplayDecimals('SGD')).toBe(2);
    expect(getDisplayDecimals('THB')).toBe(2);
    expect(getDisplayDecimals('AED')).toBe(2);
    expect(getDisplayDecimals('EUR')).toBe(2);
  });

  it('formats compact amounts cleanly for 0-decimal and 2-decimal hubs', () => {
    expect(formatCorridorCompact(2_540_000n, '₫', 'VND')).toBe('₫25K');
    expect(formatCorridorCompact(1_250_000n, '৳', 'BDT')).toBe('৳12.5K');
    expect(formatCorridorCompact(-60_800_000n, '৳', 'BDT')).toBe('-৳608.0K');
  });

  it.each(COUNTRY_LIST.map((c) => c.code))(
    'preserves exact BigInt landed-cost identity for hub %s',
    (code) => {
      const country = COUNTRY_BASELINES[code];
      const res = runLcSimulation(country, dhakaPreset, {
        fxDepreciationBps: 800,
        freightSurgeBps: 2000,
        localRateShiftBps: 100,
        lcTenorDays: 90,
      });
      expect(res.shocked.totalLandedCostLocalMinor).toBe(
        res.shocked.cifLocalMinor +
          res.shocked.customsDutyLocalMinor +
          res.shocked.lcFinancingCostLocalMinor +
          dhakaPreset.portHandlingLocalMinor
      );
      expect(res.shocked.breakevenFxScaled > 0n).toBe(true);
      expect(formatFxRate(res.shocked.effectiveFxScaled, 2)).not.toContain('NaN');
    }
  );
});

describe('Recovery solver, frontier matrix & fallback playbook', () => {
  it('can recover a breached Dhaka Textile LC back to SAFE with price pass-through', () => {
    const severeShock = {
      fxDepreciationBps: 1200,
      freightSurgeBps: 3000,
      localRateShiftBps: 150,
      lcTenorDays: 90 as const,
    };

    const result = runLcSimulation(bd, dhakaPreset, severeShock, {
      pricePassThroughBps: 1200,
      cashBufferInjectionLocalMinor: 300_000_000n,
      tenorExtensionDays: 0,
    });

    expect(result.shocked.covenantStatus).not.toBe('SAFE');
    expect(result.mitigated.covenantStatus).toBe('SAFE');
    expect(result.covenantRecovered).toBe(true);
    expect(result.dscrDeltaX100 > 0n).toBe(true);
  });

  it('generates a monotonically non-increasing 5x5 DSCR frontier across FX depreciation', () => {
    const result = runLcSimulation(bd, dhakaPreset, {
      fxDepreciationBps: 1000,
      freightSurgeBps: 2000,
      localRateShiftBps: 0,
      lcTenorDays: 90,
    });

    expect(result.safeFrontier.length).toBe(5);
    for (const row of result.safeFrontier) {
      expect(row.length).toBe(5);
    }

    for (let freightIdx = 0; freightIdx < 5; freightIdx += 1) {
      for (let fxIdx = 1; fxIdx < 5; fxIdx += 1) {
        const prev = result.safeFrontier[fxIdx - 1]![freightIdx]!.dscrX100;
        const curr = result.safeFrontier[fxIdx]![freightIdx]!.dscrX100;
        expect(curr <= prev).toBe(true);
      }
    }
  });

  it('produces grounded deterministic fallback playbook with 2-decimal Breakeven FX', () => {
    const levers = {
      pricePassThroughBps: 600,
      cashBufferInjectionLocalMinor: 100_000_000n,
      tenorExtensionDays: 30 as const,
    };
    const result = runLcSimulation(
      bd,
      dhakaPreset,
      {
        fxDepreciationBps: 1200,
        freightSurgeBps: 3000,
        localRateShiftBps: 150,
        lcTenorDays: 90,
      },
      levers
    );

    const playbook = buildDeterministicPlaybook(bd, dhakaPreset, result, levers);
    expect(playbook.source).toBe('deterministic-fallback');
    expect(playbook.bullets.length).toBe(3);
    expect(playbook.bankerMemoSummary).toContain('Dhaka Textile Importer');
    expect(playbook.bankerMemoSummary).toContain(
      formatFxRate(result.shocked.breakevenFxScaled, 2)
    );
  });

  it('omits redundant DSCR arrow when no recovery levers are active', () => {
    const result = runLcSimulation(bd, dhakaPreset, {
      fxDepreciationBps: 500,
      freightSurgeBps: 1000,
      localRateShiftBps: 0,
      lcTenorDays: 90,
    });
    const playbook = buildDeterministicPlaybook(bd, dhakaPreset, result, ZERO_LEVERS);
    expect(playbook.bullets[2]!.metricImpact).toContain('Baseline DSCR:');
    expect(playbook.bullets[2]!.metricImpact).not.toContain('->');
  });

  it('builds valid bank-ready SWIFT MT707 draft in English and Bengali', () => {
    const result = runLcSimulation(bd, dhakaPreset, {
      fxDepreciationBps: 1200,
      freightSurgeBps: 3000,
      localRateShiftBps: 150,
      lcTenorDays: 90,
    });
    const en = buildDeterministicMt707Bundle({
      country: bd,
      preset: dhakaPreset,
      result,
      levers: ZERO_LEVERS,
      lang: 'en',
      lcReference: 'LCBD2027-88412',
    });
    const bn = buildDeterministicMt707Bundle({
      country: bd,
      preset: dhakaPreset,
      result,
      levers: ZERO_LEVERS,
      lang: 'bn',
      lcReference: 'LCBD2027-88412',
    });
    expect(en.mt707Draft).toContain(':21:LCBD2027-88412');
    expect(en.mt707Draft).toContain(':42C:UPAS');
    expect(en.mt707Draft).toContain(':79:');
    expect(bn.headline).toContain('DSCR');
  });

  it('runs cleanly for all 4 SME presets without NaN or exceptions', () => {
    for (const preset of SME_PRESETS) {
      const country = COUNTRY_BASELINES[preset.countryCode];
      const result = runLcSimulation(country, preset, {
        fxDepreciationBps: 1000,
        freightSurgeBps: 2500,
        localRateShiftBps: 150,
        lcTenorDays: preset.defaultTenorDays,
      });

      expect(result.shocked.waterfall.length).toBe(4);
      expect(result.shocked.cashRunwayDays).toBeGreaterThanOrEqual(0);
      expect(result.shocked.cashRunwayDays).toBeLessThanOrEqual(365);
      expect(result.baseline.totalLandedCostLocalMinor > 0n).toBe(true);
    }
  });

  it('produces strictly higher landed cost for severe crisis replay presets vs baseline', () => {
    const base = CRISIS_SCENARIOS.find((s) => s.id === 'baseline')!;
    const severe = CRISIS_SCENARIOS.filter((s) => s.id !== 'baseline');

    const baseRes = runLcSimulation(bd, dhakaPreset, {
      ...base,
      lcTenorDays: dhakaPreset.defaultTenorDays,
    });

    for (const sc of severe) {
      const res = runLcSimulation(bd, dhakaPreset, {
        ...sc,
        lcTenorDays: dhakaPreset.defaultTenorDays,
      });
      expect(
        res.shocked.totalLandedCostLocalMinor >
          baseRes.shocked.totalLandedCostLocalMinor
      ).toBe(true);
      expect(res.shocked.dscrX100 < baseRes.shocked.dscrX100).toBe(true);
    }
  });
});

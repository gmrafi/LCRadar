import { describe, expect, it } from 'vitest';
import { COUNTRY_BASELINES } from '../src/data/country-baselines';
import { CRISIS_SCENARIOS } from '../src/data/crisis-scenarios';
import { SME_PRESETS } from '../src/data/sme-presets';
import {
  classifyCovenant,
  computeScenarioMetrics,
  divRoundHalfUp,
  formatScaled,
  runLcSimulation,
  ZERO_LEVERS,
} from '../src/lib/finance-engine';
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

    // Within 0.01% of revenue due to 4-decimal FX rounding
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
      pricePassThroughBps: 1200, // +12% phased domestic repricing
      cashBufferInjectionLocalMinor: 300_000_000n, // +৳3.0M liquidity buffer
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

  it('produces grounded deterministic fallback playbook with 3 bullets', () => {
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
      formatScaled(result.shocked.breakevenFxScaled, 4)
    );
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

import { describe, expect, it } from 'vitest';
import { COUNTRY_BASELINES, COUNTRY_LIST } from '@/data/country-baselines';
import { SME_PRESETS } from '@/data/sme-presets';
import { solveOptimalCovenantRecovery } from '@/lib/auto-solver';

describe('Global 18-hub coverage & Auto-Solve Covenant Optimizer', () => {
  it('covers 18 global trade corridors across all 5 region groups', () => {
    expect(COUNTRY_LIST.length).toBe(18);
    const regions = new Set(COUNTRY_LIST.map((c) => c.region));
    expect(regions.size).toBe(5);
    expect(regions.has('South Asia')).toBe(true);
    expect(regions.has('Asia-Pacific')).toBe(true);
    expect(regions.has('MENA & Africa')).toBe(true);
    expect(regions.has('Europe')).toBe(true);
    expect(regions.has('Americas')).toBe(true);
  });

  it('auto-solves a breached Dhaka Textile LC back to SAFE >= 1.25x', () => {
    const preset = SME_PRESETS[0]!;
    const rec = solveOptimalCovenantRecovery(COUNTRY_BASELINES.BD, preset, {
      fxDepreciationBps: 1000,
      freightSurgeBps: 3000,
      localRateShiftBps: 150,
      lcTenorDays: 90,
    });
    expect(rec.foundFeasible).toBe(true);
    expect(rec.achievedDscrX100 >= preset.covenantThresholdX100).toBe(true);
  });

  it('returns zero-friction levers when shock is zero and baseline is healthy', () => {
    const preset = SME_PRESETS[0]!;
    const rec = solveOptimalCovenantRecovery(COUNTRY_BASELINES.BD, preset, {
      fxDepreciationBps: 0,
      freightSurgeBps: 0,
      localRateShiftBps: 0,
      lcTenorDays: 90,
    });
    expect(rec.foundFeasible).toBe(true);
    expect(rec.levers.pricePassThroughBps).toBe(0);
  });
});

import { describe, expect, it } from 'vitest';
import {
  computePortfolioCurve,
  DEFAULT_PORTFOLIO_ITEMS,
  solvePortfolioCollision,
} from '@/lib/portfolio-engine';

describe('Multi-LC Maturity Collision Radar & Optimizer', () => {
  it('sums exact total exposure across the default 4-LC portfolio', () => {
    const analysis = solvePortfolioCollision(DEFAULT_PORTFOLIO_ITEMS, {
      fxDepreciationBps: 0,
      freightSurgeBps: 0,
      portDelayDays: 0,
    });
    expect(analysis.totalExposureUsdCents).toBe(52_500_000n); // $525,000.00
  });

  it('generates 37 deterministic 5-day milestones from Day 0 to Day 180', () => {
    const analysis = solvePortfolioCollision(DEFAULT_PORTFOLIO_ITEMS, {
      fxDepreciationBps: 1000,
      freightSurgeBps: 2000,
      portDelayDays: 14,
    });
    expect(analysis.curve.length).toBe(37);
    expect(analysis.curve[0]?.day).toBe(0);
    expect(analysis.curve[36]?.day).toBe(180);
  });

  it('triggers a liquidity collision under heavy FX shock and port congestion delay', () => {
    const analysis = solvePortfolioCollision(DEFAULT_PORTFOLIO_ITEMS, {
      fxDepreciationBps: 1500,
      freightSurgeBps: 4500,
      portDelayDays: 24,
    });
    expect(analysis.hasCollision).toBe(true);
    expect(analysis.minCashUsdCents < 0n).toBe(true);
  });

  it('improves minimum cash trough when UPAS rollover optimizer runs', () => {
    const analysis = solvePortfolioCollision(DEFAULT_PORTFOLIO_ITEMS, {
      fxDepreciationBps: 1500,
      freightSurgeBps: 4500,
      portDelayDays: 24,
    });
    expect(analysis.optimizedMinCashUsdCents >= analysis.minCashUsdCents).toBe(true);
    expect(analysis.totalExtraRolloverCostUsdCents >= 0n).toBe(true);
  });

  it('incurs zero rollover cost when starting liquidity already covers all maturities', () => {
    const analysis = solvePortfolioCollision(
      DEFAULT_PORTFOLIO_ITEMS,
      { fxDepreciationBps: 0, freightSurgeBps: 0, portDelayDays: 0 },
      90_000_000n,
      6_000_000n
    );
    expect(analysis.hasCollision).toBe(false);
    expect(analysis.totalExtraRolloverCostUsdCents).toBe(0n);
    expect(analysis.baselineRolloverPenaltyAvoidedUsdCents).toBe(0n);
  });

  it('detects collision window with >= 2 overlapping LCs under severe delay', () => {
    const base = computePortfolioCurve(
      DEFAULT_PORTFOLIO_ITEMS,
      { fxDepreciationBps: 1800, freightSurgeBps: 5000, portDelayDays: 26 },
      12_000_000n,
      2_000_000n
    );
    expect(base.collisions.length).toBeGreaterThanOrEqual(1);
    expect(base.collisions[0]!.collidingRefs.length).toBeGreaterThanOrEqual(2);
  });

  it('handles empty portfolio gracefully with zero exposure and no collision', () => {
    const analysis = solvePortfolioCollision([], {
      fxDepreciationBps: 1000,
      freightSurgeBps: 2000,
      portDelayDays: 10,
    });
    expect(analysis.totalExposureUsdCents).toBe(0n);
    expect(analysis.hasCollision).toBe(false);
  });

  it('keeps extra interest non-negative for every triage allocation', () => {
    const analysis = solvePortfolioCollision(DEFAULT_PORTFOLIO_ITEMS, {
      fxDepreciationBps: 1200,
      freightSurgeBps: 3000,
      portDelayDays: 18,
    });
    for (const a of analysis.triageAllocations) {
      expect(a.extraInterestUsdCents >= 0n).toBe(true);
      expect([0, 30, 60]).toContain(a.extensionDays);
    }
  });

  it('strictly produces positive penalty-avoided savings whenever deficit occurs', () => {
    const analysis = solvePortfolioCollision(
      DEFAULT_PORTFOLIO_ITEMS,
      { fxDepreciationBps: 1200, freightSurgeBps: 3000, portDelayDays: 20 },
      10_000_000n,
      2_000_000n
    );
    expect(analysis.hasCollision).toBe(true);
    expect(analysis.baselineRolloverPenaltyAvoidedUsdCents > 0n).toBe(true);
  });

  it('respects port delay shifting maturity buckets later within 180-day horizon', () => {
    const noDelay = computePortfolioCurve(
      [DEFAULT_PORTFOLIO_ITEMS[0]!],
      { fxDepreciationBps: 0, freightSurgeBps: 0, portDelayDays: 0 },
      10_000_000n,
      1_000_000n
    );
    const delayed = computePortfolioCurve(
      [DEFAULT_PORTFOLIO_ITEMS[0]!],
      { fxDepreciationBps: 0, freightSurgeBps: 0, portDelayDays: 20 },
      10_000_000n,
      1_000_000n
    );
    const d0 = noDelay.curve.find((p) => p.settlingRefs.length > 0)!.day;
    const d1 = delayed.curve.find((p) => p.settlingRefs.length > 0)!.day;
    expect(d1).toBeGreaterThan(d0);
  });
});

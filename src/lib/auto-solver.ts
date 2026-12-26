import { computeScenarioMetrics } from './finance-engine';
import type {
  CountryBaseline,
  RecoveryLevers,
  ShockParameters,
  SmePreset,
} from './types';

export interface AutoSolveRecommendation {
  foundFeasible: boolean;
  levers: RecoveryLevers;
  achievedDscrX100: bigint;
  achievedRunwayDays: number;
  financingDays: number;
  frictionScore: number;
  summary: string;
}

/**
 * Deterministic minimum-friction Covenant Recovery Auto-Solver.
 * Searches compact grid of (pricePassThroughBps, tenorExtensionDays, cashBuffer)
 * strictly in BigInt and returns the lowest-friction plan that restores DSCR >= threshold
 * and keeps cash runway >= financing cycle whenever mathematically achievable.
 */
export function solveOptimalCovenantRecovery(
  country: CountryBaseline,
  preset: SmePreset,
  shock: ShockParameters
): AutoSolveRecommendation {
  const baseline = computeScenarioMetrics(
    country,
    preset,
    {
      fxDepreciationBps: 0,
      freightSurgeBps: 0,
      localRateShiftBps: 0,
      lcTenorDays: shock.lcTenorDays,
      customFobUsdCents: shock.customFobUsdCents,
      lcReference: shock.lcReference,
    },
    { pricePassThroughBps: 0, cashBufferInjectionLocalMinor: 0n, tenorExtensionDays: 0 }
  );

  const passOptions = [0, 200, 400, 600, 800, 1000, 1200, 1500];
  const extOptions: Array<0 | 30 | 60> = [0, 30, 60];
  const bufferOptions: bigint[] = [0n, 75_000_000n, 150_000_000n, 300_000_000n, 450_000_000n];

  let best: AutoSolveRecommendation | null = null;
  let fallbackBest: AutoSolveRecommendation | null = null;

  for (const passBps of passOptions) {
    for (const extDays of extOptions) {
      for (const buf of bufferOptions) {
        const levers: RecoveryLevers = {
          pricePassThroughBps: passBps,
          tenorExtensionDays: extDays,
          cashBufferInjectionLocalMinor: buf,
        };
        const m = computeScenarioMetrics(
          country,
          preset,
          shock,
          levers,
          baseline.lcFinancingCostLocalMinor
        );
        // Commercial friction weighting: prefer modest tenor extension/buffer before heavy price hikes
        const frictionScore =
          passBps / 50 + extDays * 0.4 + Number(buf / 75_000_000n) * 3.5;

        const dscrSafe = m.dscrX100 >= preset.covenantThresholdX100;
        const cashSafe = m.cashRunwayDays >= m.financingDays;

        const candidate: AutoSolveRecommendation = {
          foundFeasible: dscrSafe,
          levers,
          achievedDscrX100: m.dscrX100,
          achievedRunwayDays: m.cashRunwayDays,
          financingDays: m.financingDays,
          frictionScore,
          summary: `+${(passBps / 100).toFixed(0)}% price pass · +${extDays}d UPAS · ${buf === 0n ? 'no extra buffer' : `+${country.currencySymbol}${Number(buf / 100_000_000n).toFixed(1)}M buffer`}`,
        };

        if (dscrSafe && cashSafe) {
          if (!best || candidate.frictionScore < best.frictionScore) {
            best = candidate;
          }
        } else if (dscrSafe && !best) {
          if (!fallbackBest || candidate.frictionScore < fallbackBest.frictionScore) {
            fallbackBest = candidate;
          }
        } else if (!best && (!fallbackBest || (!fallbackBest.foundFeasible && m.dscrX100 > fallbackBest.achievedDscrX100))) {
          fallbackBest = candidate;
        }
      }
    }
  }

  return best ?? fallbackBest!;
}

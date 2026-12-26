import { formatFxRate, formatMoneyMinor, formatScaled } from './finance-engine';
import type { CfoPlaybook, CountryBaseline, RecoveryLevers, SimulationResult, SmePreset } from './types';

/**
 * Deterministic rule-based CFO playbook fallback.
 * Guarantees LCRadar always returns grounded, verified guidance
 * even when Amazon Bedrock is throttled, disabled, or unreachable.
 */
export function buildDeterministicPlaybook(
  country: CountryBaseline,
  preset: SmePreset,
  result: SimulationResult,
  levers: RecoveryLevers
): CfoPlaybook {
  const shocked = result.shocked;
  const mitigated = result.mitigated;
  const ccy = country.currencySymbol;

  const landedDeltaStr = formatMoneyMinor(result.landedCostDeltaLocalMinor, ccy, false);
  const breakevenStr = `${formatFxRate(shocked.breakevenFxScaled, 2)} ${country.currencyCode}/USD`;
  const shockedDscrStr = `${formatScaled(shocked.dscrX100, 2)}x`;
  const mitigatedDscrStr = `${formatScaled(mitigated.dscrX100, 2)}x`;
  const thresholdStr = `${formatScaled(preset.covenantThresholdX100, 2)}x`;
  const dscrChanged = shocked.dscrX100 !== mitigated.dscrX100;
  const dscrImpact = dscrChanged
    ? `DSCR: ${shockedDscrStr} -> ${mitigatedDscrStr}`
    : `Baseline DSCR: ${shockedDscrStr}`;

  const headline = result.covenantRecovered
    ? `Mitigation plan restores DSCR from ${shockedDscrStr} (${shocked.covenantStatus}) to ${mitigatedDscrStr} (SAFE).`
    : shocked.covenantStatus === 'SAFE'
      ? `LC remains within ${thresholdStr} bank covenant at ${shockedDscrStr} DSCR, with breakeven at ${breakevenStr}.`
      : `Action required: Shock pushes DSCR to ${shockedDscrStr} (${shocked.covenantStatus}) vs. ${thresholdStr} covenant.`;

  const requiredPassThroughHint =
    shocked.dscrX100 < preset.covenantThresholdX100
      ? `Current pass-through lever is ${formatScaled(BigInt(levers.pricePassThroughBps), 2)}%. Evaluate phased 4% to 8% wholesale repricing before customs clearance to absorb the ${landedDeltaStr} landed cost delta.`
      : `Protect current margin buffer against any depreciation past ${breakevenStr} by locking forward buyer pricing agreements.`;

  const cashReserveAction =
    mitigated.cashRunwayDays < mitigated.financingDays
      ? `Projected runway (${mitigated.cashRunwayDays} days) ends before Day-${mitigated.financingDays} LC maturity. Ring-fence a working-capital buffer before customs duty triggers.`
      : `Maintain liquid reserve coverage (${mitigated.cashRunwayDays}-day runway) through Day-${mitigated.financingDays} settlement to absorb port and duty timing gaps.`;

  const tenorAction =
    levers.tenorExtensionDays > 0
      ? `Active +${levers.tenorExtensionDays}-day UPAS/LC extension aligns repayment with receivable collection while adding incremental interest transparently in the math ledger.`
      : `Engage the issuing bank early to pre-approve a 30-day UPAS tenor extension if FX approaches ${breakevenStr}.`;

  const bankerMemoSummary = [
    `Subject: Proactive LC Covenant Review for ${preset.title} (${country.currencyCode}).`,
    `Baseline DSCR: ${formatScaled(result.baseline.dscrX100, 2)}x | Post-Shock DSCR: ${shockedDscrStr} (${shocked.covenantStatus}) | Mitigated DSCR: ${mitigatedDscrStr} (${mitigated.covenantStatus}).`,
    `Landed Cost Impact: ${landedDeltaStr} (${formatMoneyMinor(result.landedCostDeltaUsdCents, '$', true)} freight and rate delta USD). Breakeven FX: ${breakevenStr}.`,
    `Recommended Review: ${levers.tenorExtensionDays > 0 ? `+${levers.tenorExtensionDays} day tenor extension` : 'Contingent 30 day UPAS liquidity line'} supported by cash waterfall projections.`,
  ].join(' ');

  return {
    source: 'deterministic-fallback',
    headline,
    bullets: [
      {
        title: 'Price Pass-Through & Margin Defense',
        action: requiredPassThroughHint,
        metricImpact: `Breakeven FX: ${breakevenStr}`,
      },
      {
        title: 'Customs & Cash Buffer Liquidity',
        action: cashReserveAction,
        metricImpact: `Runway: ${mitigated.cashRunwayDays} days`,
      },
      {
        title: 'Bank Covenant & Tenor Lever',
        action: tenorAction,
        metricImpact: dscrImpact,
      },
    ],
    bankerMemoSummary,
  };
}

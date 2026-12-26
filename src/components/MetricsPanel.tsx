'use client';

import { AlertTriangle, CheckCircle2, ShieldAlert } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { formatFxRate, formatMoneyMinor, formatScaled } from '@/lib/finance-engine';
import type {
  CountryBaseline,
  CovenantStatus,
  SimulationResult,
  SmePreset,
} from '@/lib/types';

function formatCompactLocal(minorUnits: bigint, symbol: string): string {
  const negative = minorUnits < 0n;
  const abs = negative ? -minorUnits : minorUnits;
  const whole = Number(abs / 100n);
  const formatted =
    whole >= 1_000_000
      ? `${(whole / 1_000_000).toFixed(2)}M`
      : whole >= 1_000
        ? `${(whole / 1_000).toFixed(1)}K`
        : whole.toFixed(0);
  return `${negative ? '-' : ''}${symbol}${formatted}`;
}

export function StatusBadge({ status }: { status: CovenantStatus }) {
  if (status === 'SAFE') {
    return (
      <Badge variant="safe" className="text-xs">
        <CheckCircle2 className="h-3.5 w-3.5" />
        SAFE
      </Badge>
    );
  }
  if (status === 'WATCHLIST') {
    return (
      <Badge variant="watchlist" className="text-xs">
        <AlertTriangle className="h-3.5 w-3.5" />
        WATCHLIST
      </Badge>
    );
  }
  return (
    <Badge variant="breach" className="text-xs">
      <ShieldAlert className="h-3.5 w-3.5" />
      BREACH
    </Badge>
  );
}

interface MetricsPanelProps {
  country: CountryBaseline;
  preset: SmePreset;
  result: SimulationResult;
  hasLevers: boolean;
}

export function MetricsPanel({
  country,
  preset,
  result,
  hasLevers,
}: MetricsPanelProps) {
  const { baseline, shocked, mitigated } = result;
  const activeMetrics = hasLevers ? mitigated : shocked;

  return (
    <section aria-label="Key stress-test results">
      <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h3 className="text-xl font-extrabold tracking-tight text-[#2273c3]">
            Your Stress-Test Results
          </h3>
          <div className="mt-1.5 h-1 w-12 rounded-full bg-[#1f7a5c]" />
        </div>
        <span className="text-sm text-[#5c6773]">
          Updates instantly as you move any slider.
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-5">
          <p className="text-xs font-bold uppercase tracking-wide text-slate-600">
            Extra Landed Cost
          </p>
          <p className="mt-2 font-mono text-2xl font-extrabold tracking-tight text-slate-950 tabular-nums sm:text-[26px]">
            {result.landedCostDeltaLocalMinor >= 0n ? '+' : ''}
            {formatCompactLocal(
              result.landedCostDeltaLocalMinor,
              country.currencySymbol
            )}
          </p>
          <p className="mt-1.5 text-sm text-slate-700 tabular-nums">
            Freight &amp; rate (USD):{' '}
            <span className="font-mono font-semibold text-slate-900">
              {result.landedCostDeltaUsdCents >= 0n ? '+' : ''}
              {formatMoneyMinor(result.landedCostDeltaUsdCents, '$', true)}
            </span>
          </p>
          <p className="mt-1 text-xs leading-snug text-slate-600">
            Added cost from weaker FX, higher freight, and duty.
          </p>
        </Card>

        <Card className="p-5">
          <p className="text-xs font-bold uppercase tracking-wide text-slate-600">
            Breakeven FX Rate
          </p>
          <p className="mt-2 font-mono text-2xl font-extrabold tracking-tight text-slate-950 tabular-nums sm:text-[26px]">
            {formatFxRate(activeMetrics.breakevenFxScaled, 2)}{' '}
            <span className="text-sm font-semibold text-slate-600">
              {country.currencyCode}
            </span>
          </p>
          <p className="mt-1.5 text-sm text-slate-700 tabular-nums">
            Shocked FX:{' '}
            <span className="font-mono font-semibold text-slate-900">
              {formatFxRate(activeMetrics.effectiveFxScaled, 2)}
            </span>{' '}
            (base {formatFxRate(baseline.effectiveFxScaled, 2)})
          </p>
          <p className="mt-1 text-xs leading-snug text-slate-600">
            Exchange rate where this order hits zero profit.
          </p>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-bold uppercase tracking-wide text-slate-600">
              {hasLevers ? 'DSCR (Recovered)' : 'DSCR (Shocked)'}
            </p>
            <StatusBadge status={activeMetrics.covenantStatus} />
          </div>
          <p className="mt-2 font-mono text-2xl font-extrabold tracking-tight text-slate-950 tabular-nums sm:text-[26px]">
            {formatScaled(activeMetrics.dscrX100, 2)}x
          </p>
          <p className="mt-1.5 text-sm text-slate-700 tabular-nums">
            {hasLevers ? (
              <>
                Before fix:{' '}
                <span className="font-mono font-semibold text-slate-900">
                  {formatScaled(shocked.dscrX100, 2)}x
                </span>{' '}
                | Target {formatScaled(preset.covenantThresholdX100, 2)}x
              </>
            ) : (
              <>
                Normal:{' '}
                <span className="font-mono font-semibold text-slate-900">
                  {formatScaled(baseline.dscrX100, 2)}x
                </span>{' '}
                | Target {formatScaled(preset.covenantThresholdX100, 2)}x
              </>
            )}
          </p>
          <p className="mt-1 text-xs leading-snug text-slate-600">
            Cash available to pay debt. Banks require 1.25x or higher.
          </p>
        </Card>

        <Card className="p-5">
          <p className="text-xs font-bold uppercase tracking-wide text-slate-600">
            Cash Runway
          </p>
          <p className="mt-2 font-mono text-2xl font-extrabold tracking-tight text-slate-950 tabular-nums sm:text-[26px]">
            {activeMetrics.cashRunwayDays}{' '}
            <span className="text-sm font-semibold text-slate-600">days</span>
          </p>
          <p className="mt-1.5 text-sm text-slate-700 tabular-nums">
            LC cycle:{' '}
            <span className="font-semibold text-slate-900">
              {activeMetrics.financingDays}d
            </span>{' '}
            {activeMetrics.cashRunwayDays < activeMetrics.financingDays ? (
              <span className="font-semibold text-red-700">Shortfall</span>
            ) : (
              <span className="font-semibold text-emerald-700">Covered</span>
            )}
          </p>
          <p className="mt-1 text-xs leading-snug text-slate-600">
            Days your reserve lasts before running short.
          </p>
        </Card>
      </div>
    </section>
  );
}

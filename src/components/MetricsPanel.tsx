'use client';

import { AlertTriangle, CheckCircle2, ShieldAlert } from 'lucide-react';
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
      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-emerald-800">
        <CheckCircle2 className="h-3.5 w-3.5" />
        SAFE
      </span>
    );
  }
  if (status === 'WATCHLIST') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-amber-800">
        <AlertTriangle className="h-3.5 w-3.5" />
        WATCHLIST
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-red-800">
      <ShieldAlert className="h-3.5 w-3.5" />
      BREACH
    </span>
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
    <section
      aria-label="Key stress-test metrics"
      className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4"
    >
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          Landed Cost Delta
        </p>
        <p className="mt-1.5 font-mono text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
          {result.landedCostDeltaLocalMinor >= 0n ? '+' : ''}
          {formatCompactLocal(
            result.landedCostDeltaLocalMinor,
            country.currencySymbol
          )}
        </p>
        <p className="mt-1 font-mono text-xs text-slate-600 tabular-nums">
          Freight &amp; rate (USD):{' '}
          {result.landedCostDeltaUsdCents >= 0n ? '+' : ''}
          {formatMoneyMinor(result.landedCostDeltaUsdCents, '$', true)}
        </p>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          Breakeven FX Rate
        </p>
        <p className="mt-1.5 font-mono text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
          {formatFxRate(activeMetrics.breakevenFxScaled, 2)}{' '}
          <span className="text-sm font-medium text-slate-500">
            {country.currencyCode}
          </span>
        </p>
        <p className="mt-1 text-xs text-slate-600 tabular-nums">
          Active FX:{' '}
          <span className="font-mono font-semibold text-slate-800">
            {formatFxRate(activeMetrics.effectiveFxScaled, 2)}
          </span>{' '}
          (base {formatFxRate(baseline.effectiveFxScaled, 2)})
        </p>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            {hasLevers ? 'Mitigated DSCR' : 'Post-Shock DSCR'}
          </p>
          <StatusBadge status={activeMetrics.covenantStatus} />
        </div>
        <p className="mt-1.5 font-mono text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
          {formatScaled(activeMetrics.dscrX100, 2)}x
        </p>
        <p className="mt-1 text-xs text-slate-600 tabular-nums">
          {hasLevers ? (
            <>
              Shocked:{' '}
              <span className="font-mono font-medium text-slate-800">
                {formatScaled(shocked.dscrX100, 2)}x
              </span>{' '}
              · Min {formatScaled(preset.covenantThresholdX100, 2)}x
            </>
          ) : (
            <>
              Baseline:{' '}
              <span className="font-mono font-medium text-slate-800">
                {formatScaled(baseline.dscrX100, 2)}x
              </span>{' '}
              · Covenant {formatScaled(preset.covenantThresholdX100, 2)}x
            </>
          )}
        </p>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          Cash Runway
        </p>
        <p className="mt-1.5 font-mono text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
          {activeMetrics.cashRunwayDays}{' '}
          <span className="text-sm font-medium text-slate-500">days</span>
        </p>
        <p className="mt-1 text-xs text-slate-600 tabular-nums">
          LC cycle: <span className="font-semibold">{activeMetrics.financingDays}d</span>{' '}
          {activeMetrics.cashRunwayDays < activeMetrics.financingDays ? (
            <span className="font-semibold text-red-700">
              · Shortfall before maturity
            </span>
          ) : (
            <span className="font-semibold text-emerald-700">
              · Covers maturity
            </span>
          )}
        </p>
      </div>
    </section>
  );
}

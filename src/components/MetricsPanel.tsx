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
import type { UiLang } from './SiteChrome';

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
      <Badge variant="safe" className="text-[11px]">
        <CheckCircle2 className="h-3 w-3" />
        SAFE
      </Badge>
    );
  }
  if (status === 'WATCHLIST') {
    return (
      <Badge variant="watchlist" className="text-[11px]">
        <AlertTriangle className="h-3 w-3" />
        WATCHLIST
      </Badge>
    );
  }
  return (
    <Badge variant="breach" className="text-[11px]">
      <ShieldAlert className="h-3 w-3" />
      BREACH
    </Badge>
  );
}

interface MetricsPanelProps {
  country: CountryBaseline;
  preset: SmePreset;
  result: SimulationResult;
  hasLevers: boolean;
  lang?: UiLang;
}

export function MetricsPanel({
  country,
  preset,
  result,
  hasLevers,
  lang = 'en',
}: MetricsPanelProps) {
  const { baseline, shocked, mitigated } = result;
  const activeMetrics = hasLevers ? mitigated : shocked;

  return (
    <section
      aria-label="Key stress-test results"
      className="grid grid-cols-2 gap-3 lg:grid-cols-4"
    >
      <Card className="p-3.5">
        <p className="text-[11px] font-bold uppercase tracking-wide text-[#5c6773]">
          {lang === 'bn' ? 'অতিরিক্ত খরচ' : 'Extra Landed Cost'}
        </p>
        <p className="mt-1 font-mono text-xl font-extrabold tracking-tight text-[#151f28] tabular-nums">
          {result.landedCostDeltaLocalMinor >= 0n ? '+' : ''}
          {formatCompactLocal(
            result.landedCostDeltaLocalMinor,
            country.currencySymbol
          )}
        </p>
        <p className="mt-0.5 text-[11px] text-[#5c6773] tabular-nums">
          USD delta:{' '}
          <span className="font-mono font-semibold text-[#151f28]">
            {result.landedCostDeltaUsdCents >= 0n ? '+' : ''}
            {formatMoneyMinor(result.landedCostDeltaUsdCents, '$', true)}
          </span>
        </p>
      </Card>

      <Card className="p-3.5">
        <p className="text-[11px] font-bold uppercase tracking-wide text-[#5c6773]">
          {lang === 'bn' ? 'ব্রেকইভেন FX রেট' : 'Breakeven FX'}
        </p>
        <p className="mt-1 font-mono text-xl font-extrabold tracking-tight text-[#151f28] tabular-nums">
          {formatFxRate(activeMetrics.breakevenFxScaled, 2)}{' '}
          <span className="text-xs font-semibold text-[#5c6773]">
            {country.currencyCode}
          </span>
        </p>
        <p className="mt-0.5 text-[11px] text-[#5c6773] tabular-nums">
          Active{' '}
          <span className="font-mono font-semibold text-[#151f28]">
            {formatFxRate(activeMetrics.effectiveFxScaled, 2)}
          </span>{' '}
          / base {formatFxRate(baseline.effectiveFxScaled, 2)}
        </p>
      </Card>

      <Card className="p-3.5">
        <div className="flex items-center justify-between gap-1.5">
          <p className="text-[11px] font-bold uppercase tracking-wide text-[#5c6773]">
            {hasLevers
              ? lang === 'bn'
                ? 'রিকভারি DSCR'
                : 'Mitigated DSCR'
              : 'DSCR'}
          </p>
          <StatusBadge status={activeMetrics.covenantStatus} />
        </div>
        <p className="mt-1 font-mono text-xl font-extrabold tracking-tight text-[#151f28] tabular-nums">
          {formatScaled(activeMetrics.dscrX100, 2)}x
        </p>
        <p className="mt-0.5 text-[11px] text-[#5c6773] tabular-nums">
          Target {formatScaled(preset.covenantThresholdX100, 2)}x · Base{' '}
          {formatScaled(baseline.dscrX100, 2)}x
        </p>
      </Card>

      <Card className="p-3.5">
        <p className="text-[11px] font-bold uppercase tracking-wide text-[#5c6773]">
          {lang === 'bn' ? 'ক্যাশ রানওয়ে' : 'Cash Runway'}
        </p>
        <p className="mt-1 font-mono text-xl font-extrabold tracking-tight text-[#151f28] tabular-nums">
          {activeMetrics.cashRunwayDays}{' '}
          <span className="text-xs font-semibold text-[#5c6773]">
            {lang === 'bn' ? 'দিন' : 'days'}
          </span>
        </p>
        <p className="mt-0.5 text-[11px] text-[#5c6773] tabular-nums">
          {activeMetrics.financingDays}d LC ·{' '}
          {activeMetrics.cashRunwayDays < activeMetrics.financingDays ? (
            <span className="font-semibold text-[#b91c1c]">
              {lang === 'bn' ? 'ঘাটতি' : 'Shortfall'}
            </span>
          ) : (
            <span className="font-semibold text-[#1f7a5c]">
              {lang === 'bn' ? 'নিরাপদ' : 'Covered'}
            </span>
          )}
        </p>
      </Card>
    </section>
  );
}

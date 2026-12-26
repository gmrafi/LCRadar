'use client';

import { AlertTriangle, CheckCircle2, ShieldAlert } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { formatFxRate, formatScaled } from '@/lib/finance-engine';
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
    whole >= 1_000_000_000
      ? `${(whole / 1_000_000_000).toFixed(2)}B`
      : whole >= 1_000_000
        ? `${(whole / 1_000_000).toFixed(2)}M`
        : whole >= 1_000
          ? `${(whole / 1_000).toFixed(1)}K`
          : whole.toFixed(0);
  return `${negative ? '-' : ''}${symbol}${formatted}`;
}

export function StatusBadge({ status }: { status: CovenantStatus }) {
  if (status === 'SAFE') {
    return (
      <Badge variant="safe" className="px-2 py-0 text-[10px]">
        <CheckCircle2 className="h-3 w-3" />
        SAFE
      </Badge>
    );
  }
  if (status === 'WATCHLIST') {
    return (
      <Badge variant="watchlist" className="px-2 py-0 text-[10px]">
        <AlertTriangle className="h-3 w-3" />
        WATCH
      </Badge>
    );
  }
  return (
    <Badge variant="breach" className="px-2 py-0 text-[10px]">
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
  const dutyAndFin =
    activeMetrics.customsDutyLocalMinor + activeMetrics.lcFinancingCostLocalMinor;

  return (
    <section
      aria-label="Key stress-test results"
      className="grid grid-cols-2 gap-2.5 md:grid-cols-3 lg:grid-cols-6"
    >
      <Card className="p-3">
        <p className="text-[10px] font-bold uppercase tracking-wider text-[#5c6773]">
          {lang === 'bn' ? 'অতিরিক্ত খরচ' : 'Cost Delta'}
        </p>
        <p className="mt-1 font-mono text-lg font-extrabold leading-tight text-[#151f28] tabular-nums">
          {result.landedCostDeltaLocalMinor >= 0n ? '+' : ''}
          {formatCompactLocal(
            result.landedCostDeltaLocalMinor,
            country.currencySymbol
          )}
        </p>
        <p className="mt-0.5 font-mono text-[10px] text-[#5c6773] tabular-nums">
          USD {result.landedCostDeltaUsdCents >= 0n ? '+' : ''}
          {formatCompactLocal(result.landedCostDeltaUsdCents, '$')}
        </p>
      </Card>

      <Card className="p-3">
        <p className="text-[10px] font-bold uppercase tracking-wider text-[#5c6773]">
          {lang === 'bn' ? 'ব্রেকইভেন FX' : 'Breakeven FX'}
        </p>
        <p className="mt-1 font-mono text-lg font-extrabold leading-tight text-[#2273c3] tabular-nums">
          {formatFxRate(activeMetrics.breakevenFxScaled, 2)}
        </p>
        <p className="mt-0.5 font-mono text-[10px] text-[#5c6773] tabular-nums">
          Active {formatFxRate(activeMetrics.effectiveFxScaled, 2)}{' '}
          {country.currencyCode}
        </p>
      </Card>

      <Card className="p-3">
        <div className="flex items-center justify-between gap-1">
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#5c6773]">
            DSCR
          </p>
          <StatusBadge status={activeMetrics.covenantStatus} />
        </div>
        <p className="mt-1 font-mono text-lg font-extrabold leading-tight text-[#151f28] tabular-nums">
          {formatScaled(activeMetrics.dscrX100, 2)}x
        </p>
        <p className="mt-0.5 font-mono text-[10px] text-[#5c6773] tabular-nums">
          Target {formatScaled(preset.covenantThresholdX100, 2)}x
        </p>
      </Card>

      <Card className="p-3">
        <p className="text-[10px] font-bold uppercase tracking-wider text-[#5c6773]">
          {lang === 'bn' ? 'ক্যাশ রানওয়ে' : 'Cash Runway'}
        </p>
        <p className="mt-1 font-mono text-lg font-extrabold leading-tight text-[#151f28] tabular-nums">
          {activeMetrics.cashRunwayDays}d
        </p>
        <p className="mt-0.5 text-[10px] font-semibold tabular-nums">
          {activeMetrics.cashRunwayDays < activeMetrics.financingDays ? (
            <span className="text-[#b91c1c]">
              {activeMetrics.financingDays}d LC ·{' '}
              {lang === 'bn' ? 'ঘাটতি' : 'Gap'}
            </span>
          ) : (
            <span className="text-[#1f7a5c]">
              {activeMetrics.financingDays}d LC ·{' '}
              {lang === 'bn' ? 'নিরাপদ' : 'OK'}
            </span>
          )}
        </p>
      </Card>

      <Card className="p-3">
        <p className="text-[10px] font-bold uppercase tracking-wider text-[#5c6773]">
          {lang === 'bn' ? 'CIF মূল্য' : 'CIF Value'}
        </p>
        <p className="mt-1 font-mono text-lg font-extrabold leading-tight text-[#151f28] tabular-nums">
          {formatCompactLocal(activeMetrics.cifLocalMinor, country.currencySymbol)}
        </p>
        <p className="mt-0.5 font-mono text-[10px] text-[#5c6773] tabular-nums">
          {formatCompactLocal(activeMetrics.cifUsdCents, '$')} USD
        </p>
      </Card>

      <Card className="p-3">
        <p className="text-[10px] font-bold uppercase tracking-wider text-[#5c6773]">
          {lang === 'bn' ? 'ডিউটি ও সুদ' : 'Duty & Interest'}
        </p>
        <p className="mt-1 font-mono text-lg font-extrabold leading-tight text-[#1f7a5c] tabular-nums">
          {formatCompactLocal(dutyAndFin, country.currencySymbol)}
        </p>
        <p className="mt-0.5 font-mono text-[10px] text-[#5c6773] tabular-nums">
          {formatScaled(activeMetrics.effectiveRateBps, 2)}% ·{' '}
          {formatScaled(country.customsDutyBps, 2)}% duty
        </p>
      </Card>
    </section>
  );
}

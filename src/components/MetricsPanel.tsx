'use client';

import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ShieldAlert,
} from 'lucide-react';
import { formatCorridorCompact } from '@/lib/currency';
import { formatFxRate, formatScaled } from '@/lib/finance-engine';
import type {
  CountryBaseline,
  CovenantStatus,
  SimulationResult,
  SmePreset,
} from '@/lib/types';
import type { UiLang } from './SiteChrome';

export function StatusBadge({
  status,
  liquidityGapDay,
}: {
  status: CovenantStatus;
  liquidityGapDay?: number | null;
}) {
  if (status === 'SAFE' && liquidityGapDay !== null && liquidityGapDay !== undefined) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800 whitespace-nowrap">
        <AlertTriangle className="h-3 w-3" />
        SAFE DSCR · DAY-{liquidityGapDay} GAP
      </span>
    );
  }
  if (status === 'SAFE') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 whitespace-nowrap">
        <CheckCircle2 className="h-3 w-3" />
        SAFE
      </span>
    );
  }
  if (status === 'WATCHLIST') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800 whitespace-nowrap">
        <AlertTriangle className="h-3 w-3" />
        WATCH
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-2 py-0.5 text-[10px] font-bold text-red-700 whitespace-nowrap">
      <ShieldAlert className="h-3 w-3" />
      BREACH
    </span>
  );
}

interface MetricsPanelProps {
  country: CountryBaseline;
  preset: SmePreset;
  result: SimulationResult;
  hasLevers: boolean;
  lang?: UiLang;
}

/**
 * Slim sticky 1-row 4-KPI telemetry strip pinned directly beneath the h-14 navbar.
 * Secondary breakdown (CIF Value, Duty & Interest) collapses cleanly into an expandable drawer
 * so users always see live numbers react while dragging sliders.
 */
export function MetricsPanel({
  country,
  preset,
  result,
  hasLevers,
  lang = 'en',
}: MetricsPanelProps) {
  const [showSecondary, setShowSecondary] = useState(false);
  const { shocked, mitigated } = result;
  const activeMetrics = hasLevers ? mitigated : shocked;
  const dutyAndFin =
    activeMetrics.customsDutyLocalMinor + activeMetrics.lcFinancingCostLocalMinor;
  const hasLiquidityGap =
    activeMetrics.cashRunwayDays < activeMetrics.financingDays;
  const firstGapMilestone = activeMetrics.waterfall.find(
    (pt) => pt.cumulativeCashLocalMinor < 0n
  );
  const liquidityGapDay = hasLiquidityGap
    ? (firstGapMilestone?.day ?? activeMetrics.cashRunwayDays)
    : null;

  return (
    <div className="no-print sticky top-14 z-20 border-b border-slate-200 bg-white/95 backdrop-blur-[2px]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-2 lg:flex-nowrap">
          <div className="grid flex-1 grid-cols-2 gap-x-4 gap-y-1.5 sm:grid-cols-4 sm:gap-x-6">
            {/* 1. Cost Delta */}
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                {lang === 'bn' ? 'অতিরিক্ত খরচ' : 'Cost Delta'}
              </p>
              <div className="flex items-baseline gap-1.5">
                <span className="font-mono text-sm font-extrabold text-slate-900 tabular-nums sm:text-base">
                  {result.landedCostDeltaLocalMinor >= 0n ? '+' : ''}
                  {formatCorridorCompact(
                    result.landedCostDeltaLocalMinor,
                    country.currencySymbol,
                    country.currencyCode
                  )}
                </span>
                <span className="hidden font-mono text-[10px] text-slate-500 tabular-nums xl:inline">
                  {result.landedCostDeltaUsdCents >= 0n ? '+' : ''}
                  {formatCorridorCompact(result.landedCostDeltaUsdCents, '$', 'USD')}
                </span>
              </div>
            </div>

            {/* 2. Breakeven FX (standardized 2 decimals) */}
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                {lang === 'bn' ? 'ব্রেকইভেন FX' : 'Breakeven FX'}
              </p>
              <div className="flex items-baseline gap-1.5">
                <span className="font-mono text-sm font-extrabold text-[#0f766e] tabular-nums sm:text-base">
                  {formatFxRate(activeMetrics.breakevenFxScaled, 2)}
                </span>
                <span className="hidden font-mono text-[10px] text-slate-500 tabular-nums xl:inline">
                  vs {formatFxRate(activeMetrics.effectiveFxScaled, 2)} {country.currencyCode}
                </span>
              </div>
            </div>

            {/* 3. DSCR + Smart Status Pill */}
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                DSCR ({formatScaled(preset.covenantThresholdX100, 2)}x)
              </p>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-mono text-sm font-extrabold text-slate-900 tabular-nums sm:text-base">
                  {formatScaled(activeMetrics.dscrX100, 2)}x
                </span>
                <StatusBadge
                  status={activeMetrics.covenantStatus}
                  liquidityGapDay={
                    activeMetrics.covenantStatus === 'SAFE'
                      ? liquidityGapDay
                      : null
                  }
                />
              </div>
            </div>

            {/* 4. Cash Runway / Liquidity Gap */}
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                {lang === 'bn' ? 'ক্যাশ রানওয়ে' : 'Cash Runway'}
              </p>
              <div className="flex items-baseline gap-1.5">
                <span className="font-mono text-sm font-extrabold text-slate-900 tabular-nums sm:text-base">
                  {activeMetrics.cashRunwayDays}d
                </span>
                <span
                  className={`font-mono text-[10px] font-bold tabular-nums ${
                    hasLiquidityGap ? 'text-amber-700' : 'text-emerald-700'
                  }`}
                >
                  {activeMetrics.financingDays}d LC{' '}
                  {hasLiquidityGap
                    ? lang === 'bn'
                      ? '· ঘাটতি'
                      : '· Gap'
                    : lang === 'bn'
                      ? '· নিরাপদ'
                      : '· OK'}
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowSecondary((prev) => !prev)}
            className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2.5 text-[11px] font-semibold text-slate-700 hover:border-[#0f766e] hover:text-[#0f766e]"
          >
            {lang === 'bn' ? 'বিস্তারিত' : 'CIF & Duty'}
            {showSecondary ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
          </button>
        </div>

        {showSecondary && (
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-slate-100 py-2 text-xs text-slate-600">
            <div>
              <span className="font-semibold text-slate-500">CIF Value: </span>
              <span className="font-mono font-bold text-slate-900 tabular-nums">
                {formatCorridorCompact(
                  activeMetrics.cifLocalMinor,
                  country.currencySymbol,
                  country.currencyCode
                )}
              </span>{' '}
              <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                ({formatCorridorCompact(activeMetrics.cifUsdCents, '$', 'USD')} USD)
              </span>
            </div>
            <div>
              <span className="font-semibold text-slate-500">Duty &amp; Interest: </span>
              <span className="font-mono font-bold text-slate-900 tabular-nums">
                {formatCorridorCompact(
                  dutyAndFin,
                  country.currencySymbol,
                  country.currencyCode
                )}
              </span>{' '}
              <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                ({formatScaled(activeMetrics.effectiveRateBps, 2)}% ·{' '}
                {formatScaled(country.customsDutyBps, 2)}% duty)
              </span>
            </div>
            <div>
              <span className="font-semibold text-slate-500">Active FX: </span>
              <span className="font-mono font-bold text-slate-900 tabular-nums">
                {formatFxRate(activeMetrics.effectiveFxScaled, 2)} {country.currencyCode}/USD
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

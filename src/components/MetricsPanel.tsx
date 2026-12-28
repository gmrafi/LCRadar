'use client';

import { useState } from 'react';
import {
  AlertTriangle,
  Anchor,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ShieldAlert,
} from 'lucide-react';
import { CHOKEPOINT_PRESETS } from '@/data/country-baselines';
import { formatCorridorCompact } from '@/lib/currency';
import { formatFxRate, formatScaled } from '@/lib/finance-engine';
import type {
  ChokepointId,
  CountryBaseline,
  CovenantStatus,
  SimulationResult,
  SmePreset,
} from '@/lib/types';
import { InfoTooltip } from './InfoTooltip';
import { useLanguage } from './LanguageProvider';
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
      <span className="inline-flex items-center gap-1 rounded-full border border-slate-400 bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-[#1f2937] whitespace-nowrap">
        <AlertTriangle className="h-3 w-3" />
        SAFE DSCR · DAY-{liquidityGapDay} GAP
      </span>
    );
  }
  if (status === 'SAFE') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-[#b9cbbd] bg-[#f3f7f4] px-2 py-0.5 text-[10px] font-bold text-[#14532d] whitespace-nowrap">
        <CheckCircle2 className="h-3 w-3" />
        SAFE
      </span>
    );
  }
  if (status === 'WATCHLIST') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-slate-400 bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-[#1f2937] whitespace-nowrap">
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
  chokepoint?: ChokepointId;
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
  chokepoint = 'normal',
}: MetricsPanelProps) {
  const { t } = useLanguage();
  const [showSecondary, setShowSecondary] = useState(false);
  const { shocked, mitigated } = result;
  const activeMetrics = hasLevers ? mitigated : shocked;
  const cpMeta =
    chokepoint !== 'normal'
      ? CHOKEPOINT_PRESETS.find((c) => c.id === chokepoint)
      : null;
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
    <div className="no-print border-b border-slate-400 bg-white">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3 lg:flex-nowrap">
          <div className="grid flex-1 grid-cols-2 gap-x-5 gap-y-2 sm:grid-cols-4 sm:gap-x-6">
            {/* 1. Cost Delta */}
            <div className="min-w-0">
              <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                {t('kpiCostDelta')}
              </p>
              <div className="flex items-baseline gap-2">
                <span className="font-mono text-lg font-extrabold text-slate-900 tabular-nums sm:text-xl">
                  {result.landedCostDeltaLocalMinor >= 0n ? '+' : ''}
                  {formatCorridorCompact(
                    result.landedCostDeltaLocalMinor,
                    country.currencySymbol,
                    country.currencyCode
                  )}
                </span>
                <span className="hidden font-mono text-xs font-semibold text-slate-500 tabular-nums xl:inline">
                  {result.landedCostDeltaUsdCents >= 0n ? '+' : ''}
                  {formatCorridorCompact(result.landedCostDeltaUsdCents, '$', 'USD')}
                </span>
              </div>
            </div>

            {/* 2. Breakeven FX */}
            <div className="min-w-0">
              <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                {t('kpiBreakevenFx')}
              </p>
              <div className="flex items-baseline gap-2">
                <span className="font-mono text-lg font-extrabold text-[#14532d] tabular-nums sm:text-xl">
                  {formatFxRate(activeMetrics.breakevenFxScaled, 2)}
                </span>
                <span className="hidden font-mono text-xs font-semibold text-slate-500 tabular-nums xl:inline">
                  vs {formatFxRate(activeMetrics.effectiveFxScaled, 2)} {country.currencyCode}
                </span>
              </div>
            </div>

            {/* 3. DSCR + Smart Status Pill */}
            <div className="min-w-0">
              <p className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-500">
                DSCR ({formatScaled(preset.covenantThresholdX100, 2)}x)
                <InfoTooltip text={t('tipDscr')} label="What is DSCR?" />
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-lg font-extrabold text-slate-900 tabular-nums sm:text-xl">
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
              <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                {t('kpiCashRunway')}
              </p>
              <div className="flex items-baseline gap-2">
                <span className="font-mono text-lg font-extrabold text-slate-900 tabular-nums sm:text-xl">
                  {activeMetrics.cashRunwayDays}d
                </span>
                <span
                  className={`font-mono text-xs font-bold tabular-nums ${
                    hasLiquidityGap ? 'text-[#1f2937]' : 'text-[#14532d]'
                  }`}
                >
                  {activeMetrics.financingDays}d LC{' '}
                  {hasLiquidityGap ? `· ${t('kpiGap')}` : `· ${t('kpiOk')}`}
                </span>
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {cpMeta && (
              <span
                title={cpMeta.summary}
                className="inline-flex items-center gap-1 rounded-full bg-[#991b1b] px-3 py-1 font-mono text-xs font-bold text-white whitespace-nowrap"
              >
                <Anchor className="h-3.5 w-3.5" />
                {cpMeta.label.replace(' Reroute', '').replace(' Drought', '')} +{cpMeta.delayDays}d
              </span>
            )}
            <button
              type="button"
              onClick={() => setShowSecondary((prev) => !prev)}
              className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-400 bg-slate-50 px-3 text-xs font-semibold text-slate-900 hover:border-[#14532d] hover:text-[#14532d]"
            >
              {t('kpiDetailsBtn')}
              {showSecondary ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        {showSecondary && (
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-slate-300 py-2.5 text-sm text-slate-800">
            <div className="inline-flex items-center gap-1.5">
              <span className="font-bold text-slate-500">{t('kpiCifLabel')}:</span>
              <InfoTooltip text={t('tipCif')} label="What is CIF?" />
              <span className="font-mono font-extrabold text-slate-900 tabular-nums">
                {formatCorridorCompact(
                  activeMetrics.cifLocalMinor,
                  country.currencySymbol,
                  country.currencyCode
                )}
              </span>{' '}
              <span className="font-mono text-xs text-slate-500 tabular-nums">
                ({formatCorridorCompact(activeMetrics.cifUsdCents, '$', 'USD')} USD)
              </span>
            </div>
            <div>
              <span className="font-bold text-slate-500">{t('kpiDutyIntLabel')}: </span>
              <span className="font-mono font-extrabold text-slate-900 tabular-nums">
                {formatCorridorCompact(
                  dutyAndFin,
                  country.currencySymbol,
                  country.currencyCode
                )}
              </span>{' '}
              <span className="font-mono text-xs text-slate-500 tabular-nums">
                ({formatScaled(activeMetrics.effectiveRateBps, 2)}% ·{' '}
                {formatScaled(country.customsDutyBps, 2)}% duty)
              </span>
            </div>
            <div>
              <span className="font-bold text-slate-500">{t('kpiActiveFxLabel')}: </span>
              <span className="font-mono font-extrabold text-[#14532d] tabular-nums">
                {formatFxRate(activeMetrics.effectiveFxScaled, 2)} {country.currencyCode}/USD
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

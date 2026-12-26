'use client';

import { BarChart3, Grid3x3 } from 'lucide-react';
import { formatScaled } from '@/lib/finance-engine';
import type { CountryBaseline, CovenantStatus, ScenarioMetrics, FrontierCell } from '@/lib/types';

function formatShortLocal(minorUnits: bigint, symbol: string): string {
  const negative = minorUnits < 0n;
  const abs = negative ? -minorUnits : minorUnits;
  const whole = Number(abs / 100n);
  const label =
    whole >= 1_000_000
      ? `${(whole / 1_000_000).toFixed(2)}M`
      : whole >= 1_000
        ? `${(whole / 1_000).toFixed(0)}K`
        : `${whole}`;
  return `${negative ? '-' : ''}${symbol}${label}`;
}

function cellColors(status: CovenantStatus): string {
  if (status === 'SAFE') {
    return 'bg-emerald-50 text-emerald-900 border-emerald-200';
  }
  if (status === 'WATCHLIST') {
    return 'bg-amber-50 text-amber-900 border-amber-200';
  }
  return 'bg-red-50 text-red-900 border-red-200';
}

interface WaterfallAndFrontierProps {
  country: CountryBaseline;
  activeMetrics: ScenarioMetrics;
  safeFrontier: FrontierCell[][];
  activeFxBps: number;
  activeFreightBps: number;
}

export function WaterfallAndFrontier({
  country,
  activeMetrics,
  safeFrontier,
  activeFxBps,
  activeFreightBps,
}: WaterfallAndFrontierProps) {
  const maxAbsCash = activeMetrics.waterfall.reduce((acc, pt) => {
    const abs =
      pt.cumulativeCashLocalMinor < 0n
        ? -pt.cumulativeCashLocalMinor
        : pt.cumulativeCashLocalMinor;
    return abs > acc ? abs : acc;
  }, 1n);

  const freightLabels = ['0%', '+15%', '+30%', '+45%', '+60%'];

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      {/* LC Lifecycle Cash Waterfall */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-[#0f4c5c]" />
            <h3 className="text-sm font-semibold text-slate-900">
              LC Lifecycle Cash Waterfall
            </h3>
          </div>
          <span className="text-[11px] font-medium text-slate-500">
            Cumulative cash ({country.currencyCode})
          </span>
        </div>

        <div className="mt-4 space-y-3.5">
          {activeMetrics.waterfall.map((pt) => {
            const isNeg = pt.cumulativeCashLocalMinor < 0n;
            const absVal = isNeg
              ? -pt.cumulativeCashLocalMinor
              : pt.cumulativeCashLocalMinor;
            const widthPct = Math.max(
              6,
              Math.min(100, Number((absVal * 100n) / maxAbsCash))
            );
            return (
              <div key={`${pt.day}-${pt.label}`}>
                <div className="flex items-baseline justify-between gap-2 text-xs">
                  <div>
                    <span className="font-mono font-semibold text-slate-500">
                      Day {pt.day}
                    </span>{' '}
                    <span className="font-semibold text-slate-900">
                      {pt.label}
                    </span>
                    <span className="ml-1.5 hidden text-slate-500 sm:inline">
                      — {pt.event}
                    </span>
                  </div>
                  <span
                    className={`font-mono font-semibold tabular-nums ${
                      isNeg ? 'text-red-700' : 'text-slate-900'
                    }`}
                  >
                    {formatShortLocal(
                      pt.cumulativeCashLocalMinor,
                      country.currencySymbol
                    )}
                  </span>
                </div>
                <div className="mt-1.5 h-3 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full transition-all duration-200 ${
                      isNeg ? 'bg-red-500' : 'bg-[#0f4c5c]'
                    }`}
                    style={{ width: `${widthPct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 2D Safe Operating Frontier */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Grid3x3 className="h-4 w-4 text-[#0f4c5c]" />
            <h3 className="text-sm font-semibold text-slate-900">
              2D Safe Operating Frontier (DSCR)
            </h3>
          </div>
          <span className="text-[11px] font-medium text-slate-500">
            FX Dep. × Freight Surge
          </span>
        </div>

        <div className="mt-3 overflow-x-auto">
          <table className="w-full border-separate border-spacing-1 text-center text-[11px]">
            <thead>
              <tr>
                <th className="px-1 py-1 text-left font-medium text-slate-500">
                  FX \ Frt
                </th>
                {freightLabels.map((lbl) => (
                  <th
                    key={lbl}
                    className="px-1 py-1 font-mono font-medium text-slate-500"
                  >
                    {lbl}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {safeFrontier.map((row) => {
                const fxBps = row[0]?.fxDepreciationBps ?? 0;
                return (
                  <tr key={fxBps}>
                    <td className="pr-1.5 text-left font-mono font-semibold text-slate-600">
                      +{fxBps / 100}%
                    </td>
                    {row.map((cell) => {
                      const isNearest =
                        Math.abs(cell.fxDepreciationBps - activeFxBps) <= 250 &&
                        Math.abs(cell.freightSurgeBps - activeFreightBps) <= 750;
                      return (
                        <td
                          key={`${cell.fxDepreciationBps}-${cell.freightSurgeBps}`}
                          className={`rounded border px-1.5 py-2 font-mono font-semibold tabular-nums transition-all ${cellColors(
                            cell.covenantStatus
                          )} ${isNearest ? 'ring-2 ring-slate-900 ring-offset-1' : ''}`}
                        >
                          {formatScaled(cell.dscrX100, 2)}x
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="mt-2.5 flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-xs border border-emerald-300 bg-emerald-100" />
            SAFE (≥1.25x)
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-xs border border-amber-300 bg-amber-100" />
            WATCHLIST (1.00–1.24x)
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-xs border border-red-300 bg-red-100" />
            BREACH (&lt;1.00x)
          </span>
        </div>
      </section>
    </div>
  );
}

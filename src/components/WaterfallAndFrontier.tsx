'use client';

import { BarChart3, Grid3x3 } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { formatScaled } from '@/lib/finance-engine';
import type {
  CountryBaseline,
  CovenantStatus,
  FrontierCell,
  ScenarioMetrics,
} from '@/lib/types';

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
    return 'bg-emerald-50 text-emerald-950 border-emerald-300';
  }
  if (status === 'WATCHLIST') {
    return 'bg-amber-50 text-amber-950 border-amber-300';
  }
  return 'bg-red-50 text-red-950 border-red-300';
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
      <Card className="p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-[#2273c3]" />
            <h3 className="text-base font-bold text-[#151f28]">
              Cash Balance Over the LC Cycle
            </h3>
          </div>
          <span className="text-xs font-semibold text-slate-600">
            {country.currencyCode}
          </span>
        </div>
        <p className="mt-1 text-sm text-slate-600">
          See how cash moves from opening the LC to final debt repayment.
        </p>

        <div className="mt-5 space-y-4">
          {activeMetrics.waterfall.map((pt) => {
            const isNeg = pt.cumulativeCashLocalMinor < 0n;
            const absVal = isNeg
              ? -pt.cumulativeCashLocalMinor
              : pt.cumulativeCashLocalMinor;
            const widthPct = Math.max(
              8,
              Math.min(100, Number((absVal * 100n) / maxAbsCash))
            );
            return (
              <div key={`${pt.day}-${pt.label}`}>
                <div className="flex items-baseline justify-between gap-2 text-sm">
                  <div className="min-w-0">
                    <span className="font-mono font-bold text-[#1f7a5c]">
                      Day {pt.day}
                    </span>{' '}
                    <span className="font-semibold text-slate-950">
                      {pt.label}
                    </span>
                    <span className="ml-1.5 hidden text-xs text-slate-600 xl:inline">
                      ({pt.event})
                    </span>
                  </div>
                  <span
                    className={`shrink-0 font-mono text-sm font-bold tabular-nums ${
                      isNeg ? 'text-red-700' : 'text-slate-950'
                    }`}
                  >
                    {formatShortLocal(
                      pt.cumulativeCashLocalMinor,
                      country.currencySymbol
                    )}
                  </span>
                </div>
                <div className="mt-1.5 h-3.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full transition-all duration-200 ${
                      isNeg ? 'bg-[#dc2828]' : 'bg-[#2273c3]'
                    }`}
                    style={{ width: `${widthPct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      <Card className="p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Grid3x3 className="h-4 w-4 text-[#2273c3]" />
            <h3 className="text-base font-bold text-[#151f28]">
              Safe Operating Frontier
            </h3>
          </div>
          <span className="text-xs font-semibold text-slate-600">
            DSCR Matrix
          </span>
        </div>
        <p className="mt-1 text-sm text-slate-600">
          Green cells stay healthy. Red cells breach your bank covenant.
        </p>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full border-separate border-spacing-1.5 text-center text-xs">
            <thead>
              <tr>
                <th className="px-1 py-1 text-left font-semibold text-slate-600">
                  FX \ Frt
                </th>
                {freightLabels.map((lbl) => (
                  <th
                    key={lbl}
                    className="px-1 py-1 font-mono font-semibold text-slate-700"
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
                    <td className="pr-1.5 text-left font-mono font-bold text-slate-700">
                      +{fxBps / 100}%
                    </td>
                    {row.map((cell) => {
                      const isNearest =
                        Math.abs(cell.fxDepreciationBps - activeFxBps) <= 250 &&
                        Math.abs(cell.freightSurgeBps - activeFreightBps) <= 750;
                      return (
                        <td
                          key={`${cell.fxDepreciationBps}-${cell.freightSurgeBps}`}
                          className={`rounded-md border px-2 py-2.5 font-mono text-xs font-bold tabular-nums transition-all ${cellColors(
                            cell.covenantStatus
                          )} ${isNearest ? 'ring-2 ring-[#2273c3] ring-offset-1' : ''}`}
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
        <div className="mt-3 flex flex-wrap items-center gap-4 text-xs font-medium text-slate-700">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-xs border border-emerald-400 bg-emerald-100" />
            SAFE (1.25x+)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-xs border border-amber-400 bg-amber-100" />
            WATCHLIST (1.00 to 1.24x)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-xs border border-red-400 bg-red-100" />
            BREACH (below 1.00x)
          </span>
        </div>
      </Card>
    </div>
  );
}

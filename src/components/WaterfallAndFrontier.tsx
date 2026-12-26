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
    return 'bg-emerald-50 text-emerald-900 border-emerald-200 hover:border-[#0f766e]';
  }
  if (status === 'WATCHLIST') {
    return 'bg-amber-50 text-amber-900 border-amber-300 hover:border-amber-600';
  }
  return 'bg-red-50 text-red-900 border-red-200 hover:border-red-600';
}

interface WaterfallAndFrontierProps {
  country: CountryBaseline;
  activeMetrics: ScenarioMetrics;
  safeFrontier: FrontierCell[][];
  activeFxBps: number;
  activeFreightBps: number;
  onSelectCell?: (fxDepreciationBps: number, freightSurgeBps: number) => void;
}

export function WaterfallAndFrontier({
  country,
  activeMetrics,
  safeFrontier,
  activeFxBps,
  activeFreightBps,
  onSelectCell,
}: WaterfallAndFrontierProps) {
  const maxAbsCash = activeMetrics.waterfall.reduce((acc, pt) => {
    const abs =
      pt.cumulativeCashLocalMinor < 0n
        ? -pt.cumulativeCashLocalMinor
        : pt.cumulativeCashLocalMinor;
    return abs > acc ? abs : acc;
  }, 1n);

  const hasNeg = activeMetrics.waterfall.some((pt) => pt.cumulativeCashLocalMinor < 0n);
  const freightLabels = ['0%', '+15%', '+30%', '+45%', '+60%'];

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      {/* Zero-Baseline Diverging Cash Flow Waterfall */}
      <Card className="border-slate-200 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-[#0f766e]" />
            <h3 className="text-base font-bold text-slate-900">
              Cash Balance Over the LC Cycle
            </h3>
          </div>
          <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-700">
            {country.currencyCode}
          </span>
        </div>
        <p className="mt-1 text-xs text-slate-600">
          Diverging zero-baseline axis: positive reserves extend right, liquidity deficits extend left.
        </p>

        <div className="mt-5 space-y-4">
          {activeMetrics.waterfall.map((pt) => {
            const isNeg = pt.cumulativeCashLocalMinor < 0n;
            const absVal = isNeg
              ? -pt.cumulativeCashLocalMinor
              : pt.cumulativeCashLocalMinor;
            // Half-width scale from central zero axis
            const halfWidthPct = Math.max(
              4,
              Math.min(50, Number((absVal * 50n) / maxAbsCash))
            );
            return (
              <div key={`${pt.day}-${pt.label}`}>
                <div className="flex items-baseline justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <span className="font-mono font-bold text-[#0f766e]">
                      Day {pt.day}
                    </span>{' '}
                    <span className="font-semibold text-slate-900">
                      {pt.label}
                    </span>
                    {isNeg && (
                      <span className="ml-2 rounded border border-red-200 bg-red-50 px-1.5 py-0.5 font-mono text-[10px] font-bold text-red-700">
                        Liquidity Dip
                      </span>
                    )}
                  </div>
                  <span
                    className={`shrink-0 font-mono text-xs font-bold tabular-nums ${
                      isNeg ? 'text-red-700' : 'text-slate-900'
                    }`}
                  >
                    {formatShortLocal(
                      pt.cumulativeCashLocalMinor,
                      country.currencySymbol
                    )}
                  </span>
                </div>

                <div className="relative mt-1.5 h-5 w-full overflow-hidden rounded-md bg-slate-100">
                  {/* Central zero-baseline vertical axis */}
                  <div
                    className="absolute inset-y-0 left-1/2 z-10 w-[1.5px] -translate-x-1/2 bg-slate-500"
                    aria-hidden="true"
                  />
                  {isNeg ? (
                    <div
                      className="absolute inset-y-0.5 rounded-l bg-red-600 transition-all duration-200"
                      style={{
                        right: '50%',
                        width: `${halfWidthPct}%`,
                      }}
                    />
                  ) : (
                    <div
                      className="absolute inset-y-0.5 rounded-r bg-[#0f766e] transition-all duration-200"
                      style={{
                        left: '50%',
                        width: `${halfWidthPct}%`,
                      }}
                    />
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 font-mono text-[10px] text-slate-500">
          <span>{hasNeg ? 'Deficit (< 0)' : 'No deficit'}</span>
          <span className="font-bold text-slate-700">0 Baseline</span>
          <span>Surplus (&gt; 0)</span>
        </div>
      </Card>

      {/* Interactive Clickable 5x5 Safe Operating Frontier Matrix */}
      <Card className="border-slate-200 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Grid3x3 className="h-4 w-4 text-[#0f766e]" />
            <h3 className="text-base font-bold text-slate-900">
              Safe Operating Frontier
            </h3>
          </div>
          <span className="text-[11px] font-semibold text-slate-500">
            Click any cell to apply
          </span>
        </div>
        <p className="mt-1 text-xs text-slate-600">
          Interactive 5×5 FX × Freight DSCR matrix. Tap a scenario cell to update sliders immediately.
        </p>

        <div className="mt-4 overflow-x-auto pb-1">
          <table className="w-full border-separate border-spacing-1.5 text-center text-xs">
            <thead>
              <tr>
                <th className="px-1 py-1 text-left text-[11px] font-semibold text-slate-500">
                  FX \ Frt
                </th>
                {freightLabels.map((lbl) => (
                  <th
                    key={lbl}
                    className="px-1 py-1 font-mono text-[11px] font-semibold text-slate-700"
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
                    <td className="pr-1.5 text-left font-mono text-[11px] font-bold text-slate-700">
                      +{fxBps / 100}%
                    </td>
                    {row.map((cell) => {
                      const isNearest =
                        Math.abs(cell.fxDepreciationBps - activeFxBps) <= 250 &&
                        Math.abs(cell.freightSurgeBps - activeFreightBps) <= 750;
                      const fxLabel = `+${cell.fxDepreciationBps / 100}% FX`;
                      const frtLabel = `+${cell.freightSurgeBps / 100}% Freight`;
                      return (
                        <td
                          key={`${cell.fxDepreciationBps}-${cell.freightSurgeBps}`}
                          className="p-0"
                        >
                          <button
                            type="button"
                            onClick={() =>
                              onSelectCell?.(
                                cell.fxDepreciationBps,
                                cell.freightSurgeBps
                              )
                            }
                            title={`Click to apply ${fxLabel} / ${frtLabel}`}
                            className={`min-h-[40px] w-full cursor-pointer rounded-md border px-2 py-2 font-mono text-xs font-bold tabular-nums transition-all ${cellColors(
                              cell.covenantStatus
                            )} ${
                              isNearest
                                ? 'ring-2 ring-[#0f766e] ring-offset-1'
                                : ''
                            }`}
                          >
                            {formatScaled(cell.dscrX100, 2)}x
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-4 pb-1 text-[11px] font-medium text-slate-700">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-xs border border-emerald-300 bg-emerald-100" />
            SAFE (&gt;= 1.25x)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-xs border border-amber-300 bg-amber-100" />
            WATCHLIST (1.00 to 1.24x)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-xs border border-red-300 bg-red-100" />
            BREACH (&lt; 1.00x)
          </span>
        </div>
      </Card>
    </div>
  );
}

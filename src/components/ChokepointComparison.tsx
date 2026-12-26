'use client';

import { useMemo } from 'react';
import { Compass } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { useLanguage } from './LanguageProvider';
import { CHOKEPOINT_PRESETS } from '@/data/country-baselines';
import { formatCorridorCompact } from '@/lib/currency';
import { formatScaled, runLcSimulation } from '@/lib/finance-engine';
import type {
  ChokepointId,
  CountryBaseline,
  RecoveryLevers,
  ShockParameters,
  SmePreset,
} from '@/lib/types';

interface ChokepointComparisonProps {
  country: CountryBaseline;
  preset: SmePreset;
  shock: ShockParameters;
  levers: RecoveryLevers;
  activeChokepoint: ChokepointId;
  onSelectChokepoint: (id: ChokepointId) => void;
}

/**
 * Side-by-side comparison of global maritime chokepoints computed live in BigInt.
 * Lets finance teams see exact dollar, transit-day, and DSCR exposure across routes.
 */
export function ChokepointComparison({
  country,
  preset,
  shock,
  levers,
  activeChokepoint,
  onSelectChokepoint,
}: ChokepointComparisonProps) {
  const { t } = useLanguage();
  const rows = useMemo(
    () =>
      CHOKEPOINT_PRESETS.map((cp) => {
        const res = runLcSimulation(
          country,
          preset,
          {
            ...shock,
            fxDepreciationBps: cp.fxDepreciationBps,
            freightSurgeBps: cp.freightSurgeBps,
            localRateShiftBps: cp.rateShiftBps,
          },
          levers
        );
        return {
          cp,
          transitDays: country.baseTransitDays + cp.delayDays,
          costDeltaLocal: res.landedCostDeltaLocalMinor,
          dscrX100: res.shocked.dscrX100,
          status: res.shocked.covenantStatus,
        };
      }),
    [country, preset, shock, levers]
  );

  return (
    <Card className="border-slate-200 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Compass className="h-4 w-4 text-[#0f766e]" />
          <h3 className="text-sm font-bold text-slate-900 sm:text-base">
            {t('chokepointCardTitle')} ({country.primaryCorridor})
          </h3>
        </div>
        <span className="text-[11px] font-semibold text-slate-500">
          {t('chokepointCardHint')}
        </span>
      </div>

      <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        {rows.map(({ cp, transitDays, costDeltaLocal, dscrX100, status }) => {
          const isActive = activeChokepoint === cp.id;
          return (
            <button
              key={cp.id}
              type="button"
              onClick={() => onSelectChokepoint(cp.id)}
              className={`cursor-pointer rounded-xl border p-3.5 text-left transition-colors ${
                isActive
                  ? 'border-[#0f766e] bg-emerald-50/50 ring-1 ring-[#0f766e]/30'
                  : 'border-slate-200 bg-slate-50 hover:border-[#0f766e]'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-xs font-bold text-slate-900">
                  {cp.label}
                </span>
                <span
                  className={`rounded px-1.5 py-0.5 font-mono text-[9px] font-bold ${
                    status === 'SAFE'
                      ? 'bg-emerald-100 text-emerald-800'
                      : status === 'WATCHLIST'
                        ? 'bg-blue-100 text-[#1d4ed8]'
                        : 'bg-red-100 text-red-800'
                  }`}
                >
                  {status}
                </span>
              </div>
              <p className="mt-1.5 font-mono text-sm font-extrabold text-slate-900 tabular-nums">
                {costDeltaLocal >= 0n ? '+' : ''}
                {formatCorridorCompact(
                  costDeltaLocal,
                  country.currencySymbol,
                  country.currencyCode
                )}
              </p>
              <p className="mt-0.5 font-mono text-[11px] text-slate-600 tabular-nums">
                DSCR {formatScaled(dscrX100, 2)}x · {transitDays}d transit
              </p>
            </button>
          );
        })}
      </div>
    </Card>
  );
}

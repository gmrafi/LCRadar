'use client';

import { useMemo, useState } from 'react';
import { ArrowLeftRight, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useLanguage } from './LanguageProvider';
import { CHOKEPOINT_PRESETS, COUNTRY_BASELINES, COUNTRY_LIST } from '@/data/country-baselines';
import { resolvePresetForCountry } from '@/data/sme-presets';
import { solveOptimalCovenantRecovery } from '@/lib/auto-solver';
import { formatCorridorCompact } from '@/lib/currency';
import { formatFxRate, formatScaled, runLcSimulation, ZERO_LEVERS } from '@/lib/finance-engine';
import type {
  ChokepointId,
  CountryBaseline,
  CountryCode,
  RecoveryLevers,
  ShockParameters,
  SimulationResult,
  SmePreset,
} from '@/lib/types';

interface ScenarioCompareModalProps {
  open: boolean;
  onClose: () => void;
  countryA: CountryBaseline;
  presetA: SmePreset;
  shockA: ShockParameters;
  leversA: RecoveryLevers;
  resultA: SimulationResult;
  chokepointA: ChokepointId;
}

export function ScenarioCompareModal({
  open,
  onClose,
  countryA,
  presetA,
  shockA,
  leversA,
  resultA,
  chokepointA,
}: ScenarioCompareModalProps) {
  const { t } = useLanguage();
  const [codeB, setCodeB] = useState<CountryCode>(countryA.code);
  const [cpB, setCpB] = useState<ChokepointId>(
    chokepointA === 'red-sea' ? 'normal' : 'red-sea'
  );
  const [useAutoFixB, setUseAutoFixB] = useState(false);

  const comp = useMemo(() => {
    const countryB = COUNTRY_BASELINES[codeB];
    const presetB =
      codeB === countryA.code ? presetA : resolvePresetForCountry(codeB);
    const cpMetaB =
      CHOKEPOINT_PRESETS.find((c) => c.id === cpB) ?? CHOKEPOINT_PRESETS[0]!;
    const shockB: ShockParameters = {
      ...shockA,
      fxDepreciationBps: cpMetaB.fxDepreciationBps,
      freightSurgeBps: cpMetaB.freightSurgeBps,
      localRateShiftBps: cpMetaB.rateShiftBps,
      lcTenorDays: presetB.defaultTenorDays,
    };
    const leversB = useAutoFixB
      ? solveOptimalCovenantRecovery(countryB, presetB, shockB).levers
      : ZERO_LEVERS;
    const resultB = runLcSimulation(countryB, presetB, shockB, leversB);
    const metricsA =
      leversA.pricePassThroughBps > 0 ||
      leversA.cashBufferInjectionLocalMinor > 0n ||
      leversA.tenorExtensionDays > 0
        ? resultA.mitigated
        : resultA.shocked;
    const metricsB = useAutoFixB ? resultB.mitigated : resultB.shocked;
    return {
      countryB,
      presetB,
      cpMetaB,
      resultB,
      metricsA,
      metricsB,
      transitA:
        countryA.baseTransitDays +
        (CHOKEPOINT_PRESETS.find((c) => c.id === chokepointA)?.delayDays ?? 0),
      transitB: countryB.baseTransitDays + cpMetaB.delayDays,
    };
  }, [codeB, cpB, useAutoFixB, countryA, presetA, shockA, leversA, resultA, chokepointA]);

  if (!open) return null;

  const dscrDiff = Number(comp.metricsB.dscrX100 - comp.metricsA.dscrX100) / 100;
  const runwayDiff = comp.metricsB.cashRunwayDays - comp.metricsA.cashRunwayDays;

  const badgeClass = (status: string) =>
    status === 'SAFE'
      ? 'bg-emerald-100 text-emerald-800'
      : status === 'WATCHLIST'
        ? 'bg-blue-100 text-[#1d4ed8]'
        : 'bg-red-100 text-red-800';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label={t('compareTitle')}
    >
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <ArrowLeftRight className="h-4 w-4 text-[#0f766e]" />
            <div>
              <h2 className="text-sm font-bold text-slate-900">{t('compareTitle')}</h2>
              <p className="text-[11px] text-slate-500">{t('compareSubtitle')}</p>
            </div>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close">
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {/* Quick Comparison Chips */}
          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            <span className="font-bold text-slate-500">{t('compareQuickLabel')}</span>
            <button
              type="button"
              onClick={() => {
                setCodeB(countryA.code);
                setCpB('red-sea');
                setUseAutoFixB(false);
              }}
              className="cursor-pointer rounded-md border border-slate-200 bg-white px-2.5 py-1 font-semibold text-slate-700 hover:border-[#0f766e]"
            >
              Red Sea Detour
            </button>
            <button
              type="button"
              onClick={() => {
                setCodeB(countryA.code);
                setCpB('panama');
                setUseAutoFixB(false);
              }}
              className="cursor-pointer rounded-md border border-slate-200 bg-white px-2.5 py-1 font-semibold text-slate-700 hover:border-[#0f766e]"
            >
              Panama Drought
            </button>
            <button
              type="button"
              onClick={() => {
                setCodeB(countryA.code);
                setCpB(chokepointA);
                setUseAutoFixB(true);
              }}
              className="cursor-pointer rounded-md border border-emerald-300 bg-emerald-50 px-2.5 py-1 font-semibold text-[#0f766e] hover:bg-emerald-100"
            >
              Same Hub + Auto-Fix
            </button>
            <button
              type="button"
              onClick={() => {
                setCodeB(countryA.code === 'IN' ? 'BD' : 'IN');
                setCpB(chokepointA);
                setUseAutoFixB(false);
              }}
              className="cursor-pointer rounded-md border border-slate-200 bg-white px-2.5 py-1 font-semibold text-slate-700 hover:border-[#0f766e]"
            >
              vs {countryA.code === 'IN' ? 'BD' : 'IN'}
            </button>
            <button
              type="button"
              onClick={() => {
                setCodeB('DE');
                setCpB(chokepointA);
                setUseAutoFixB(false);
              }}
              className="cursor-pointer rounded-md border border-slate-200 bg-white px-2.5 py-1 font-semibold text-slate-700 hover:border-[#0f766e]"
            >
              vs DE (EUR)
            </button>
            <button
              type="button"
              onClick={() => {
                setCodeB('SG');
                setCpB(chokepointA);
                setUseAutoFixB(false);
              }}
              className="cursor-pointer rounded-md border border-slate-200 bg-white px-2.5 py-1 font-semibold text-slate-700 hover:border-[#0f766e]"
            >
              vs SG (SGD)
            </button>
          </div>

          {/* Scenario B Controls */}
          <div className="grid grid-cols-1 gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 sm:grid-cols-3">
            <select
              aria-label="Comparison hub"
              value={codeB}
              onChange={(e) => setCodeB(e.target.value as CountryCode)}
              className="h-9 rounded-md border border-slate-300 bg-white px-2 text-xs font-bold text-slate-900"
            >
              {COUNTRY_LIST.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.name} ({c.currencyCode})
                </option>
              ))}
            </select>
            <select
              aria-label="Comparison route"
              value={cpB}
              onChange={(e) => setCpB(e.target.value as ChokepointId)}
              className="h-9 rounded-md border border-slate-300 bg-white px-2 text-xs font-bold text-slate-900"
            >
              {CHOKEPOINT_PRESETS.map((cp) => (
                <option key={cp.id} value={cp.id}>
                  {cp.label}
                </option>
              ))}
            </select>
            <label className="flex h-9 cursor-pointer items-center gap-2 rounded-md border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-800">
              <input
                type="checkbox"
                checked={useAutoFixB}
                onChange={(e) => setUseAutoFixB(e.target.checked)}
                className="accent-[#0f766e]"
              />
              Apply Auto-Fix
            </label>
          </div>

          {/* Side-by-Side Comparison Table */}
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Metric</th>
                  <th className="px-4 py-3">
                    {t('compareColA')} · {countryA.code}
                  </th>
                  <th className="px-4 py-3">
                    {t('compareColB')} · {comp.countryB.code}
                    {useAutoFixB ? ' (Fixed)' : ''}
                  </th>
                  <th className="px-4 py-3 text-right">Diff (B vs A)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white font-mono tabular-nums">
                <tr>
                  <td className="px-4 py-2.5 font-sans font-semibold text-slate-700">
                    Covenant Status
                  </td>
                  <td className="px-4 py-2.5">
                    <span className={`rounded px-2 py-0.5 text-[10px] font-bold ${badgeClass(comp.metricsA.covenantStatus)}`}>
                      {comp.metricsA.covenantStatus}
                    </span>
                  </td>
                  <td className="px-4 py-2.5">
                    <span className={`rounded px-2 py-0.5 text-[10px] font-bold ${badgeClass(comp.metricsB.covenantStatus)}`}>
                      {comp.metricsB.covenantStatus}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-right text-xs text-slate-500">
                    {comp.metricsB.covenantStatus === comp.metricsA.covenantStatus
                      ? 'Same'
                      : `${comp.metricsA.covenantStatus} → ${comp.metricsB.covenantStatus}`}
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-sans font-semibold text-slate-700">
                    DSCR
                  </td>
                  <td className="px-4 py-2.5 font-bold text-slate-900">
                    {formatScaled(comp.metricsA.dscrX100, 2)}x
                  </td>
                  <td className="px-4 py-2.5 font-bold text-[#0f766e]">
                    {formatScaled(comp.metricsB.dscrX100, 2)}x
                  </td>
                  <td className={`px-4 py-2.5 text-right font-bold ${dscrDiff >= 0 ? 'text-emerald-700' : 'text-red-700'}`}>
                    {dscrDiff >= 0 ? '+' : ''}
                    {dscrDiff.toFixed(2)}x
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-sans font-semibold text-slate-700">
                    Cost Delta (USD)
                  </td>
                  <td className="px-4 py-2.5 text-slate-900">
                    {resultA.landedCostDeltaUsdCents >= 0n ? '+' : ''}
                    {formatCorridorCompact(resultA.landedCostDeltaUsdCents, '$', 'USD')}
                  </td>
                  <td className="px-4 py-2.5 text-slate-900">
                    {comp.resultB.landedCostDeltaUsdCents >= 0n ? '+' : ''}
                    {formatCorridorCompact(comp.resultB.landedCostDeltaUsdCents, '$', 'USD')}
                  </td>
                  <td className="px-4 py-2.5 text-right text-slate-600">
                    {formatCorridorCompact(
                      comp.resultB.landedCostDeltaUsdCents - resultA.landedCostDeltaUsdCents,
                      '$',
                      'USD'
                    )}
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-sans font-semibold text-slate-700">
                    Breakeven FX
                  </td>
                  <td className="px-4 py-2.5 text-slate-900">
                    {formatFxRate(comp.metricsA.breakevenFxScaled, 2)} {countryA.currencyCode}
                  </td>
                  <td className="px-4 py-2.5 text-slate-900">
                    {formatFxRate(comp.metricsB.breakevenFxScaled, 2)} {comp.countryB.currencyCode}
                  </td>
                  <td className="px-4 py-2.5 text-right text-xs text-slate-500">
                    Local scale
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-sans font-semibold text-slate-700">
                    Cash Runway
                  </td>
                  <td className="px-4 py-2.5 text-slate-900">
                    {comp.metricsA.cashRunwayDays}d
                  </td>
                  <td className="px-4 py-2.5 text-slate-900">
                    {comp.metricsB.cashRunwayDays}d
                  </td>
                  <td className={`px-4 py-2.5 text-right font-bold ${runwayDiff >= 0 ? 'text-emerald-700' : 'text-red-700'}`}>
                    {runwayDiff >= 0 ? '+' : ''}
                    {runwayDiff}d
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-sans font-semibold text-slate-700">
                    Transit Time
                  </td>
                  <td className="px-4 py-2.5 text-slate-900">{comp.transitA}d</td>
                  <td className="px-4 py-2.5 text-slate-900">{comp.transitB}d</td>
                  <td className="px-4 py-2.5 text-right text-slate-600">
                    {comp.transitB - comp.transitA >= 0 ? '+' : ''}
                    {comp.transitB - comp.transitA}d
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

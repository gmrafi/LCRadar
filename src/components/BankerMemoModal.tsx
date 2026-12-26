'use client';

import { useState } from 'react';
import { Check, Copy, Printer, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useLanguage } from './LanguageProvider';
import { LCRadarLogo } from './LCRadarLogo';
import {
  formatFxRate,
  formatMoneyMinor,
  formatScaled,
} from '@/lib/finance-engine';
import type {
  CfoPlaybook,
  CountryBaseline,
  CovenantStatus,
  GlobalIntelPayload,
  RecoveryLevers,
  SimulationResult,
  SmePreset,
} from '@/lib/types';

function statusBadgeVariant(
  status: CovenantStatus
): 'safe' | 'watchlist' | 'breach' {
  if (status === 'SAFE') return 'safe';
  if (status === 'WATCHLIST') return 'watchlist';
  return 'breach';
}

interface BankerMemoModalProps {
  open: boolean;
  onClose: () => void;
  country: CountryBaseline;
  preset: SmePreset;
  result: SimulationResult;
  levers: RecoveryLevers;
  playbook: CfoPlaybook;
  mt707Draft?: string;
  globalIntel?: GlobalIntelPayload | null;
}

export function BankerMemoModal({
  open,
  onClose,
  country,
  preset,
  result,
  levers,
  playbook,
  mt707Draft,
  globalIntel,
}: BankerMemoModalProps) {
  const { t } = useLanguage();
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const memoText = [
    'LCRADAR EXECUTIVE COVENANT REVIEW BRIEF',
    `Corridor: ${country.name} (${country.currencyCode}) | ${preset.title}`,
    `LC Value: ${formatMoneyMinor(preset.fobUsdCents + preset.baseFreightUsdCents, '$', true)} USD | Tenor: ${result.mitigated.financingDays} days`,
    `Baseline DSCR: ${formatScaled(result.baseline.dscrX100, 2)}x | Shocked DSCR: ${formatScaled(result.shocked.dscrX100, 2)}x (${result.shocked.covenantStatus}) | Mitigated DSCR: ${formatScaled(result.mitigated.dscrX100, 2)}x (${result.mitigated.covenantStatus})`,
    `Landed Cost Impact: ${formatMoneyMinor(result.landedCostDeltaLocalMinor, country.currencySymbol, false)} | Breakeven FX: ${formatFxRate(result.shocked.breakevenFxScaled, 2)} ${country.currencyCode}/USD`,
    playbook.bankerMemoSummary,
  ].join('\n');

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(memoText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  const todayStr = new Date().toISOString().slice(0, 10);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[1px] print:static print:bg-white print:p-0"
      role="dialog"
      aria-modal="true"
      aria-label="Banker Covenant Brief Report"
    >
      <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#d3d9de] bg-white shadow-2xl print:max-h-none print:max-w-none print:rounded-none print:border-0 print:shadow-none">
        {/* Modal Toolbar */}
        <div className="no-print flex items-center justify-between border-b border-[#d3d9de] bg-[#f9fafb] px-5 py-3.5">
          <div className="text-sm font-bold text-[#151f28]">
            {t('memoModalTitle')}
          </div>
          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" onClick={handleCopy}>
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#0f766e]" />
                  {t('btnCopied')}
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  {t('memoCopySummary')}
                </>
              )}
            </Button>
            <Button size="sm" onClick={() => window.print()}>
              <Printer className="h-3.5 w-3.5" />
              {t('memoPrintPdf')}
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={onClose}
              aria-label="Close report"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Formatted Institutional Report Body */}
        <div className="flex-1 space-y-6 overflow-y-auto bg-white p-6 sm:p-8 print:overflow-visible">
          {/* Report Masthead */}
          <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-[#0f766e] pb-5">
            <div className="flex items-center gap-3">
              <LCRadarLogo size={42} />
              <div>
                <h2 className="text-xl font-extrabold tracking-tight text-[#151f28]">
                  LCRadar Covenant Brief
                </h2>
                <p className="text-xs font-medium text-[#5c6773]">
                  Letter of Credit Stress-Test &amp; Recovery Summary
                </p>
              </div>
            </div>
            <div className="text-right text-xs text-[#5c6773]">
              <p className="font-mono font-semibold text-[#151f28]">
                DATE: {todayStr}
              </p>
              <p className="mt-0.5">
                {country.name} ({country.currencyCode})
              </p>
              <p className="mt-0.5 font-medium text-[#0f766e]">
                {preset.sector}
              </p>
            </div>
          </div>

          {/* Shipment Header Grid */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-lg border border-[#d3d9de] bg-[#f9fafb] p-3">
              <p className="text-[11px] font-semibold uppercase text-[#5c6773]">
                Shipment
              </p>
              <p className="mt-1 text-xs font-bold text-[#151f28]">
                {preset.title}
              </p>
            </div>
            <div className="rounded-lg border border-[#d3d9de] bg-[#f9fafb] p-3">
              <p className="text-[11px] font-semibold uppercase text-[#5c6773]">
                LC Benchmark
              </p>
              <p className="mt-1 font-mono text-xs font-bold text-[#151f28]">
                {formatMoneyMinor(
                  preset.fobUsdCents + preset.baseFreightUsdCents,
                  '$',
                  true
                )}{' '}
                USD
              </p>
            </div>
            <div className="rounded-lg border border-[#d3d9de] bg-[#f9fafb] p-3">
              <p className="text-[11px] font-semibold uppercase text-[#5c6773]">
                Breakeven FX
              </p>
              <p className="mt-1 font-mono text-xs font-bold text-[#0f766e]">
                {formatFxRate(result.shocked.breakevenFxScaled, 2)}{' '}
                {country.currencyCode}
              </p>
            </div>
            <div className="rounded-lg border border-[#d3d9de] bg-[#f9fafb] p-3">
              <p className="text-[11px] font-semibold uppercase text-[#5c6773]">
                Target Tenor
              </p>
              <p className="mt-1 font-mono text-xs font-bold text-[#151f28]">
                {result.mitigated.financingDays} Days
              </p>
            </div>
          </div>

          {/* 3-Column Comparison Table */}
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wide text-[#0f766e]">
              1. Covenant Stress Comparison
            </h3>
            <div className="mt-2 overflow-hidden rounded-lg border border-[#d3d9de]">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#f3f5f6] text-[11px] font-bold uppercase text-[#5c6773]">
                  <tr>
                    <th className="px-4 py-2.5">Metric</th>
                    <th className="px-4 py-2.5 text-right">Baseline</th>
                    <th className="px-4 py-2.5 text-right">Post-Shock</th>
                    <th className="px-4 py-2.5 text-right">Mitigated</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#d3d9de]">
                  <tr>
                    <td className="px-4 py-2.5 font-semibold text-[#151f28]">
                      Total Landed Cost ({country.currencyCode})
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums">
                      {formatMoneyMinor(
                        result.baseline.totalLandedCostLocalMinor,
                        country.currencySymbol,
                        false
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums">
                      {formatMoneyMinor(
                        result.shocked.totalLandedCostLocalMinor,
                        country.currencySymbol,
                        false
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono font-bold text-[#0f766e] tabular-nums">
                      {formatMoneyMinor(
                        result.mitigated.totalLandedCostLocalMinor,
                        country.currencySymbol,
                        false
                      )}
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5 font-semibold text-[#151f28]">
                      DSCR (Target {formatScaled(preset.covenantThresholdX100, 2)}x)
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums">
                      {formatScaled(result.baseline.dscrX100, 2)}x
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono font-semibold text-[#b91c1c] tabular-nums">
                      {formatScaled(result.shocked.dscrX100, 2)}x
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono font-bold text-[#151f28] tabular-nums">
                      {formatScaled(result.mitigated.dscrX100, 2)}x
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5 font-semibold text-[#151f28]">
                      Cash Runway (Days)
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums">
                      {result.baseline.cashRunwayDays}d
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums">
                      {result.shocked.cashRunwayDays}d
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono font-bold text-[#151f28] tabular-nums">
                      {result.mitigated.cashRunwayDays}d
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5 font-semibold text-[#151f28]">
                      Covenant Status
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <Badge
                        variant={statusBadgeVariant(
                          result.baseline.covenantStatus
                        )}
                      >
                        {result.baseline.covenantStatus}
                      </Badge>
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <Badge
                        variant={statusBadgeVariant(
                          result.shocked.covenantStatus
                        )}
                      >
                        {result.shocked.covenantStatus}
                      </Badge>
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <Badge
                        variant={statusBadgeVariant(
                          result.mitigated.covenantStatus
                        )}
                      >
                        {result.mitigated.covenantStatus}
                      </Badge>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Active Mitigation Levers + Playbook */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
              <h3 className="text-xs font-bold uppercase tracking-wide text-[#0f766e]">
                2. Proposed Borrower Actions
              </h3>
              <ul className="mt-2.5 space-y-1.5 text-xs text-[#151f28]">
                <li>
                  Price pass-through:{' '}
                  <strong className="font-mono">
                    +{formatScaled(BigInt(levers.pricePassThroughBps), 2)}%
                  </strong>
                </li>
                <li>
                  Cash buffer reserve:{' '}
                  <strong className="font-mono">
                    {formatMoneyMinor(
                      levers.cashBufferInjectionLocalMinor,
                      country.currencySymbol,
                      false
                    )}
                  </strong>
                </li>
                <li>
                  Tenor extension request:{' '}
                  <strong className="font-mono">
                    +{levers.tenorExtensionDays} days
                  </strong>
                </li>
              </ul>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <h3 className="text-xs font-bold uppercase tracking-wide text-slate-900">
                3. Executive Note
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#151f28]">
                {playbook.bankerMemoSummary}
              </p>
            </div>
          </div>

          {mt707Draft && (
            <div className="space-y-1.5">
              <h3 className="text-xs font-bold uppercase tracking-wide text-slate-700">
                4. Draft SWIFT MT707 Amendment Request
              </h3>
              <pre className="overflow-x-auto rounded-lg border border-slate-200 bg-slate-900 p-3 font-mono text-[10px] leading-relaxed text-emerald-200">
                {mt707Draft}
              </pre>
            </div>
          )}

          {/* Live Macro Market Context Snapshot */}
          <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs sm:grid-cols-4">
            <div>
              <p className="text-[10px] font-bold uppercase text-slate-500">Live FX Spot</p>
              <p className="mt-0.5 font-mono font-bold text-slate-900">
                {globalIntel?.fxRates[country.code]
                  ? `${globalIntel.fxRates[country.code]!.rate.toFixed(2)} ${country.currencyCode}`
                  : `${formatFxRate(country.baseFxScaled, 2)} ${country.currencyCode}`}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase text-slate-500">WB CPI Inflation</p>
              <p className="mt-0.5 font-mono font-bold text-slate-900">
                {globalIntel?.worldBankCpi[country.code]
                  ? `${globalIntel.worldBankCpi[country.code]!.value}% (${globalIntel.worldBankCpi[country.code]!.year})`
                  : 'Baseline'}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase text-slate-500">WB Tariff Rate</p>
              <p className="mt-0.5 font-mono font-bold text-slate-900">
                {globalIntel?.worldBankTariff[country.code]
                  ? `${globalIntel.worldBankTariff[country.code]!.value}%`
                  : `${formatScaled(country.customsDutyBps, 2)}%`}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase text-slate-500">FX Model Bench</p>
              <p className="mt-0.5 font-mono font-bold text-[#0f766e]">
                {formatFxRate(country.baseFxScaled, 2)} {country.currencyCode}
              </p>
            </div>
          </div>

          {/* Report Footer */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#d3d9de] pt-4 text-[11px] text-[#5c6773]">
            <span>Generated by LCRadar (Exact Integer BigInt Engine)</span>
            <span>Design &amp; Developed by Md Golam Mubasshir Rafi</span>
          </div>
        </div>
      </div>
    </div>
  );
}

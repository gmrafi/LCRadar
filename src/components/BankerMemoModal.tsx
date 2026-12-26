'use client';

import { useState } from 'react';
import { Check, Copy, FileText, Printer, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatFxRate, formatMoneyMinor, formatScaled } from '@/lib/finance-engine';
import type {
  CfoPlaybook,
  CountryBaseline,
  RecoveryLevers,
  SimulationResult,
  SmePreset,
} from '@/lib/types';

interface BankerMemoModalProps {
  open: boolean;
  onClose: () => void;
  country: CountryBaseline;
  preset: SmePreset;
  result: SimulationResult;
  levers: RecoveryLevers;
  playbook: CfoPlaybook;
}

export function BankerMemoModal({
  open,
  onClose,
  country,
  preset,
  result,
  levers,
  playbook,
}: BankerMemoModalProps) {
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const memoText = [
    'LCRADAR: COVENANT REVIEW BRIEF',
    `Corridor: ${country.name} (${country.currencyCode}) | ${preset.title}`,
    `LC Value: ${formatMoneyMinor(preset.fobUsdCents + preset.baseFreightUsdCents, '$', true)} USD | Tenor: ${result.mitigated.financingDays} days`,
    '',
    '1. KEY METRICS',
    `   - Baseline DSCR: ${formatScaled(result.baseline.dscrX100, 2)}x (${result.baseline.covenantStatus})`,
    `   - Post-Shock DSCR: ${formatScaled(result.shocked.dscrX100, 2)}x (${result.shocked.covenantStatus})`,
    `   - Mitigated DSCR: ${formatScaled(result.mitigated.dscrX100, 2)}x (${result.mitigated.covenantStatus})`,
    `   - Landed Cost Impact: ${formatMoneyMinor(result.landedCostDeltaLocalMinor, country.currencySymbol, true)}`,
    `   - Freight & Rate Delta (USD): ${formatMoneyMinor(result.landedCostDeltaUsdCents, '$', true)}`,
    `   - Breakeven FX Rate: ${formatFxRate(result.shocked.breakevenFxScaled, 4)} ${country.currencyCode}/USD`,
    `   - Cash Runway: ${result.mitigated.cashRunwayDays} days`,
    '',
    '2. ACTIVE MITIGATION PLAN',
    `   - Price Pass-Through: ${formatScaled(BigInt(levers.pricePassThroughBps), 2)}%`,
    `   - Cash Buffer Injection: ${formatMoneyMinor(levers.cashBufferInjectionLocalMinor, country.currencySymbol, false)}`,
    `   - Requested Tenor Extension: +${levers.tenorExtensionDays} days`,
    '',
    '3. SUMMARY',
    `   ${playbook.bankerMemoSummary}`,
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

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="Banker Covenant Brief"
    >
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-xl bg-white shadow-xl">
        <div className="no-print flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-[#1f7a5c]" />
            <div>
              <h2 className="text-sm font-semibold text-[#151f28]">
                Banker Covenant Brief
              </h2>
              <p className="text-xs text-[#5c6773]">
                Ready to share with your relationship manager
              </p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            aria-label="Close memo"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          <pre className="whitespace-pre-wrap rounded-lg border border-slate-200 bg-slate-50 p-4 font-mono text-xs leading-relaxed text-slate-800">
            {memoText}
          </pre>
        </div>

        <div className="no-print flex flex-wrap items-center justify-end gap-2 border-t border-slate-200 px-5 py-3.5">
          <Button variant="secondary" onClick={() => window.print()}>
            <Printer className="h-3.5 w-3.5" />
            Print / PDF
          </Button>
          <Button onClick={handleCopy}>
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Copy Brief
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}

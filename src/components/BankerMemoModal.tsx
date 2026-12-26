'use client';

import { useState } from 'react';
import { Check, Copy, FileText, Printer, X } from 'lucide-react';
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
    'LCRADAR — PROACTIVE COVENANT PRE-EMPTION MEMO',
    `Corridor: ${country.name} (${country.currencyCode}) · ${preset.title}`,
    `LC Benchmark: ${formatMoneyMinor(preset.fobUsdCents + preset.baseFreightUsdCents, '$', true)} USD · Tenor ${result.mitigated.financingDays} days`,
    '',
    '1. VERIFIED DETERMINISTIC METRICS (BigInt Minor-Unit Engine)',
    `   - Baseline DSCR: ${formatScaled(result.baseline.dscrX100, 2)}x (${result.baseline.covenantStatus})`,
    `   - Post-Shock DSCR: ${formatScaled(result.shocked.dscrX100, 2)}x (${result.shocked.covenantStatus})`,
    `   - Mitigated DSCR: ${formatScaled(result.mitigated.dscrX100, 2)}x (${result.mitigated.covenantStatus})`,
    `   - Landed Cost Delta: ${formatMoneyMinor(result.landedCostDeltaLocalMinor, country.currencySymbol, true)} (${formatMoneyMinor(result.landedCostDeltaUsdCents, '$', true)} freight & rate USD)`,
    `   - Breakeven FX Rate: ${formatFxRate(result.shocked.breakevenFxScaled, 4)} ${country.currencyCode}/USD`,
    `   - Cash Runway: ${result.mitigated.cashRunwayDays} days`,
    '',
    '2. ACTIVE BORROWER MITIGATION LEVERS',
    `   - Domestic Price Pass-Through: ${formatScaled(BigInt(levers.pricePassThroughBps), 2)}%`,
    `   - Cash Buffer Injection: ${formatMoneyMinor(levers.cashBufferInjectionLocalMinor, country.currencySymbol, false)}`,
    `   - Requested UPAS / LC Tenor Extension: +${levers.tenorExtensionDays} days`,
    '',
    '3. SUMMARY BRIEF',
    `   ${playbook.bankerMemoSummary}`,
    '',
    'Note: Illustrative simulation generated from benchmark corridor inputs; not a bank credit commitment or financial advice.',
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
      aria-label="Banker Covenant Pre-Emption Memo"
    >
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-xl bg-white shadow-xl">
        <div className="no-print flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-[#0f4c5c]" />
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Banker Covenant Pre-Emption Memo
              </h2>
              <p className="text-xs text-slate-500">
                Borrower-to-lender summary backed by verified BigInt figures
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
            aria-label="Close memo"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          <pre className="whitespace-pre-wrap rounded-lg border border-slate-200 bg-slate-50 p-4 font-mono text-xs leading-relaxed text-slate-800">
            {memoText}
          </pre>
        </div>

        <div className="no-print flex flex-wrap items-center justify-end gap-2 border-t border-slate-200 px-5 py-3.5">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Printer className="h-3.5 w-3.5" />
            Print / PDF
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0f4c5c] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#0b3b47]"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5" />
                Copied Memo
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Copy Memo Text
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

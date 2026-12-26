'use client';

import { Binary, X } from 'lucide-react';
import type { ScenarioMetrics } from '@/lib/types';

interface ProofLedgerDrawerProps {
  open: boolean;
  onClose: () => void;
  metrics: ScenarioMetrics;
  title: string;
}

export function ProofLedgerDrawer({
  open,
  onClose,
  metrics,
  title,
}: ProofLedgerDrawerProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="Deterministic BigInt Math Proof Ledger"
    >
      <div className="flex h-full w-full max-w-xl flex-col bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2">
            <Binary className="h-4 w-4 text-[#0f4c5c]" />
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Deterministic Proof Ledger
              </h2>
              <p className="text-xs text-slate-500">
                {title} · Pure TypeScript BigInt (zero floating-point drift)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
            aria-label="Close proof ledger"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          <p className="mb-4 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
            Every figure below is computed deterministically in exact integer
            minor units (half-away-from-zero rounding). No LLM performs
            arithmetic in CorridorCash.
          </p>

          <div className="space-y-3">
            {metrics.proofLedger.map((entry) => (
              <div
                key={entry.step}
                className="rounded-lg border border-slate-200 bg-white p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-900">
                    {entry.step}. {entry.label}
                  </span>
                  <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-medium text-slate-600">
                    {entry.unit}
                  </span>
                </div>
                <p className="mt-1.5 font-mono text-[11px] text-slate-500">
                  {entry.formula}
                </p>
                <p className="mt-1 font-mono text-xs font-semibold text-[#0f4c5c] tabular-nums">
                  = {entry.rawValue}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

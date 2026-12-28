'use client';

import { Binary, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useLanguage } from './LanguageProvider';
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
  const { t } = useLanguage();
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="Calculation Audit Ledger"
    >
      <div className="flex h-full w-full max-w-xl flex-col bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2">
            <Binary className="h-4 w-4 text-[#14532d]" />
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                {t('ledgerTitle')}
              </h2>
              <p className="text-xs text-slate-500">
                {title} | {t('ledgerSubtitle')}
              </p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            aria-label="Close ledger"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto p-5">
          {metrics.proofLedger.map((entry) => (
            <div
              key={entry.step}
              className="rounded-lg border border-slate-200 bg-slate-50/50 p-3.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-900">
                  {entry.step}. {entry.label}
                </span>
                <Badge variant="secondary" className="font-mono text-[10px]">
                  {entry.unit}
                </Badge>
              </div>
              <p className="mt-1.5 font-mono text-[11px] text-slate-500">
                {entry.formula}
              </p>
              <p className="mt-1 font-mono text-xs font-bold text-[#14532d] tabular-nums">
                = {entry.rawValue}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

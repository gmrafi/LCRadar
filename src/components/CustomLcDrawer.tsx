'use client';

import { useEffect, useState } from 'react';
import { RotateCcw, SlidersHorizontal, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useLanguage } from './LanguageProvider';
import type { CountryBaseline, SmePreset } from '@/lib/types';

export interface CustomLcOverrides {
  fobUsdCents: bigint;
  baseFreightUsdCents: bigint;
  baseRevenueLocalMinor: bigint;
  startingCashLocalMinor: bigint;
  fixedOperatingExpenseLocalMinor: bigint;
  baseDebtServiceLocalMinor: bigint;
  customsDutyBps: bigint;
  covenantThresholdX100: bigint;
}

interface CustomLcDrawerProps {
  open: boolean;
  onClose: () => void;
  country: CountryBaseline;
  basePreset: SmePreset;
  currentOverrides: CustomLcOverrides | null;
  onApply: (overrides: CustomLcOverrides) => void;
  onReset: () => void;
}

function toWholeUnits(minor: bigint): string {
  return String(Math.round(Number(minor) / 100));
}

function parsePositiveMinor(raw: string, fallback: bigint): bigint {
  const cleaned = raw.replace(/[^0-9.]/g, '');
  const num = Number(cleaned);
  if (!Number.isFinite(num) || num <= 0) return fallback;
  return BigInt(Math.round(num * 100));
}

export function CustomLcDrawer({
  open,
  onClose,
  country,
  basePreset,
  currentOverrides,
  onApply,
  onReset,
}: CustomLcDrawerProps) {
  const { t } = useLanguage();
  const [fobUsd, setFobUsd] = useState('');
  const [freightUsd, setFreightUsd] = useState('');
  const [revenueLocal, setRevenueLocal] = useState('');
  const [cashLocal, setCashLocal] = useState('');
  const [opexLocal, setOpexLocal] = useState('');
  const [debtLocal, setDebtLocal] = useState('');
  const [dutyPct, setDutyPct] = useState('');
  const [targetDscr, setTargetDscr] = useState('');

  useEffect(() => {
    if (!open) return;
    const src = currentOverrides;
    setFobUsd(toWholeUnits(src?.fobUsdCents ?? basePreset.fobUsdCents));
    setFreightUsd(toWholeUnits(src?.baseFreightUsdCents ?? basePreset.baseFreightUsdCents));
    setRevenueLocal(toWholeUnits(src?.baseRevenueLocalMinor ?? basePreset.baseRevenueLocalMinor));
    setCashLocal(toWholeUnits(src?.startingCashLocalMinor ?? basePreset.startingCashLocalMinor));
    setOpexLocal(
      toWholeUnits(
        src?.fixedOperatingExpenseLocalMinor ?? basePreset.fixedOperatingExpenseLocalMinor
      )
    );
    setDebtLocal(toWholeUnits(src?.baseDebtServiceLocalMinor ?? basePreset.baseDebtServiceLocalMinor));
    setDutyPct((Number(src?.customsDutyBps ?? country.customsDutyBps) / 100).toFixed(2));
    setTargetDscr(
      (Number(src?.covenantThresholdX100 ?? basePreset.covenantThresholdX100) / 100).toFixed(2)
    );
  }, [open, basePreset, country, currentOverrides]);

  if (!open) return null;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const dutyNum = Number(dutyPct);
    const safeDutyBps =
      Number.isFinite(dutyNum) && dutyNum >= 0 && dutyNum <= 100
        ? BigInt(Math.round(dutyNum * 100))
        : country.customsDutyBps;

    const dscrNum = Number(targetDscr);
    const safeDscrX100 =
      Number.isFinite(dscrNum) && dscrNum >= 0.5 && dscrNum <= 5
        ? BigInt(Math.round(dscrNum * 100))
        : basePreset.covenantThresholdX100;

    onApply({
      fobUsdCents: parsePositiveMinor(fobUsd, basePreset.fobUsdCents),
      baseFreightUsdCents: parsePositiveMinor(freightUsd, basePreset.baseFreightUsdCents),
      baseRevenueLocalMinor: parsePositiveMinor(revenueLocal, basePreset.baseRevenueLocalMinor),
      startingCashLocalMinor: parsePositiveMinor(cashLocal, basePreset.startingCashLocalMinor),
      fixedOperatingExpenseLocalMinor: parsePositiveMinor(
        opexLocal,
        basePreset.fixedOperatingExpenseLocalMinor
      ),
      baseDebtServiceLocalMinor: parsePositiveMinor(debtLocal, basePreset.baseDebtServiceLocalMinor),
      customsDutyBps: safeDutyBps,
      covenantThresholdX100: safeDscrX100,
    });
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/45 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label={t('customLcTitle')}
    >
      <div className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-[#0f766e]" />
            <div>
              <h2 className="text-sm font-bold text-slate-900">{t('customLcTitle')}</h2>
              <p className="text-[11px] text-slate-500">{t('customLcSubtitle')}</p>
            </div>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close">
            <X className="h-4 w-4" />
          </Button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-y-auto p-5">
          <div className="mb-3 rounded-lg border border-emerald-200 bg-emerald-50/50 px-3 py-2 text-xs text-slate-700">
            Active Hub: <strong className="text-slate-900">{country.name}</strong> ({country.currencyCode} · {country.currencySymbol})
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="text-xs font-semibold text-slate-700">
              FOB Goods Value (USD)
              <input
                type="number"
                min={1000}
                step={500}
                value={fobUsd}
                onChange={(e) => setFobUsd(e.target.value)}
                className="mt-1 h-9 w-full rounded-md border border-slate-300 px-2.5 font-mono text-xs font-bold text-slate-900 focus:border-[#0f766e] focus:outline-none"
              />
            </label>
            <label className="text-xs font-semibold text-slate-700">
              Ocean Freight (USD)
              <input
                type="number"
                min={100}
                step={100}
                value={freightUsd}
                onChange={(e) => setFreightUsd(e.target.value)}
                className="mt-1 h-9 w-full rounded-md border border-slate-300 px-2.5 font-mono text-xs font-bold text-slate-900 focus:border-[#0f766e] focus:outline-none"
              />
            </label>
            <label className="text-xs font-semibold text-slate-700">
              Expected Revenue ({country.currencyCode})
              <input
                type="number"
                min={100}
                value={revenueLocal}
                onChange={(e) => setRevenueLocal(e.target.value)}
                className="mt-1 h-9 w-full rounded-md border border-slate-300 px-2.5 font-mono text-xs font-bold text-slate-900 focus:border-[#0f766e] focus:outline-none"
              />
            </label>
            <label className="text-xs font-semibold text-slate-700">
              Opening Cash ({country.currencyCode})
              <input
                type="number"
                min={100}
                value={cashLocal}
                onChange={(e) => setCashLocal(e.target.value)}
                className="mt-1 h-9 w-full rounded-md border border-slate-300 px-2.5 font-mono text-xs font-bold text-slate-900 focus:border-[#0f766e] focus:outline-none"
              />
            </label>
            <label className="text-xs font-semibold text-slate-700">
              Fixed Opex ({country.currencyCode})
              <input
                type="number"
                min={100}
                value={opexLocal}
                onChange={(e) => setOpexLocal(e.target.value)}
                className="mt-1 h-9 w-full rounded-md border border-slate-300 px-2.5 font-mono text-xs font-bold text-slate-900 focus:border-[#0f766e] focus:outline-none"
              />
            </label>
            <label className="text-xs font-semibold text-slate-700">
              Debt Service Due ({country.currencyCode})
              <input
                type="number"
                min={100}
                value={debtLocal}
                onChange={(e) => setDebtLocal(e.target.value)}
                className="mt-1 h-9 w-full rounded-md border border-slate-300 px-2.5 font-mono text-xs font-bold text-slate-900 focus:border-[#0f766e] focus:outline-none"
              />
            </label>
            <label className="text-xs font-semibold text-slate-700">
              Customs Duty &amp; VAT (%)
              <input
                type="number"
                min={0}
                max={100}
                step={0.5}
                value={dutyPct}
                onChange={(e) => setDutyPct(e.target.value)}
                className="mt-1 h-9 w-full rounded-md border border-slate-300 px-2.5 font-mono text-xs font-bold text-slate-900 focus:border-[#0f766e] focus:outline-none"
              />
            </label>
            <label className="text-xs font-semibold text-slate-700">
              Bank Target DSCR (x)
              <input
                type="number"
                min={0.5}
                max={5}
                step={0.05}
                value={targetDscr}
                onChange={(e) => setTargetDscr(e.target.value)}
                className="mt-1 h-9 w-full rounded-md border border-slate-300 px-2.5 font-mono text-xs font-bold text-slate-900 focus:border-[#0f766e] focus:outline-none"
              />
            </label>
          </div>

          <div className="mt-auto flex items-center gap-2 border-t border-slate-200 pt-4">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => {
                onReset();
                onClose();
              }}
              className="gap-1.5"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {t('customLcReset')}
            </Button>
            <Button
              type="submit"
              size="sm"
              className="flex-1 bg-[#0f766e] text-white hover:bg-[#0d625c]"
            >
              {t('customLcApply')}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

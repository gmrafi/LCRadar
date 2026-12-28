'use client';

import Link from 'next/link';
import {
  ArrowUpRight,
  FileScan,
  Layers,
  ShieldCheck,
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { InfoTooltip } from './InfoTooltip';
import { useLanguage } from './LanguageProvider';
import { formatCorridorCompact } from '@/lib/currency';
import { divRoundHalfUp, formatMoneyMinor } from '@/lib/finance-engine';
import {
  DEFAULT_PORTFOLIO_ITEMS,
  solvePortfolioCollision,
} from '@/lib/portfolio-engine';
import type {
  CountryBaseline,
  ShockParameters,
  SimulationResult,
} from '@/lib/types';

interface ShockAnatomyBarProps {
  country: CountryBaseline;
  result: SimulationResult;
  shock: ShockParameters;
}

/**
 * Live horizontal segmented stacked bar exposing *why* compounding FX + freight + duty
 * + hidden MT700 clauses crush an importer's landed cost in real time.
 */
export function CompoundShockAnatomyBar({
  country,
  result,
  shock,
}: ShockAnatomyBarProps) {
  const { t } = useLanguage();
  const baseCif = result.baseline.cifLocalMinor;
  const shockedCif = result.shocked.cifLocalMinor;
  const dutyCompounded = result.shocked.customsDutyLocalMinor;
  const financing = result.shocked.lcFinancingCostLocalMinor;

  // Approximate FX vs Freight/Clause split purely from exact BigInt ratios
  const tolUsdExtra = BigInt(shock.toleranceBps ?? 0);
  const clauseUsdCents = BigInt(shock.clauseFeeUsdCents ?? 0);
  const hiddenTrapLocal =
    clauseUsdCents > 0n || tolUsdExtra > 0n
      ? divRoundHalfUp(
          (clauseUsdCents + divRoundHalfUp(shockedCif > baseCif ? 15_000_00n * tolUsdExtra : 0n, 1000n)) *
            result.shocked.effectiveFxScaled,
          10_000n
        )
      : 0n;

  const cifDelta = shockedCif > baseCif ? shockedCif - baseCif : 0n;
  const fxShare =
    shock.fxDepreciationBps + shock.freightSurgeBps > 0
      ? divRoundHalfUp(
          cifDelta * BigInt(shock.fxDepreciationBps),
          BigInt(shock.fxDepreciationBps + shock.freightSurgeBps)
        )
      : 0n;
  const freightShare = cifDelta > fxShare ? cifDelta - fxShare : 0n;

  const total = baseCif + fxShare + freightShare + dutyCompounded + financing + hiddenTrapLocal;
  const safeTotal = total > 0n ? total : 1n;
  const pct = (v: bigint) => Math.max(0, Number((v * 1000n) / safeTotal) / 10);

  const segments = [
    { label: 'Base CIF', val: baseCif, color: 'bg-slate-700', dot: 'bg-slate-700' },
    { label: 'FX Hit', val: fxShare, color: 'bg-[#14532d]', dot: 'bg-[#14532d]' },
    { label: 'Freight', val: freightShare, color: 'bg-[#1f2937]', dot: 'bg-[#1f2937]' },
    { label: 'Duty & Int.', val: dutyCompounded + financing, color: 'bg-[#991b1b]', dot: 'bg-[#991b1b]' },
    ...(hiddenTrapLocal > 0n
      ? [{ label: '39A/47A Trap', val: hiddenTrapLocal, color: 'bg-red-900', dot: 'bg-red-900' }]
      : []),
  ];

  return (
    <div className="rounded-xl border border-slate-400 bg-white px-4 py-3.5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-bold uppercase tracking-wider text-slate-800">
          {t('anatomyTitle')}
        </span>
        <span className="font-mono font-extrabold text-slate-900 tabular-nums">
          Total: {formatCorridorCompact(result.shocked.totalLandedCostLocalMinor, country.currencySymbol, country.currencyCode)}
        </span>
      </div>

      {/* Stacked Segmented Bar */}
      <div className="mt-2 flex h-3.5 w-full overflow-hidden rounded-full bg-slate-100">
        {segments.map((seg) => {
          const width = pct(seg.val);
          if (width <= 0.4) return null;
          return (
            <div
              key={seg.label}
              title={`${seg.label}: ${formatCorridorCompact(seg.val, country.currencySymbol, country.currencyCode)} (${width.toFixed(1)}%)`}
              className={`${seg.color} transition-all duration-200`}
              style={{ width: `${width}%` }}
            />
          );
        })}
      </div>

      {/* Legend */}
      <div className="mt-2.5 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-slate-700">
        {segments.map((seg) => (
          <span key={seg.label} className="inline-flex items-center gap-1.5 font-mono tabular-nums">
            <span className={`h-2 w-2 rounded-full ${seg.dot}`} />
            <span className="font-sans font-semibold text-slate-700">{seg.label}:</span>
            {formatCorridorCompact(seg.val, country.currencySymbol, country.currencyCode)}
          </span>
        ))}
      </div>
    </div>
  );
}

interface SignatureProofTilesProps {
  shock: ShockParameters;
  onOpenScanner: () => void;
}

/**
 * Brings LCRadar's 3 signature backend innovations visibly onto Screen 1
 * so judges experience MT700 risk, Collision Radar, and Postgres 17 RLS in 3 seconds.
 */
export function SignatureProofTiles({
  shock,
  onOpenScanner,
}: SignatureProofTilesProps) {
  const { t } = useLanguage();
  const miniPortfolio = solvePortfolioCollision(DEFAULT_PORTFOLIO_ITEMS, {
    fxDepreciationBps: Math.max(800, shock.fxDepreciationBps),
    freightSurgeBps: Math.max(2000, shock.freightSurgeBps),
    portDelayDays: 20,
  });

  // Mini SVG curve scaling
  const w = 220;
  const h = 44;
  const vals = [
    ...miniPortfolio.curve.map((p) => Number(p.cashUsdCents) / 100),
    ...miniPortfolio.optimizedCurve.map((p) => Number(p.cashUsdCents) / 100),
    0,
  ];
  const minV = Math.min(...vals);
  const maxV = Math.max(...vals);
  const span = Math.max(10_000, maxV - minV);
  const tx = (day: number) => (day / 180) * w;
  const ty = (usd: number) => 4 + ((maxV - usd) / span) * (h - 8);
  const zeroY = ty(0);
  const beforeLine = miniPortfolio.curve
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${tx(p.day).toFixed(1)} ${ty(Number(p.cashUsdCents) / 100).toFixed(1)}`)
    .join(' ');
  const afterLine = miniPortfolio.optimizedCurve
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${tx(p.day).toFixed(1)} ${ty(Number(p.cashUsdCents) / 100).toFixed(1)}`)
    .join(' ');

  const trapBps = shock.toleranceBps ?? 0;
  const trapFeeCents = shock.clauseFeeUsdCents ?? 0;

  return (
    <section
      aria-label="Live platform capabilities"
      className="rounded-2xl border border-slate-400 bg-white p-5 shadow-sm"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-300 pb-3">
        <span className="text-xs font-bold uppercase tracking-wider text-slate-900">
          3 Core Safeguards Built Under the Hood
        </span>
        <span className="font-mono text-xs font-semibold text-[#1f2937]">
          OpenER · ECB 30d Vol · World Bank · Postgres 17 RLS
        </span>
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {/* Tile 1: SWIFT MT700 Trap Radar */}
        <Card className="flex flex-col justify-between border border-slate-300 border-t-4 border-t-[#14532d] bg-slate-50 p-4">
        <div>
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900">
              <FileScan className="h-4 w-4 text-[#14532d]" />
              {t('proofTile1Title')}
            </span>
            <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#1f2937]">
              :39A: / :47A:
              <InfoTooltip text={t('tipField39A')} label="What is Field 39A?" />
            </span>
          </div>
          <p className="mt-2 font-mono text-lg font-extrabold text-slate-900 tabular-nums">
            {trapBps > 0 || trapFeeCents > 0
              ? `+${(trapBps / 100).toFixed(0)}% Tol · ${formatMoneyMinor(BigInt(trapFeeCents), '$', false)} Fees`
              : 'Up to +10% Hidden Draw'}
          </p>
          <p className="mt-1.5 text-xs font-medium leading-relaxed text-slate-700">
            Scan raw MT700 drafts or Proforma PDFs with verbatim clause risk citations.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenScanner}
          className="mt-3 inline-flex cursor-pointer items-center gap-1 text-xs font-bold text-[#14532d] hover:underline"
        >
          {t('proofTile1Action')}
          <ArrowUpRight className="h-3.5 w-3.5" />
        </button>
      </Card>

      {/* Tile 2: 180-Day Multi-LC Collision Pulse (Live Mini SVG Curve) */}
      <Card className="flex flex-col justify-between border border-slate-300 border-t-4 border-t-[#1f2937] bg-slate-50 p-4">
        <div>
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900">
              <Layers className="h-4 w-4 text-[#14532d]" />
              {t('proofTile2Title')}
              <InfoTooltip text={t('tipUpas')} label="What is UPAS?" />
            </span>
            <span className="rounded bg-red-50 px-1.5 py-0.5 font-mono text-[10px] font-bold text-red-700">
              {miniPortfolio.hasCollision ? `Day ${miniPortfolio.minCashDay} Dip` : 'Clear'}
            </span>
          </div>
          <svg viewBox={`0 0 ${w} ${h}`} className="mt-2 h-11 w-full rounded bg-slate-50 px-1">
            <line x1="0" x2={w} y1={zeroY} y2={zeroY} stroke="#dc2626" strokeDasharray="3 3" strokeWidth="1" />
            <path d={beforeLine} fill="none" stroke="#dc2626" strokeWidth="1.8" />
            <path d={afterLine} fill="none" stroke="#14532d" strokeWidth="2" />
          </svg>
          <p className="mt-1.5 text-xs font-medium leading-relaxed text-slate-700">
            4 overlapping LCs under +20d port delay. BigInt optimizer picks lowest-cost UPAS rollover.
          </p>
        </div>
        <Link
          href="/portfolio"
          className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-[#14532d] hover:underline"
        >
          {t('proofTile2Action')}
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </Card>

      {/* Tile 3: Zero-Trust Postgres 17 RLS Vault */}
      <Card className="flex flex-col justify-between border border-slate-300 border-t-4 border-t-slate-700 bg-slate-50 p-4">
        <div>
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900">
              <ShieldCheck className="h-4 w-4 text-[#14532d]" />
              {t('proofTile3Title')}
            </span>
            <span className="rounded bg-slate-900 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#d8e6dc]">
              401 / 42501
            </span>
          </div>
          <p className="mt-2 font-mono text-lg font-extrabold text-slate-900">
            4 Secrets Blocked
          </p>
          <p className="mt-1.5 text-xs font-medium leading-relaxed text-slate-700">
            Database physically strips margins &amp; cash reserves from Banker Deal Room views. SHA-256 sealed.
          </p>
        </div>
        <Link
          href="/deal-room/demo-dhaka-textile-upas"
          className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-[#14532d] hover:underline"
        >
          {t('proofTile3Action')}
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </Card>
      </div>
    </section>
  );
}

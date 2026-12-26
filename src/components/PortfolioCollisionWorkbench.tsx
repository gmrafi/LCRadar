'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Flame,
  Layers,
  Plus,
  Printer,
  Trash2,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Slider } from '@/components/ui/slider';
import { COUNTRY_BASELINES, COUNTRY_LIST } from '@/data/country-baselines';
import { formatCorridorCompact } from '@/lib/currency';
import { formatMoneyMinor, formatScaled } from '@/lib/finance-engine';
import {
  DEFAULT_PORTFOLIO_ITEMS,
  formatUsdToLocalPreview,
  solvePortfolioCollision,
  type PortfolioLcItem,
} from '@/lib/portfolio-engine';
import type { CountryCode } from '@/lib/types';
import { useLanguage } from './LanguageProvider';
import { SiteFooter, SiteHeader } from './SiteChrome';

interface SerializedPortfolioItem {
  id: string;
  corridorCode: CountryCode;
  lcReference: string;
  supplierLabel: string;
  currencyCode: string;
  lcAmountUsdCents: string;
  toleranceBps: number;
  maturityDay: number;
  freightUsdCents: string;
  dutyVatBps: number;
  localLcRateBps: number;
  extensionDays?: 0 | 30 | 60;
}

function deserializeItem(s: SerializedPortfolioItem): PortfolioLcItem {
  return {
    ...s,
    lcAmountUsdCents: BigInt(s.lcAmountUsdCents),
    freightUsdCents: BigInt(s.freightUsdCents),
  };
}

export function PortfolioCollisionWorkbench() {
  const { lang, setLang } = useLanguage();
  const [displayCorridor, setDisplayCorridor] = useState<CountryCode>('BD');
  const [items, setItems] = useState<PortfolioLcItem[]>(DEFAULT_PORTFOLIO_ITEMS);
  const [persisted, setPersisted] = useState(false);

  const [startingCashK, setStartingCashK] = useState(115);
  const [weeklyInflowK, setWeeklyInflowK] = useState(21);
  const [fxBps, setFxBps] = useState(1200);
  const [freightBps, setFreightBps] = useState(3000);
  const [delayDays, setDelayDays] = useState(18);
  const [showAdd, setShowAdd] = useState(false);

  const [newRef, setNewRef] = useState('LC-VN-5090');
  const [newSupplier, setNewSupplier] = useState('Cat Lai Electronics Co.');
  const [newCorridor, setNewCorridor] = useState<CountryCode>('VN');
  const [newAmountUsd, setNewAmountUsd] = useState('85000');
  const [newDay, setNewDay] = useState('62');

  useEffect(() => {
    fetch('/api/portfolio')
      .then((r) => (r.ok ? r.json() : null))
      .then(
        (
          d: { persisted: boolean; items: SerializedPortfolioItem[] } | null
        ) => {
          if (d?.items && d.items.length > 0) {
            setItems(d.items.map(deserializeItem));
            setPersisted(d.persisted);
          }
        }
      )
      .catch(() => {});
  }, []);

  const startingCashUsdCents = BigInt(startingCashK) * 100_000n;
  const weeklyInflowUsdCents = BigInt(weeklyInflowK) * 100_000n;
  const activeLocalCountry = COUNTRY_BASELINES[displayCorridor];

  const analysis = useMemo(
    () =>
      solvePortfolioCollision(
        items,
        {
          fxDepreciationBps: fxBps,
          freightSurgeBps: freightBps,
          portDelayDays: delayDays,
        },
        startingCashUsdCents,
        weeklyInflowUsdCents
      ),
    [items, fxBps, freightBps, delayDays, startingCashUsdCents, weeklyInflowUsdCents]
  );

  async function handleAddLc(e: React.FormEvent) {
    e.preventDefault();
    const country = COUNTRY_LIST.find((c) => c.code === newCorridor) ?? COUNTRY_LIST[0]!;
    const amountNum = Math.max(5000, Number(newAmountUsd) || 85000);
    const dayNum = Math.min(170, Math.max(10, Number(newDay) || 60));

    const res = await fetch('/api/portfolio', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        corridorCode: country.code,
        lcReference:
          newRef.trim() || `LC-${country.code}-${Date.now().toString().slice(-4)}`,
        supplierLabel: newSupplier.trim() || 'Import Supplier',
        currencyCode: country.currencyCode,
        lcAmountUsd: amountNum,
        toleranceBps: 500,
        maturityDay: dayNum,
        freightUsd: 6000,
        dutyVatBps: Number(country.customsDutyBps),
        localLcRateBps: Number(country.baseBorrowingRateBps),
      }),
    });
    if (res.ok) {
      const data = (await res.json()) as {
        persisted: boolean;
        item: SerializedPortfolioItem;
      };
      setItems((prev) =>
        [...prev, deserializeItem(data.item)].sort(
          (a, b) => a.maturityDay - b.maturityDay
        )
      );
      setPersisted(data.persisted);
      setShowAdd(false);
    }
  }

  async function handleDeleteLc(id: string) {
    setItems((prev) => prev.filter((item) => item.id !== id));
    await fetch(`/api/portfolio?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }).catch(() => {});
  }

  // SVG chart scaling for 180-day Before/After curves
  const svgW = 760;
  const svgH = 260;
  const padL = 60;
  const padR = 18;
  const padT = 26;
  const padB = 34;
  const innerW = svgW - padL - padR;
  const innerH = svgH - padT - padB;

  const allValues = [
    ...analysis.curve.map((p) => Number(p.cashUsdCents) / 100),
    ...analysis.optimizedCurve.map((p) => Number(p.cashUsdCents) / 100),
    0,
  ];
  const minVal = Math.min(...allValues) * 1.15;
  const maxVal = Math.max(...allValues) * 1.12;
  const span = Math.max(10_000, maxVal - minVal);

  const toX = (day: number) => padL + (day / 180) * innerW;
  const toY = (usd: number) => padT + ((maxVal - usd) / span) * innerH;
  const zeroY = toY(0);

  const beforePath = analysis.curve
    .map(
      (pt, i) =>
        `${i === 0 ? 'M' : 'L'} ${toX(pt.day).toFixed(1)} ${toY(
          Number(pt.cashUsdCents) / 100
        ).toFixed(1)}`
    )
    .join(' ');
  const afterPath = analysis.optimizedCurve
    .map(
      (pt, i) =>
        `${i === 0 ? 'M' : 'L'} ${toX(pt.day).toFixed(1)} ${toY(
          Number(pt.cashUsdCents) / 100
        ).toFixed(1)}`
    )
    .join(' ');

  const minCashLocalMinor = formatUsdToLocalPreview(
    analysis.minCashUsdCents,
    displayCorridor
  );

  function handleLoadCrisisPreset() {
    setFxBps(1500);
    setFreightBps(4500);
    setDelayDays(24);
  }

  function handleExportCsv() {
    const header = [
      'LC Reference',
      'Corridor',
      'Supplier',
      'Currency',
      'Original Day',
      'Recommended Ext Days',
      'Extra Rollover Interest USD',
      'Amount USD',
      'Tolerance Pct',
    ];
    const rows = items.map((item) => {
      const rec = analysis.triageAllocations.find((r) => r.lcId === item.id);
      const amtUsd = (Number(item.lcAmountUsdCents) / 100).toFixed(2);
      const extraUsd = rec ? (Number(rec.extraInterestUsdCents) / 100).toFixed(2) : '0.00';
      const tolPct = (item.toleranceBps / 100).toFixed(1);
      return [
        item.lcReference,
        item.corridorCode,
        `"${item.supplierLabel.replace(/"/g, '""')}"`,
        item.currencyCode,
        String(item.maturityDay),
        String(rec?.extensionDays ?? 0),
        extraUsd,
        amtUsd,
        tolPct,
      ].join(',');
    });
    const csv = [header.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lcradar-portfolio-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const settlementMarkers = analysis.curve.filter((pt) => pt.settlingRefs.length > 0);

  return (
    <div className="min-h-screen bg-slate-50">
      <SiteHeader
        selectedCountry={displayCorridor}
        onSelectCountry={setDisplayCorridor}
        lang={lang}
        onChangeLang={setLang}
      />

      <main className="mx-auto max-w-7xl space-y-5 px-4 pt-6 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Layers className="h-5 w-5 text-[#0f766e]" />
              <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
                {lang === 'bn'
                  ? 'মাল্টি-LC ম্যাচুরিটি কলিশন রাডার'
                  : 'Multi-LC Maturity Collision Radar'}
              </h1>
              <Badge
                variant={persisted ? 'safe' : 'secondary'}
                className="font-mono text-[10px]"
              >
                {persisted ? 'Postgres 17 Persisted' : 'Pre-Seeded Demo'}
              </Badge>
            </div>
            <p className="mt-1 text-xs text-slate-600 sm:text-sm">
              {lang === 'bn'
                ? 'বন্দর জট ও FX শকে একাধিক LC একসাথে পরিশোধের চাপ পড়লে BigInt অপ্টিমাইজার সবচেয়ে কম সুদের UPAS রোলওভার প্ল্যান বের করে।'
                : 'Simulate overlapping shipments colliding under port congestion delays and compute the minimum-cost UPAS rollover plan in BigInt.'}
            </p>
          </div>
          <div className="no-print flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={handleLoadCrisisPreset}
              className="min-h-[38px] border-red-200 bg-red-50 text-red-700 hover:bg-red-100"
            >
              <Flame className="h-3.5 w-3.5" />
              Red Sea +24d
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={handleExportCsv}
              className="min-h-[38px]"
            >
              <Download className="h-3.5 w-3.5 text-[#0f766e]" />
              CSV
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => window.print()}
              className="min-h-[38px]"
            >
              <Printer className="h-3.5 w-3.5 text-[#0f766e]" />
              Print
            </Button>
            <Button
              size="sm"
              onClick={() => setShowAdd((prev) => !prev)}
              className="min-h-[38px] bg-[#0f766e] text-white hover:bg-[#0d625c]"
            >
              <Plus className="h-3.5 w-3.5" />
              {lang === 'bn' ? 'নতুন LC যোগ করুন' : 'Add LC to Portfolio'}
            </Button>
          </div>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Card className="border-slate-200 p-4">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              {lang === 'bn' ? 'মোট LC এক্সপোজার' : 'Total LC Exposure'}
            </p>
            <p className="mt-1 font-mono text-xl font-extrabold text-slate-900 tabular-nums">
              {formatMoneyMinor(analysis.totalExposureUsdCents, '$', false)}
            </p>
            <p className="text-[11px] text-slate-500">
              {formatCorridorCompact(
                formatUsdToLocalPreview(analysis.totalExposureUsdCents, displayCorridor),
                activeLocalCountry.currencySymbol,
                activeLocalCountry.currencyCode
              )}{' '}
              · {items.length} LCs
            </p>
          </Card>

          <Card className="border-slate-200 p-4">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              {lang === 'bn' ? 'সর্বনিম্ন ক্যাশ' : 'Deepest Cash Trough'}
            </p>
            <p
              className={`mt-1 font-mono text-xl font-extrabold tabular-nums ${
                analysis.minCashUsdCents < 0n ? 'text-red-700' : 'text-[#0f766e]'
              }`}
            >
              {formatMoneyMinor(analysis.minCashUsdCents, '$', false)}
            </p>
            <p className="text-[11px] text-slate-500 tabular-nums">
              {formatCorridorCompact(
                minCashLocalMinor,
                activeLocalCountry.currencySymbol,
                activeLocalCountry.currencyCode
              )}{' '}
              · Day {analysis.minCashDay}
            </p>
          </Card>

          <Card className="border-slate-200 p-4">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              {lang === 'bn' ? 'পোর্টফোলিও DSCR' : 'Portfolio DSCR'}
            </p>
            <p className="mt-1 font-mono text-xl font-extrabold text-slate-900 tabular-nums">
              {formatScaled(analysis.weightedDscrX100, 2)}x
            </p>
            <p className="text-[11px] text-slate-500 tabular-nums">
              Post-triage: {formatScaled(analysis.optimizedDscrX100, 2)}x
            </p>
          </Card>

          <Card className="border-slate-200 p-4">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              {lang === 'bn' ? 'রোলওভার খরচ ও সাশ্রয়' : 'Rollover Cost vs. Penalty'}
            </p>
            <p className="mt-1 font-mono text-xl font-extrabold text-[#0f766e] tabular-nums">
              {formatMoneyMinor(analysis.totalExtraRolloverCostUsdCents, '$', false)}
            </p>
            <p className="text-[11px] text-slate-500 tabular-nums">
              Penalty avoided:{' '}
              {formatMoneyMinor(
                analysis.baselineRolloverPenaltyAvoidedUsdCents,
                '$',
                false
              )}
            </p>
          </Card>
        </div>

        {/* Add LC Form */}
        {showAdd && (
          <Card className="border-[#0f766e]/40 bg-emerald-50/30 p-4">
            <form
              onSubmit={handleAddLc}
              className="grid grid-cols-1 gap-3 sm:grid-cols-6"
            >
              <input
                value={newRef}
                onChange={(e) => setNewRef(e.target.value)}
                placeholder="LC Ref"
                className="h-9 rounded-md border border-slate-200 bg-white px-2.5 font-mono text-xs"
              />
              <input
                value={newSupplier}
                onChange={(e) => setNewSupplier(e.target.value)}
                placeholder="Supplier"
                className="h-9 rounded-md border border-slate-200 bg-white px-2.5 text-xs sm:col-span-2"
              />
              <select
                value={newCorridor}
                onChange={(e) => setNewCorridor(e.target.value as CountryCode)}
                className="h-9 rounded-md border border-slate-200 bg-white px-2 text-xs font-semibold"
              >
                {COUNTRY_LIST.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code} · {c.currencyCode}
                  </option>
                ))}
              </select>
              <input
                type="number"
                value={newAmountUsd}
                onChange={(e) => setNewAmountUsd(e.target.value)}
                placeholder="USD Amount"
                className="h-9 rounded-md border border-slate-200 bg-white px-2.5 font-mono text-xs"
              />
              <div className="flex gap-2">
                <input
                  type="number"
                  value={newDay}
                  onChange={(e) => setNewDay(e.target.value)}
                  placeholder="Day"
                  className="h-9 w-20 rounded-md border border-slate-200 bg-white px-2 font-mono text-xs"
                />
                <Button
                  type="submit"
                  size="sm"
                  className="h-9 flex-1 bg-[#0f766e] text-white"
                >
                  Save
                </Button>
              </div>
            </form>
          </Card>
        )}

        {/* Controls + 180-Day Collision Chart */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <Card className="space-y-3.5 border-slate-200 p-5 lg:col-span-4">
            <h2 className="text-sm font-bold text-slate-900">
              {lang === 'bn' ? 'ক্যাশ ও মার্কেট শক কন্ট্রোল' : 'Liquidity & Shock Controls'}
            </h2>

            <div>
              <div className="mb-1 flex justify-between text-xs">
                <span className="font-semibold text-slate-800">Starting Working Capital</span>
                <span className="font-mono font-bold text-slate-900 tabular-nums">
                  ${startingCashK}K
                </span>
              </div>
              <Slider
                min={50}
                max={300}
                step={5}
                value={[startingCashK]}
                onValueChange={(v) => setStartingCashK(v[0] ?? startingCashK)}
              />
            </div>

            <div>
              <div className="mb-1 flex justify-between text-xs">
                <span className="font-semibold text-slate-800">Weekly Operating Inflow</span>
                <span className="font-mono font-bold text-slate-900 tabular-nums">
                  ${weeklyInflowK}K/wk
                </span>
              </div>
              <Slider
                min={10}
                max={45}
                step={1}
                value={[weeklyInflowK]}
                onValueChange={(v) => setWeeklyInflowK(v[0] ?? weeklyInflowK)}
              />
            </div>

            <div className="border-t border-slate-100 pt-3">
              <div className="mb-1 flex justify-between text-xs">
                <span className="font-semibold text-slate-800">FX Depreciation</span>
                <span className="font-mono font-bold text-[#0f766e] tabular-nums">
                  +{(fxBps / 100).toFixed(0)}%
                </span>
              </div>
              <Slider
                min={0}
                max={2500}
                step={100}
                value={[fxBps]}
                onValueChange={(v) => setFxBps(v[0] ?? fxBps)}
              />
            </div>

            <div>
              <div className="mb-1 flex justify-between text-xs">
                <span className="font-semibold text-slate-800">Ocean Freight Surge</span>
                <span className="font-mono font-bold text-[#0f766e] tabular-nums">
                  +{(freightBps / 100).toFixed(0)}%
                </span>
              </div>
              <Slider
                min={0}
                max={8000}
                step={500}
                value={[freightBps]}
                onValueChange={(v) => setFreightBps(v[0] ?? freightBps)}
              />
            </div>

            <div>
              <div className="mb-1 flex justify-between text-xs">
                <span className="font-semibold text-slate-800">
                  Port / Maritime Delay
                </span>
                <span className="font-mono font-bold text-[#1d4ed8] tabular-nums">
                  +{delayDays} days
                </span>
              </div>
              <Slider
                min={0}
                max={30}
                step={2}
                value={[delayDays]}
                onValueChange={(v) => setDelayDays(v[0] ?? delayDays)}
              />
            </div>

            {analysis.hasCollision ? (
              <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-900">
                <div className="flex items-center gap-1.5 font-bold">
                  <AlertTriangle className="h-4 w-4 text-red-600" />
                  Liquidity Collision Alert
                </div>
                <p className="mt-1 tabular-nums">
                  Peak deficit{' '}
                  <strong className="font-mono">
                    {formatMoneyMinor(analysis.minCashUsdCents, '$', false)} USD /{' '}
                    {formatCorridorCompact(
                      minCashLocalMinor,
                      activeLocalCountry.currencySymbol,
                      activeLocalCountry.currencyCode
                    )}
                  </strong>{' '}
                  on Day {analysis.minCashDay}. Optimizer lifts trough to{' '}
                  <strong className="font-mono">
                    {formatMoneyMinor(analysis.optimizedMinCashUsdCents, '$', false)}
                  </strong>
                  .
                </p>
              </div>
            ) : (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
                <div className="flex items-center gap-1.5 font-bold">
                  <CheckCircle2 className="h-4 w-4 text-[#0f766e]" />
                  No Maturity Collision
                </div>
                <p className="mt-1">
                  Starting working capital absorbs every scheduled LC maturity across the 180-day window.
                </p>
              </div>
            )}
          </Card>

          <Card className="border-slate-200 p-5 lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-slate-900">
                180-Day Cumulative Cash Curve (Before vs. After Optimizer)
              </h2>
              <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold">
                <span className="inline-flex items-center gap-1.5 text-red-700">
                  <span className="h-0.5 w-4 bg-red-600" />
                  Before Triage
                </span>
                <span className="inline-flex items-center gap-1.5 text-[#0f766e]">
                  <span className="h-0.5 w-4 bg-[#0f766e]" />
                  Optimized UPAS Plan
                </span>
              </div>
            </div>

            <div className="mt-3 overflow-x-auto">
              <svg
                viewBox={`0 0 ${svgW} ${svgH}`}
                className="h-auto w-full"
                role="img"
                aria-label="180-day cash balance collision chart"
              >
                {/* Shaded Collision Windows */}
                {analysis.collisions.map((col) => {
                  const x1 = toX(col.startDay);
                  const x2 = Math.max(x1 + 18, toX(col.endDay));
                  return (
                    <g key={`${col.startDay}-${col.endDay}`}>
                      <rect
                        x={x1}
                        y={padT}
                        width={x2 - x1}
                        height={innerH}
                        fill="#dc2626"
                        fillOpacity={0.09}
                      />
                      <text
                        x={(x1 + x2) / 2}
                        y={padT - 8}
                        textAnchor="middle"
                        className="fill-red-700 font-mono text-[9px] font-bold"
                      >
                        Collision D{col.startDay}-D{col.endDay}
                      </text>
                    </g>
                  );
                })}

                {/* Solvency zero dashed line */}
                <line
                  x1={padL}
                  x2={svgW - padR}
                  y1={zeroY}
                  y2={zeroY}
                  stroke="#dc2626"
                  strokeDasharray="4 4"
                  strokeWidth={1.2}
                />
                <text
                  x={padL - 6}
                  y={zeroY + 4}
                  textAnchor="end"
                  className="fill-red-700 font-mono text-[10px] font-bold"
                >
                  $0
                </text>
                <text
                  x={padL - 6}
                  y={padT + 8}
                  textAnchor="end"
                  className="fill-slate-500 font-mono text-[10px]"
                >
                  ${Math.round(maxVal / 1000)}K
                </text>
                <text
                  x={padL - 6}
                  y={svgH - padB}
                  textAnchor="end"
                  className="fill-slate-500 font-mono text-[10px]"
                >
                  ${Math.round(minVal / 1000)}K
                </text>

                {/* X-axis day ticks */}
                {[0, 30, 60, 90, 120, 150, 180].map((d) => (
                  <text
                    key={d}
                    x={toX(d)}
                    y={svgH - 8}
                    textAnchor="middle"
                    className="fill-slate-500 font-mono text-[10px]"
                  >
                    D{d}
                  </text>
                ))}

                {/* Before triage curve */}
                <path
                  d={beforePath}
                  fill="none"
                  stroke="#dc2626"
                  strokeWidth={2.2}
                  strokeLinejoin="round"
                />
                {/* Optimized curve */}
                <path
                  d={afterPath}
                  fill="none"
                  stroke="#0f766e"
                  strokeWidth={2.4}
                  strokeLinejoin="round"
                />

                {/* Settlement event pins */}
                {settlementMarkers.map((pt) => {
                  const cx = toX(pt.day);
                  const cy = toY(Number(pt.cashUsdCents) / 100);
                  return (
                    <g key={`pin-${pt.day}`}>
                      <circle
                        cx={cx}
                        cy={cy}
                        r={4}
                        fill="#ffffff"
                        stroke={pt.cashUsdCents < 0n ? '#dc2626' : '#0f172a'}
                        strokeWidth={1.8}
                      >
                        <title>
                          Day {pt.day}: {pt.settlingRefs.join(', ')}
                        </title>
                      </circle>
                      <text
                        x={cx}
                        y={Math.min(svgH - padB - 4, cy + 14)}
                        textAnchor="middle"
                        className="fill-slate-700 font-mono text-[8px] font-bold"
                      >
                        {pt.settlingRefs.length > 1
                          ? `${pt.settlingRefs.length} LCs`
                          : pt.settlingRefs[0]?.replace('LC-', '')}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </Card>
        </div>

        {/* Active LC Portfolio + Minimum-Cost Optimizer Allocation Table */}
        <Card className="overflow-hidden border-slate-200">
          <div className="border-b border-slate-200 px-5 py-3.5">
            <h2 className="text-sm font-bold text-slate-900">
              Minimum-Cost UPAS Rollover Plan (Deterministic BigInt Optimizer)
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[11px] font-bold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-2.5">LC Reference</th>
                  <th className="px-4 py-2.5">Hub</th>
                  <th className="px-4 py-2.5 text-right">Face USD</th>
                  <th className="px-4 py-2.5 text-right">39A Tol.</th>
                  <th className="px-4 py-2.5 text-right">Base Day</th>
                  <th className="px-4 py-2.5 text-right">Recommended Ext.</th>
                  <th className="px-4 py-2.5 text-right">Extra Interest</th>
                  <th className="px-4 py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {items.map((item) => {
                  const alloc = analysis.triageAllocations.find(
                    (a) => a.lcId === item.id
                  );
                  return (
                    <tr key={item.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3">
                        <p className="font-mono font-bold text-slate-900">
                          {item.lcReference}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {item.supplierLabel}
                        </p>
                      </td>
                      <td className="px-4 py-3 font-mono font-semibold text-slate-700">
                        {item.corridorCode} · {item.currencyCode}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums">
                        {formatMoneyMinor(item.lcAmountUsdCents, '$', false)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-[#1d4ed8] tabular-nums">
                        +{(item.toleranceBps / 100).toFixed(0)}%
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums">
                        Day {item.maturityDay}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {alloc && alloc.extensionDays > 0 ? (
                          <Badge variant="safe" className="font-mono text-[10px]">
                            +{alloc.extensionDays}d UPAS
                          </Badge>
                        ) : (
                          <span className="font-mono text-slate-500">0d</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-bold text-slate-900 tabular-nums">
                        {alloc
                          ? formatMoneyMinor(alloc.extraInterestUsdCents, '$', false)
                          : '$0'}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleDeleteLc(item.id)}
                          className="cursor-pointer rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                          aria-label={`Remove ${item.lcReference}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      </main>

      <SiteFooter />
    </div>
  );
}

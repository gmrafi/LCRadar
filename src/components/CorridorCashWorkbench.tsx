'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  Binary,
  Check,
  FileText,
  Radar,
  Share2,
  SlidersHorizontal,
  Sparkles,
  Wrench,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Slider } from '@/components/ui/slider';
import { COUNTRY_BASELINES } from '@/data/country-baselines';
import { SME_PRESETS } from '@/data/sme-presets';
import { formatMoneyMinor, runLcSimulation } from '@/lib/finance-engine';
import { buildDeterministicPlaybook } from '@/lib/playbook-fallback';
import type {
  CountryCode,
  LcTenorDays,
  RecoveryLevers,
  ShockParameters,
} from '@/lib/types';
import { BankerMemoModal } from './BankerMemoModal';
import { CountryRiskAtlas } from './CountryRiskAtlas';
import { MetricsPanel, StatusBadge } from './MetricsPanel';
import { ProofLedgerDrawer } from './ProofLedgerDrawer';
import { WaterfallAndFrontier } from './WaterfallAndFrontier';

const TENOR_OPTIONS: LcTenorDays[] = [60, 90, 120, 180];
const EXTENSION_OPTIONS: Array<0 | 30 | 60> = [0, 30, 60];
const BUFFER_STEP_LOCAL_MINOR = 150_000_000n;

function isValidTenor(val: number): val is LcTenorDays {
  return val === 60 || val === 90 || val === 120 || val === 180;
}

function isValidExtension(val: number): val is 0 | 30 | 60 {
  return val === 0 || val === 30 || val === 60;
}

export function CorridorCashWorkbench() {
  const [selectedPresetId, setSelectedPresetId] = useState<string>(
    SME_PRESETS[0]!.id
  );
  const [selectedCountry, setSelectedCountry] = useState<CountryCode>(
    SME_PRESETS[0]!.countryCode
  );
  const [shock, setShock] = useState<ShockParameters>({
    fxDepreciationBps: 1200,
    freightSurgeBps: 3000,
    localRateShiftBps: 150,
    lcTenorDays: SME_PRESETS[0]!.defaultTenorDays,
  });
  const [levers, setLevers] = useState<RecoveryLevers>({
    pricePassThroughBps: 0,
    cashBufferInjectionLocalMinor: 0n,
    tenorExtensionDays: 0,
  });
  const [ledgerOpen, setLedgerOpen] = useState(false);
  const [memoOpen, setMemoOpen] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  // Hydrate shared scenario state from URL query parameters
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const presetParam = params.get('preset');
    const ccParam = params.get('cc') as CountryCode | null;
    const fxParam = params.get('fx');
    const frtParam = params.get('frt');
    const rateParam = params.get('rate');
    const tenorParam = params.get('tenor');
    const passParam = params.get('pass');
    const bufParam = params.get('buf');
    const extParam = params.get('ext');

    if (presetParam && SME_PRESETS.some((p) => p.id === presetParam)) {
      setSelectedPresetId(presetParam);
    }
    if (ccParam && ccParam in COUNTRY_BASELINES) {
      setSelectedCountry(ccParam);
    }
    if (fxParam || frtParam || rateParam || tenorParam) {
      setShock((prev) => {
        const parsedTenor = tenorParam ? Number(tenorParam) : prev.lcTenorDays;
        return {
          fxDepreciationBps: fxParam ? Math.max(0, Math.min(2500, Number(fxParam))) : prev.fxDepreciationBps,
          freightSurgeBps: frtParam ? Math.max(0, Math.min(8000, Number(frtParam))) : prev.freightSurgeBps,
          localRateShiftBps: rateParam ? Math.max(0, Math.min(600, Number(rateParam))) : prev.localRateShiftBps,
          lcTenorDays: isValidTenor(parsedTenor) ? parsedTenor : prev.lcTenorDays,
        };
      });
    }
    if (passParam || bufParam || extParam) {
      setLevers((prev) => {
        const parsedExt = extParam ? Number(extParam) : prev.tenorExtensionDays;
        return {
          pricePassThroughBps: passParam ? Math.max(0, Math.min(1500, Number(passParam))) : prev.pricePassThroughBps,
          cashBufferInjectionLocalMinor: bufParam === '1' ? BUFFER_STEP_LOCAL_MINOR : prev.cashBufferInjectionLocalMinor,
          tenorExtensionDays: isValidExtension(parsedExt) ? parsedExt : prev.tenorExtensionDays,
        };
      });
    }
  }, []);

  const preset =
    SME_PRESETS.find((p) => p.id === selectedPresetId) ?? SME_PRESETS[0]!;
  const country = COUNTRY_BASELINES[selectedCountry];

  const hasLevers =
    levers.pricePassThroughBps > 0 ||
    levers.cashBufferInjectionLocalMinor > 0n ||
    levers.tenorExtensionDays > 0;

  const result = useMemo(
    () => runLcSimulation(country, preset, shock, levers),
    [country, preset, shock, levers]
  );

  const playbook = useMemo(
    () => buildDeterministicPlaybook(country, preset, result, levers),
    [country, preset, result, levers]
  );

  function handleSelectPreset(presetId: string) {
    const found = SME_PRESETS.find((p) => p.id === presetId);
    if (!found) return;
    setSelectedPresetId(found.id);
    setSelectedCountry(found.countryCode);
    setShock((prev) => ({ ...prev, lcTenorDays: found.defaultTenorDays }));
    setLevers({
      pricePassThroughBps: 0,
      cashBufferInjectionLocalMinor: 0n,
      tenorExtensionDays: 0,
    });
  }

  function handleSelectCountry(code: CountryCode) {
    setSelectedCountry(code);
    const matchingPreset = SME_PRESETS.find((p) => p.countryCode === code);
    if (matchingPreset) {
      setSelectedPresetId(matchingPreset.id);
      setShock((prev) => ({
        ...prev,
        lcTenorDays: matchingPreset.defaultTenorDays,
      }));
    }
  }

  async function handleCopyShareLink() {
    const params = new URLSearchParams({
      preset: preset.id,
      cc: country.code,
      fx: String(shock.fxDepreciationBps),
      frt: String(shock.freightSurgeBps),
      rate: String(shock.localRateShiftBps),
      tenor: String(shock.lcTenorDays),
      pass: String(levers.pricePassThroughBps),
      buf: levers.cashBufferInjectionLocalMinor > 0n ? '1' : '0',
      ext: String(levers.tenorExtensionDays),
    });
    const url = `${window.location.origin}${window.location.pathname}?${params.toString()}`;
    window.history.replaceState(null, '', url);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 1800);
    } catch {
      setCopiedUrl(false);
    }
  }

  const activeMetrics = hasLevers ? result.mitigated : result.shocked;

  return (
    <div className="min-h-screen bg-[#f4f6fa] pb-12">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-700 text-white shadow-xs">
              <Radar className="h-4.5 w-4.5" />
            </div>
            <div>
              <h1 className="text-base font-bold tracking-tight text-slate-900">
                LCRadar
              </h1>
              <p className="text-[11px] font-medium text-slate-500">
                LC, FX &amp; Freight Risk Simulator
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" size="sm" onClick={() => setLedgerOpen(true)}>
              <Binary className="h-3.5 w-3.5 text-blue-700" />
              Audit Ledger
            </Button>
            <Button size="sm" onClick={handleCopyShareLink}>
              {copiedUrl ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  Link Copied
                </>
              ) : (
                <>
                  <Share2 className="h-3.5 w-3.5" />
                  Share Scenario
                </>
              )}
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-5 px-4 pt-5 sm:px-6">
        {/* Crisp Orientation Header */}
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-slate-900">
              Stress-test any USD Letter of Credit in seconds
            </h2>
            <p className="mt-0.5 text-sm text-slate-600">
              Pick a trade corridor, adjust FX or freight shocks, and test recovery levers before maturity.
            </p>
          </div>
          <Badge variant="default" className="w-fit">
            9 Regional Trade Hubs
          </Badge>
        </div>

        {/* 1-Click Presets */}
        <Card className="p-4">
          <div className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
            Quick Load Scenarios
          </div>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {SME_PRESETS.map((p) => {
              const isSelected = p.id === preset.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleSelectPreset(p.id)}
                  className={`flex cursor-pointer flex-col items-start rounded-lg border px-3.5 py-2.5 text-left transition-all ${
                    isSelected
                      ? 'border-blue-700 bg-blue-50/70 ring-1 ring-blue-700'
                      : 'border-slate-200 bg-white hover:border-blue-300 hover:bg-slate-50'
                  }`}
                >
                  <span className="text-xs font-semibold text-slate-900">
                    {p.title}
                  </span>
                  <span className="mt-0.5 font-mono text-[11px] font-medium text-blue-800">
                    {p.subtitle}
                  </span>
                  <span className="mt-1 text-[11px] text-slate-500">
                    {p.sector}
                  </span>
                </button>
              );
            })}
          </div>
        </Card>

        {/* Map + Shock Controls */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <CountryRiskAtlas
              selectedCountry={selectedCountry}
              onSelectCountry={handleSelectCountry}
            />
          </div>

          <Card className="flex flex-col justify-between p-5 lg:col-span-5">
            <div>
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <SlidersHorizontal className="h-4 w-4 text-blue-700" />
                  <h2 className="text-sm font-semibold text-slate-900">
                    Shock Inputs
                  </h2>
                </div>
                <Button
                  variant="link"
                  onClick={() =>
                    setShock({
                      fxDepreciationBps: 0,
                      freightSurgeBps: 0,
                      localRateShiftBps: 0,
                      lcTenorDays: preset.defaultTenorDays,
                    })
                  }
                >
                  Reset
                </Button>
              </div>

              <div className="mt-5 space-y-6">
                <div>
                  <div className="mb-2.5 flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800">
                      FX Depreciation ({country.currencyCode} vs USD)
                    </span>
                    <span className="font-mono font-bold text-blue-800 tabular-nums">
                      +{(shock.fxDepreciationBps / 100).toFixed(1)}%
                    </span>
                  </div>
                  <Slider
                    min={0}
                    max={2500}
                    step={50}
                    value={[shock.fxDepreciationBps]}
                    onValueChange={(vals) =>
                      setShock((prev) => ({
                        ...prev,
                        fxDepreciationBps: vals[0] ?? prev.fxDepreciationBps,
                      }))
                    }
                    aria-label="FX Depreciation"
                  />
                </div>

                <div>
                  <div className="mb-2.5 flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800">
                      Maritime Freight Surge
                    </span>
                    <span className="font-mono font-bold text-blue-800 tabular-nums">
                      +{(shock.freightSurgeBps / 100).toFixed(0)}%
                    </span>
                  </div>
                  <Slider
                    min={0}
                    max={8000}
                    step={250}
                    value={[shock.freightSurgeBps]}
                    onValueChange={(vals) =>
                      setShock((prev) => ({
                        ...prev,
                        freightSurgeBps: vals[0] ?? prev.freightSurgeBps,
                      }))
                    }
                    aria-label="Maritime Freight Surge"
                  />
                </div>

                <div>
                  <div className="mb-2.5 flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800">
                      Local Borrowing Rate Shift
                    </span>
                    <span className="font-mono font-bold text-blue-800 tabular-nums">
                      +{shock.localRateShiftBps} bps
                    </span>
                  </div>
                  <Slider
                    min={0}
                    max={600}
                    step={25}
                    value={[shock.localRateShiftBps]}
                    onValueChange={(vals) =>
                      setShock((prev) => ({
                        ...prev,
                        localRateShiftBps: vals[0] ?? prev.localRateShiftBps,
                      }))
                    }
                    aria-label="Local Borrowing Rate Shift"
                  />
                </div>

                <div>
                  <p className="mb-2 text-xs font-semibold text-slate-800">
                    LC Tenor
                  </p>
                  <div className="grid grid-cols-4 gap-2">
                    {TENOR_OPTIONS.map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() =>
                          setShock((prev) => ({ ...prev, lcTenorDays: t }))
                        }
                        className={`cursor-pointer rounded-lg border py-1.5 font-mono text-xs font-semibold transition-all ${
                          shock.lcTenorDays === t
                            ? 'border-blue-700 bg-blue-700 text-white shadow-xs'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-blue-300 hover:bg-blue-50/50'
                        }`}
                      >
                        {t}d
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs">
              <span className="font-medium text-slate-700">
                Shocked Covenant Status
              </span>
              <StatusBadge status={result.shocked.covenantStatus} />
            </div>
          </Card>
        </div>

        {/* KPI Cards */}
        <MetricsPanel
          country={country}
          preset={preset}
          result={result}
          hasLevers={hasLevers}
        />

        {/* Waterfall + 2D Frontier */}
        <WaterfallAndFrontier
          country={country}
          activeMetrics={activeMetrics}
          safeFrontier={result.safeFrontier}
          activeFxBps={shock.fxDepreciationBps}
          activeFreightBps={shock.freightSurgeBps}
        />

        {/* Interactive Recovery Solver */}
        <Card className="p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <Wrench className="h-4 w-4 text-blue-700" />
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Recovery Solver
                </h3>
                <p className="text-xs text-slate-500">
                  Combine pricing, liquidity, and tenor levers to restore covenant headroom
                </p>
              </div>
            </div>
            {result.covenantRecovered && (
              <Badge variant="safe">
                Recovered: {result.shocked.covenantStatus} to SAFE
              </Badge>
            )}
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-4">
              <div className="mb-3 flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-800">
                  Price Pass-Through
                </span>
                <span className="font-mono font-bold text-blue-800 tabular-nums">
                  +{(levers.pricePassThroughBps / 100).toFixed(0)}%
                </span>
              </div>
              <Slider
                min={0}
                max={1500}
                step={100}
                value={[levers.pricePassThroughBps]}
                onValueChange={(vals) =>
                  setLevers((prev) => ({
                    ...prev,
                    pricePassThroughBps: vals[0] ?? prev.pricePassThroughBps,
                  }))
                }
                aria-label="Domestic Price Pass-Through"
              />
              <p className="mt-2.5 text-[11px] text-slate-500">
                Phased wholesale repricing to defend gross margin.
              </p>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-4">
              <p className="text-xs font-semibold text-slate-800">
                Cash Buffer Reserve
              </p>
              <Button
                variant={
                  levers.cashBufferInjectionLocalMinor > 0n
                    ? 'default'
                    : 'secondary'
                }
                className="mt-2.5 w-full font-mono"
                onClick={() =>
                  setLevers((prev) => ({
                    ...prev,
                    cashBufferInjectionLocalMinor:
                      prev.cashBufferInjectionLocalMinor > 0n
                        ? 0n
                        : BUFFER_STEP_LOCAL_MINOR,
                  }))
                }
              >
                {levers.cashBufferInjectionLocalMinor > 0n
                  ? `Active: +${formatMoneyMinor(BUFFER_STEP_LOCAL_MINOR, country.currencySymbol, false)}`
                  : `Add +${formatMoneyMinor(BUFFER_STEP_LOCAL_MINOR, country.currencySymbol, false)}`}
              </Button>
              <p className="mt-2 text-[11px] text-slate-500">
                Adds liquidity prior to customs duty settlement.
              </p>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-4">
              <p className="text-xs font-semibold text-slate-800">
                UPAS / LC Tenor Extension
              </p>
              <div className="mt-2.5 grid grid-cols-3 gap-1.5">
                {EXTENSION_OPTIONS.map((ext) => (
                  <button
                    key={ext}
                    type="button"
                    onClick={() =>
                      setLevers((prev) => ({
                        ...prev,
                        tenorExtensionDays: ext,
                      }))
                    }
                    className={`cursor-pointer rounded-lg border py-1.5 font-mono text-xs font-semibold transition-all ${
                      levers.tenorExtensionDays === ext
                        ? 'border-blue-700 bg-blue-700 text-white shadow-xs'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-blue-300 hover:bg-blue-50/50'
                    }`}
                  >
                    {ext === 0 ? 'None' : `+${ext}d`}
                  </button>
                ))}
              </div>
              <p className="mt-2 text-[11px] text-slate-500">
                Aligns repayment with domestic receivables.
              </p>
            </div>
          </div>
        </Card>

        {/* Action Playbook */}
        <Card className="p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-blue-700" />
              <h3 className="text-sm font-semibold text-slate-900">
                CFO Action Playbook
              </h3>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setLedgerOpen(true)}
              >
                <Binary className="h-3.5 w-3.5" />
                Audit Ledger
              </Button>
              <Button size="sm" onClick={() => setMemoOpen(true)}>
                <FileText className="h-3.5 w-3.5" />
                Banker Brief
              </Button>
            </div>
          </div>

          <p className="mt-3 text-sm font-semibold text-slate-900">
            {playbook.headline}
          </p>

          <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-3">
            {playbook.bullets.map((b) => (
              <div
                key={b.title}
                className="rounded-lg border border-slate-200 bg-slate-50/60 p-4"
              >
                <p className="text-xs font-semibold text-slate-900">{b.title}</p>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                  {b.action}
                </p>
                <Badge variant="default" className="mt-2.5 font-mono">
                  {b.metricImpact}
                </Badge>
              </div>
            ))}
          </div>
        </Card>

        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 pt-5 text-xs text-slate-500">
          <span className="font-semibold text-slate-800">LCRadar</span>
          <span>
            Designed and Developed by{' '}
            <strong className="font-semibold text-slate-900">
              Md Golam Mubasshir Rafi
            </strong>
          </span>
        </footer>
      </main>

      <ProofLedgerDrawer
        open={ledgerOpen}
        onClose={() => setLedgerOpen(false)}
        metrics={activeMetrics}
        title={`${preset.title} (${hasLevers ? 'Mitigated' : 'Post-Shock'})`}
      />

      <BankerMemoModal
        open={memoOpen}
        onClose={() => setMemoOpen(false)}
        country={country}
        preset={preset}
        result={result}
        levers={levers}
        playbook={playbook}
      />
    </div>
  );
}

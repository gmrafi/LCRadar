'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Binary,
  Check,
  FileText,
  Globe2,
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
import { cn } from '@/lib/utils';
import { BankerMemoModal } from './BankerMemoModal';
import { CountryRiskAtlas } from './CountryRiskAtlas';
import { MetricsPanel, StatusBadge } from './MetricsPanel';
import { ProofLedgerDrawer } from './ProofLedgerDrawer';
import { SiteFooter, SiteHeader } from './SiteChrome';
import { WaterfallAndFrontier } from './WaterfallAndFrontier';

const TENOR_OPTIONS: LcTenorDays[] = [60, 90, 120, 180];
const EXTENSION_OPTIONS: Array<0 | 30 | 60> = [0, 30, 60];
const BUFFER_STEP_LOCAL_MINOR = 150_000_000n;

type WorkspaceTab = 'simulate' | 'cash' | 'recovery';

function isValidTenor(val: number): val is LcTenorDays {
  return val === 60 || val === 90 || val === 120 || val === 180;
}

function isValidExtension(val: number): val is 0 | 30 | 60 {
  return val === 0 || val === 30 || val === 60;
}

interface LiveFxPayload {
  source: 'ecb-live' | 'baseline';
  asOf: string | null;
  rates: Record<string, { rate: string; source: 'ecb-live' | 'baseline' }>;
}

export function CorridorCashWorkbench() {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('simulate');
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
  const [liveFx, setLiveFx] = useState<LiveFxPayload | null>(null);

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
          fxDepreciationBps: fxParam
            ? Math.max(0, Math.min(2500, Number(fxParam)))
            : prev.fxDepreciationBps,
          freightSurgeBps: frtParam
            ? Math.max(0, Math.min(8000, Number(frtParam)))
            : prev.freightSurgeBps,
          localRateShiftBps: rateParam
            ? Math.max(0, Math.min(600, Number(rateParam)))
            : prev.localRateShiftBps,
          lcTenorDays: isValidTenor(parsedTenor)
            ? parsedTenor
            : prev.lcTenorDays,
        };
      });
    }
    if (passParam || bufParam || extParam) {
      setLevers((prev) => {
        const parsedExt = extParam ? Number(extParam) : prev.tenorExtensionDays;
        return {
          pricePassThroughBps: passParam
            ? Math.max(0, Math.min(1500, Number(passParam)))
            : prev.pricePassThroughBps,
          cashBufferInjectionLocalMinor:
            bufParam === '1'
              ? BUFFER_STEP_LOCAL_MINOR
              : prev.cashBufferInjectionLocalMinor,
          tenorExtensionDays: isValidExtension(parsedExt)
            ? parsedExt
            : prev.tenorExtensionDays,
        };
      });
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/fx-rates')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: LiveFxPayload | null) => {
        if (active && data?.rates) {
          setLiveFx(data);
        }
      })
      .catch(() => {
        // Fallback already rendered from COUNTRY_BASELINES
      });
    return () => {
      active = false;
    };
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
  const activeLiveRate = liveFx?.rates[selectedCountry];

  return (
    <div className="min-h-screen bg-[#f9fafb]">
      <SiteHeader
        rightSlot={
          <>
            {liveFx?.source === 'ecb-live' && (
              <Badge variant="safe" className="hidden lg:inline-flex">
                Live FX ({liveFx.asOf})
              </Badge>
            )}
            <Button
              variant="subtle"
              size="sm"
              onClick={() => setLedgerOpen(true)}
            >
              <Binary className="h-3.5 w-3.5" />
              Audit Ledger
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setMemoOpen(true)}
            >
              <FileText className="h-3.5 w-3.5 text-[#1f7a5c]" />
              Report
            </Button>
            <Button size="sm" onClick={handleCopyShareLink}>
              {copiedUrl ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  Copied
                </>
              ) : (
                <>
                  <Share2 className="h-3.5 w-3.5" />
                  Share
                </>
              )}
            </Button>
          </>
        }
      />

      <main className="no-print mx-auto max-w-[1280px] space-y-5 px-4 pt-5 sm:px-6 lg:px-8">
        {/* Compact Orientation + Quick Scenario Bar */}
        <section className="rounded-xl border border-[#d3d9de] bg-white p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-xl font-extrabold tracking-tight text-[#151f28] sm:text-2xl">
                Stress-test any import{' '}
                <span className="text-[#1f7a5c]">Letter of Credit</span> against{' '}
                <span className="text-[#2273c3]">market shocks</span>.
              </h1>
              <p className="mt-1 text-sm text-[#5c6773]">
                Pick a shipment below, adjust FX or freight shocks, and switch tabs to inspect cash flow or build a recovery brief.
              </p>
            </div>
            <StatusBadge status={activeMetrics.covenantStatus} />
          </div>

          <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {SME_PRESETS.map((p) => {
              const isSelected = p.id === preset.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleSelectPreset(p.id)}
                  className={cn(
                    'flex cursor-pointer flex-col items-start rounded-lg border px-3.5 py-2.5 text-left transition-colors',
                    isSelected
                      ? 'border-[#1f7a5c] bg-[#ebf4f0] ring-1 ring-[#1f7a5c]'
                      : 'border-[#d3d9de] bg-white hover:border-[#2273c3] hover:bg-[#ecf3fa]'
                  )}
                >
                  <span className="text-xs font-bold text-[#151f28]">
                    {p.title}
                  </span>
                  <span className="mt-0.5 font-mono text-[11px] font-bold text-[#1f7a5c]">
                    {p.subtitle}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Live KPI Strip */}
        <MetricsPanel
          country={country}
          preset={preset}
          result={result}
          hasLevers={hasLevers}
        />

        {/* Workspace Tabs (Zero Scroll Bloat!) */}
        <div
          role="tablist"
          aria-label="Simulator views"
          className="grid grid-cols-1 gap-2 rounded-xl border border-[#d3d9de] bg-white p-1.5 sm:grid-cols-3"
        >
          <button
            role="tab"
            type="button"
            aria-selected={activeTab === 'simulate'}
            onClick={() => setActiveTab('simulate')}
            className={cn(
              'flex cursor-pointer items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-bold transition-colors',
              activeTab === 'simulate'
                ? 'bg-[#1f7a5c] text-white'
                : 'text-[#5c6773] hover:bg-[#f3f5f6] hover:text-[#151f28]'
            )}
          >
            <Globe2 className="h-4 w-4" />
            1. Corridor &amp; Shocks
          </button>

          <button
            role="tab"
            type="button"
            aria-selected={activeTab === 'cash'}
            onClick={() => setActiveTab('cash')}
            className={cn(
              'flex cursor-pointer items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-bold transition-colors',
              activeTab === 'cash'
                ? 'bg-[#2273c3] text-white'
                : 'text-[#5c6773] hover:bg-[#f3f5f6] hover:text-[#151f28]'
            )}
          >
            <BarChart3 className="h-4 w-4" />
            2. Cash Flow &amp; Frontier
          </button>

          <button
            role="tab"
            type="button"
            aria-selected={activeTab === 'recovery'}
            onClick={() => setActiveTab('recovery')}
            className={cn(
              'flex cursor-pointer items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-bold transition-colors',
              activeTab === 'recovery'
                ? 'bg-[#1f7a5c] text-white'
                : 'text-[#5c6773] hover:bg-[#f3f5f6] hover:text-[#151f28]'
            )}
          >
            <Wrench className="h-4 w-4" />
            3. Recovery &amp; Brief
          </button>
        </div>

        {/* Tab 1: Map & Shock Controls */}
        {activeTab === 'simulate' && (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <CountryRiskAtlas
                selectedCountry={selectedCountry}
                onSelectCountry={handleSelectCountry}
                liveRate={activeLiveRate}
              />
            </div>

            <Card className="flex flex-col justify-between p-5 sm:p-6 lg:col-span-5">
              <div>
                <div className="flex items-center justify-between gap-2 border-b border-[#d3d9de] pb-3.5">
                  <div className="flex items-center gap-2">
                    <SlidersHorizontal className="h-4 w-4 text-[#2273c3]" />
                    <h2 className="text-base font-bold text-[#151f28]">
                      Market Shock Controls
                    </h2>
                  </div>
                  <Button
                    variant="link"
                    className="text-xs font-semibold"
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

                <div className="mt-5 space-y-5">
                  <div>
                    <div className="mb-1.5 flex items-center justify-between text-sm">
                      <span className="font-semibold text-[#151f28]">
                        USD Exchange Rate Jump
                      </span>
                      <span className="font-mono font-bold text-[#2273c3] tabular-nums">
                        +{(shock.fxDepreciationBps / 100).toFixed(1)}%
                      </span>
                    </div>
                    <p className="mb-2 text-xs text-[#5c6773]">
                      How much weaker {country.currencyCode} gets against USD.
                    </p>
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
                    <div className="mb-1.5 flex items-center justify-between text-sm">
                      <span className="font-semibold text-[#151f28]">
                        Ocean Freight Surge
                      </span>
                      <span className="font-mono font-bold text-[#2273c3] tabular-nums">
                        +{(shock.freightSurgeBps / 100).toFixed(0)}%
                      </span>
                    </div>
                    <p className="mb-2 text-xs text-[#5c6773]">
                      Shipping surcharge increase due to route disruptions.
                    </p>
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
                    <div className="mb-1.5 flex items-center justify-between text-sm">
                      <span className="font-semibold text-[#151f28]">
                        Local Borrowing Rate Shift
                      </span>
                      <span className="font-mono font-bold text-[#2273c3] tabular-nums">
                        +{shock.localRateShiftBps} bps
                      </span>
                    </div>
                    <p className="mb-2 text-xs text-[#5c6773]">
                      100 bps equals +1.00% annual interest rate.
                    </p>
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
                    <p className="mb-2 text-sm font-semibold text-[#151f28]">
                      LC Payment Term (Tenor)
                    </p>
                    <div className="grid grid-cols-4 gap-2">
                      {TENOR_OPTIONS.map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() =>
                            setShock((prev) => ({ ...prev, lcTenorDays: t }))
                          }
                          className={cn(
                            'cursor-pointer rounded-lg border py-2 font-mono text-xs font-bold transition-colors',
                            shock.lcTenorDays === t
                              ? 'border-[#2273c3] bg-[#2273c3] text-white'
                              : 'border-[#d3d9de] bg-white text-[#151f28] hover:border-[#2273c3] hover:bg-[#ecf3fa]'
                          )}
                        >
                          {t}d
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between gap-2 rounded-lg border border-[#d3d9de] bg-[#f3f5f6] px-4 py-3">
                <span className="text-xs font-semibold text-[#151f28]">
                  Next step: inspect cash &amp; recovery
                </span>
                <Button
                  variant="subtle"
                  size="sm"
                  onClick={() => setActiveTab('cash')}
                >
                  View Cash Flow
                </Button>
              </div>
            </Card>
          </div>
        )}

        {/* Tab 2: Waterfall & 2D Frontier */}
        {activeTab === 'cash' && (
          <div className="space-y-4">
            <WaterfallAndFrontier
              country={country}
              activeMetrics={activeMetrics}
              safeFrontier={result.safeFrontier}
              activeFxBps={shock.fxDepreciationBps}
              activeFreightBps={shock.freightSurgeBps}
            />
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#d3d9de] bg-white px-5 py-3.5">
              <span className="text-sm font-medium text-[#43505c]">
                Ready to test actions that move red cells back into green?
              </span>
              <Button size="sm" onClick={() => setActiveTab('recovery')}>
                Open Recovery Solver
              </Button>
            </div>
          </div>
        )}

        {/* Tab 3: Recovery Solver & Action Playbook */}
        {activeTab === 'recovery' && (
          <div className="space-y-5">
            <Card className="p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#d3d9de] pb-3.5">
                <div className="flex items-center gap-2">
                  <Wrench className="h-4 w-4 text-[#1f7a5c]" />
                  <div>
                    <h3 className="text-base font-bold text-[#151f28]">
                      Recovery Solver
                    </h3>
                    <p className="text-sm text-[#5c6773]">
                      Combine pricing, cash reserve, and tenor levers live.
                    </p>
                  </div>
                </div>
                {result.covenantRecovered && (
                  <Badge variant="safe" className="text-xs">
                    Recovered: {result.shocked.covenantStatus} to SAFE
                  </Badge>
                )}
              </div>

              <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
                <div className="rounded-xl border border-[#d3d9de] bg-[#f9fafb] p-4">
                  <div className="mb-3 flex items-center justify-between text-sm">
                    <span className="font-bold text-[#151f28]">
                      Price Pass-Through
                    </span>
                    <span className="font-mono font-bold text-[#2273c3] tabular-nums">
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
                  <p className="mt-3 text-xs leading-snug text-[#43505c]">
                    Raise local selling prices gradually to protect your margin.
                  </p>
                </div>

                <div className="rounded-xl border border-[#d3d9de] bg-[#f9fafb] p-4">
                  <p className="text-sm font-bold text-[#151f28]">
                    Cash Buffer Reserve
                  </p>
                  <Button
                    variant={
                      levers.cashBufferInjectionLocalMinor > 0n
                        ? 'default'
                        : 'secondary'
                    }
                    className="mt-3 w-full font-mono text-xs"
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
                  <p className="mt-3 text-xs leading-snug text-[#43505c]">
                    Set aside extra liquidity before customs duty is due.
                  </p>
                </div>

                <div className="rounded-xl border border-[#d3d9de] bg-[#f9fafb] p-4">
                  <p className="text-sm font-bold text-[#151f28]">
                    Extend LC Tenor
                  </p>
                  <div className="mt-3 grid grid-cols-3 gap-2">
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
                        className={cn(
                          'cursor-pointer rounded-lg border py-2 font-mono text-xs font-bold transition-colors',
                          levers.tenorExtensionDays === ext
                            ? 'border-[#1f7a5c] bg-[#1f7a5c] text-white'
                            : 'border-[#d3d9de] bg-white text-[#151f28] hover:border-[#1f7a5c] hover:bg-[#ebf4f0]'
                        )}
                      >
                        {ext === 0 ? 'None' : `+${ext}d`}
                      </button>
                    ))}
                  </div>
                  <p className="mt-3 text-xs leading-snug text-[#43505c]">
                    Request extra days from your bank to match buyer collections.
                  </p>
                </div>
              </div>
            </Card>

            <Card className="p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#d3d9de] pb-3.5">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-[#1f7a5c]" />
                  <h3 className="text-base font-bold text-[#151f28]">
                    Recommended Action Plan
                  </h3>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    variant="subtle"
                    size="sm"
                    onClick={() => setLedgerOpen(true)}
                  >
                    <Binary className="h-3.5 w-3.5" />
                    Audit Ledger
                  </Button>
                  <Button size="sm" onClick={() => setMemoOpen(true)}>
                    <FileText className="h-3.5 w-3.5" />
                    Open Printable Report
                  </Button>
                </div>
              </div>

              <p className="mt-4 text-base font-bold text-[#151f28]">
                {playbook.headline}
              </p>

              <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
                {playbook.bullets.map((b, idx) => (
                  <div
                    key={b.title}
                    className={`rounded-xl border border-[#d3d9de] p-4 ${
                      idx === 1 ? 'bg-[#ecf3fa]' : 'bg-[#ebf4f0]'
                    }`}
                  >
                    <p className="text-sm font-bold text-[#151f28]">{b.title}</p>
                    <p className="mt-2 text-sm leading-relaxed text-[#43505c]">
                      {b.action}
                    </p>
                    <Badge
                      variant={idx === 1 ? 'default' : 'safe'}
                      className="mt-3 font-mono text-xs"
                    >
                      {b.metricImpact}
                    </Badge>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        )}
      </main>

      <SiteFooter />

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

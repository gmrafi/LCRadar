'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Binary,
  Check,
  ChevronRight,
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
import { CRISIS_SCENARIOS } from '@/data/crisis-scenarios';
import { SME_PRESETS } from '@/data/sme-presets';
import { formatFxRate, formatMoneyMinor, formatScaled, runLcSimulation } from '@/lib/finance-engine';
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
import { MetricsPanel } from './MetricsPanel';
import { ProofLedgerDrawer } from './ProofLedgerDrawer';
import { SiteFooter, SiteHeader, type UiLang } from './SiteChrome';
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
  const [lang, setLang] = useState<UiLang>('en');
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

  const tickerItems = useMemo(() => {
    const order: CountryCode[] = ['BD', 'IN', 'SG', 'VN', 'TH', 'KR', 'AE', 'JP', 'DE'];
    return order.map((code) => {
      const c = COUNTRY_BASELINES[code];
      const live = liveFx?.rates[code];
      const parsed = live ? Number(live.rate.replace(/,/g, '')) : Number.NaN;
      return {
        code: c.currencyCode,
        rate: Number.isFinite(parsed)
          ? parsed.toLocaleString('en-US', {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })
          : formatFxRate(c.baseFxScaled, 2),
        isLive: live?.source === 'ecb-live',
      };
    });
  }, [liveFx]);

  // Visual DSCR meter position (0.0x to 2.2x clamped)
  const dscrMeterPct = Math.max(
    2,
    Math.min(98, Math.round((Number(activeMetrics.dscrX100) / 220) * 100))
  );

  return (
    <div className="min-h-screen bg-[#f9fafb]">
      <SiteHeader
        selectedCountry={selectedCountry}
        onSelectCountry={handleSelectCountry}
        lang={lang}
        onChangeLang={setLang}
        tickerItems={tickerItems}
        tickerAsOf={liveFx?.source === 'ecb-live' ? liveFx.asOf : null}
        rightSlot={
          <>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setLedgerOpen(true)}
              className="hidden lg:inline-flex"
            >
              <Binary className="h-3.5 w-3.5 text-[#2273c3]" />
              {lang === 'bn' ? 'হিসাব' : 'Ledger'}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setMemoOpen(true)}
            >
              <FileText className="h-3.5 w-3.5 text-[#1f7a5c]" />
              {lang === 'bn' ? 'রিপোর্ট' : 'Report'}
            </Button>
            <Button size="sm" onClick={handleCopyShareLink}>
              {copiedUrl ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  {lang === 'bn' ? 'কপি হয়েছে' : 'Copied'}
                </>
              ) : (
                <>
                  <Share2 className="h-3.5 w-3.5" />
                  {lang === 'bn' ? 'শেয়ার' : 'Share'}
                </>
              )}
            </Button>
          </>
        }
      />

      <main className="no-print mx-auto max-w-[1280px] space-y-3.5 px-4 pt-3.5 sm:px-6 lg:px-8">
        {/* Ultra-Compact Single-Row Title + Presets */}
        <section className="flex flex-col gap-3 rounded-xl border border-[#d3d9de] bg-white px-4 py-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <h1 className="text-base font-extrabold tracking-tight text-[#151f28] sm:text-lg">
              {lang === 'bn' ? (
                <>
                  <span className="text-[#1f7a5c]">LC</span> ও{' '}
                  <span className="text-[#2273c3]">কারেন্সি শক</span> স্ট্রেস টেস্ট
                </>
              ) : (
                <>
                  Stress-test your <span className="text-[#1f7a5c]">LC</span>{' '}
                  against <span className="text-[#2273c3]">FX &amp; freight shocks</span>
                </>
              )}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {SME_PRESETS.map((p) => {
              const isSelected = p.id === preset.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleSelectPreset(p.id)}
                  className={cn(
                    'cursor-pointer rounded-md border px-2.5 py-1.5 text-xs font-semibold transition-colors',
                    isSelected
                      ? 'border-[#1f7a5c] bg-[#1f7a5c] text-white'
                      : 'border-[#d3d9de] bg-[#f9fafb] text-[#151f28] hover:border-[#2273c3] hover:bg-[#ecf3fa]'
                  )}
                >
                  {p.title.replace(' Importer', '')}
                </button>
              );
            })}
          </div>
        </section>

        {/* Compact Live KPI Strip */}
        <MetricsPanel
          country={country}
          preset={preset}
          result={result}
          hasLevers={hasLevers}
          lang={lang}
        />

        {/* Arrow-Connected 3-Step Workflow Stepper */}
        <div
          role="tablist"
          aria-label="Simulator workflow steps"
          className="flex flex-col items-stretch gap-1.5 rounded-xl border border-[#d3d9de] bg-white p-1.5 md:flex-row md:items-center"
        >
          <button
            role="tab"
            type="button"
            aria-selected={activeTab === 'simulate'}
            onClick={() => setActiveTab('simulate')}
            className={cn(
              'relative flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-bold transition-colors sm:text-sm',
              activeTab === 'simulate'
                ? 'bg-[#ebf4f0] text-[#151f28] ring-1 ring-[#1f7a5c]/30'
                : 'text-[#5c6773] hover:bg-[#f3f5f6] hover:text-[#151f28]'
            )}
          >
            <span
              className={cn(
                'flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-extrabold',
                activeTab === 'simulate'
                  ? 'bg-[#1f7a5c] text-white'
                  : 'bg-[#e2e6e9] text-[#5c6773]'
              )}
            >
              1
            </span>
            <Globe2 className="h-4 w-4 text-[#1f7a5c]" />
            {lang === 'bn' ? 'করিডর ও শক' : 'Corridor & Shocks'}
          </button>

          <span
            className="hidden h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[#d3d9de] bg-[#ebf4f0] text-[#1f7a5c] md:flex"
            aria-hidden="true"
          >
            <ChevronRight className="h-4 w-4 animate-pulse" />
          </span>

          <button
            role="tab"
            type="button"
            aria-selected={activeTab === 'cash'}
            onClick={() => setActiveTab('cash')}
            className={cn(
              'relative flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-bold transition-colors sm:text-sm',
              activeTab === 'cash'
                ? 'bg-[#ecf3fa] text-[#151f28] ring-1 ring-[#2273c3]/30'
                : 'text-[#5c6773] hover:bg-[#f3f5f6] hover:text-[#151f28]'
            )}
          >
            <span
              className={cn(
                'flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-extrabold',
                activeTab === 'cash'
                  ? 'bg-[#2273c3] text-white'
                  : 'bg-[#e2e6e9] text-[#5c6773]'
              )}
            >
              2
            </span>
            <BarChart3 className="h-4 w-4 text-[#2273c3]" />
            {lang === 'bn' ? 'ক্যাশ ফ্লো ও ফ্রন্টিয়ার' : 'Cash Flow & Frontier'}
          </button>

          <span
            className="hidden h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[#d3d9de] bg-[#ecf3fa] text-[#2273c3] md:flex"
            aria-hidden="true"
          >
            <ChevronRight className="h-4 w-4 animate-pulse" />
          </span>

          <button
            role="tab"
            type="button"
            aria-selected={activeTab === 'recovery'}
            onClick={() => setActiveTab('recovery')}
            className={cn(
              'relative flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-bold transition-colors sm:text-sm',
              activeTab === 'recovery'
                ? 'bg-[#ebf4f0] text-[#151f28] ring-1 ring-[#1f7a5c]/30'
                : 'text-[#5c6773] hover:bg-[#f3f5f6] hover:text-[#151f28]'
            )}
          >
            <span
              className={cn(
                'flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-extrabold',
                activeTab === 'recovery'
                  ? 'bg-[#1f7a5c] text-white'
                  : 'bg-[#e2e6e9] text-[#5c6773]'
              )}
            >
              3
            </span>
            <Wrench className="h-4 w-4 text-[#1f7a5c]" />
            {lang === 'bn' ? 'রিকভারি ও রিপোর্ট' : 'Recovery & Brief'}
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

                <div className="mt-3.5">
                  <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-[#5c6773]">
                    {lang === 'bn' ? 'ক্রাইসিস রিপ্লে (১-ক্লিক)' : 'Crisis Replay'}
                  </p>
                  <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4 lg:grid-cols-2">
                    {CRISIS_SCENARIOS.map((sc) => {
                      const active =
                        shock.fxDepreciationBps === sc.fxDepreciationBps &&
                        shock.freightSurgeBps === sc.freightSurgeBps &&
                        shock.localRateShiftBps === sc.localRateShiftBps;
                      return (
                        <button
                          key={sc.id}
                          type="button"
                          title={sc.summary}
                          onClick={() =>
                            setShock((prev) => ({
                              ...prev,
                              fxDepreciationBps: sc.fxDepreciationBps,
                              freightSurgeBps: sc.freightSurgeBps,
                              localRateShiftBps: sc.localRateShiftBps,
                            }))
                          }
                          className={cn(
                            'cursor-pointer rounded-md border px-2.5 py-1.5 text-left transition-colors',
                            active
                              ? 'border-[#1f7a5c] bg-[#ebf4f0] text-[#1f7a5c] ring-1 ring-[#1f7a5c]/30'
                              : 'border-[#d3d9de] bg-[#f9fafb] text-[#151f28] hover:border-[#2273c3] hover:bg-[#ecf3fa]'
                          )}
                        >
                          <span className="block text-[11px] font-bold">
                            {lang === 'bn' ? sc.bnLabel : sc.label}
                          </span>
                          <span className="block truncate font-mono text-[10px] text-[#5c6773]">
                            FX +{(sc.fxDepreciationBps / 100).toFixed(0)}% · Frt +
                            {(sc.freightSurgeBps / 100).toFixed(0)}%
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="mt-4 space-y-4">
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

              {/* Visual DSCR Covenant Health Gauge */}
              <div className="mt-5 rounded-xl border border-[#d3d9de] bg-[#f9fafb] p-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold uppercase tracking-wide text-[#151f28]">
                    Live DSCR Health Meter
                  </span>
                  <span className="font-mono font-bold text-[#151f28] tabular-nums">
                    {formatScaled(activeMetrics.dscrX100, 2)}x
                  </span>
                </div>
                <div className="relative mt-2.5 flex h-3 w-full overflow-hidden rounded-full">
                  <div className="w-[45%] bg-[#dc2828]/80" title="Breach (<1.00x)" />
                  <div className="w-[12%] bg-[#f59f0a]/90" title="Watchlist (1.00x to 1.24x)" />
                  <div className="flex-1 bg-[#1f7a5c]" title="Safe (1.25x+)" />
                  <div
                    className="absolute top-[-3px] h-[18px] w-1.5 -translate-x-1/2 rounded-full border border-white bg-[#151f28] shadow-xs transition-all duration-200"
                    style={{ left: `${dscrMeterPct}%` }}
                  />
                </div>
                <div className="mt-1.5 flex justify-between font-mono text-[10px] font-semibold text-[#5c6773]">
                  <span>0.0x BREACH</span>
                  <span>1.0x / 1.25x</span>
                  <span>2.2x+ SAFE</span>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#5c6773]">
                  Step 1 of 3
                </span>
                <Button size="sm" onClick={() => setActiveTab('cash')}>
                  Next: Cash Flow &amp; Frontier
                  <ArrowRight className="h-3.5 w-3.5" />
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
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setActiveTab('simulate')}
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back: Corridor &amp; Shocks
              </Button>
              <Button size="sm" onClick={() => setActiveTab('recovery')}>
                Next: Recovery &amp; Brief
                <ArrowRight className="h-3.5 w-3.5" />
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

'use client';

import { useMemo, useState } from 'react';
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
      ext: String(levers.tenorExtensionDays),
    });
    const url = `${window.location.origin}${window.location.pathname}?${params.toString()}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 1800);
    } catch {
      setCopiedUrl(false);
    }
  }

  const activeMetrics = hasLevers ? result.mitigated : result.shocked;
  const bufferStepLocalMinor = 150_000_000n; // 1.5M local units

  return (
    <div className="min-h-screen bg-[#f6f7f9] pb-12">
      {/* Top Institutional Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0f4c5c] text-white">
              <Radar className="h-4 w-4" />
            </div>
            <div>
              <h1 className="text-base font-bold tracking-tight text-slate-900">
                LCRadar
              </h1>
              <p className="text-[11px] text-slate-500">
                Deterministic LC &amp; FX Shock Simulator · Zero Auth Demo
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="hidden rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-600 sm:inline-block">
              BigInt Minor-Unit Engine
            </span>
            <button
              type="button"
              onClick={() => setLedgerOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Binary className="h-3.5 w-3.5 text-[#0f4c5c]" />
              Math Proof
            </button>
            <button
              type="button"
              onClick={handleCopyShareLink}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0f4c5c] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#0b3b47]"
            >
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
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-5 px-4 pt-5 sm:px-6">
        {/* 1-Click SME Presets */}
        <section
          aria-label="1-Click SME Importer Presets"
          className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs"
        >
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              1-Click SME Presets (No Login Required)
            </span>
            <span className="text-[11px] text-slate-500">
              Benchmark data for simulation only — not live bank FX quotes
            </span>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {SME_PRESETS.map((p) => {
              const isSelected = p.id === preset.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleSelectPreset(p.id)}
                  className={`flex flex-col items-start rounded-lg border px-3.5 py-2.5 text-left transition-all ${
                    isSelected
                      ? 'border-[#0f4c5c] bg-[#0f4c5c]/5 ring-1 ring-[#0f4c5c]'
                      : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <span className="text-xs font-semibold text-slate-900">
                    {p.title}
                  </span>
                  <span className="mt-0.5 font-mono text-[11px] text-slate-600">
                    {p.subtitle}
                  </span>
                  <span className="mt-1 text-[10px] text-slate-500">
                    {p.sector}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Map + Shock Sliders */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <CountryRiskAtlas
              selectedCountry={selectedCountry}
              onSelectCountry={handleSelectCountry}
            />
          </div>

          <section className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-5">
            <div>
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <SlidersHorizontal className="h-4 w-4 text-[#0f4c5c]" />
                  <h2 className="text-sm font-semibold text-slate-900">
                    Macro &amp; Corridor Shock Inputs
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setShock({
                      fxDepreciationBps: 0,
                      freightSurgeBps: 0,
                      localRateShiftBps: 0,
                      lcTenorDays: preset.defaultTenorDays,
                    })
                  }
                  className="text-xs font-medium text-[#0f4c5c] hover:underline"
                >
                  Reset shocks
                </button>
              </div>

              <div className="mt-4 space-y-5">
                {/* FX Depreciation */}
                <div>
                  <div className="flex items-center justify-between text-xs">
                    <label
                      htmlFor="fx-slider"
                      className="font-semibold text-slate-800"
                    >
                      FX Depreciation ({country.currencyCode} vs USD)
                    </label>
                    <span className="font-mono font-bold text-slate-900 tabular-nums">
                      +{(shock.fxDepreciationBps / 100).toFixed(1)}%
                    </span>
                  </div>
                  <input
                    id="fx-slider"
                    type="range"
                    min={0}
                    max={2500}
                    step={50}
                    value={shock.fxDepreciationBps}
                    onChange={(e) =>
                      setShock((prev) => ({
                        ...prev,
                        fxDepreciationBps: Number(e.target.value),
                      }))
                    }
                    className="mt-2 h-2 w-full cursor-pointer accent-[#0f4c5c]"
                  />
                </div>

                {/* Freight Surge */}
                <div>
                  <div className="flex items-center justify-between text-xs">
                    <label
                      htmlFor="freight-slider"
                      className="font-semibold text-slate-800"
                    >
                      Maritime Freight Surge
                    </label>
                    <span className="font-mono font-bold text-slate-900 tabular-nums">
                      +{(shock.freightSurgeBps / 100).toFixed(0)}%
                    </span>
                  </div>
                  <input
                    id="freight-slider"
                    type="range"
                    min={0}
                    max={8000}
                    step={250}
                    value={shock.freightSurgeBps}
                    onChange={(e) =>
                      setShock((prev) => ({
                        ...prev,
                        freightSurgeBps: Number(e.target.value),
                      }))
                    }
                    className="mt-2 h-2 w-full cursor-pointer accent-[#0f4c5c]"
                  />
                </div>

                {/* Local Rate Shift */}
                <div>
                  <div className="flex items-center justify-between text-xs">
                    <label
                      htmlFor="rate-slider"
                      className="font-semibold text-slate-800"
                    >
                      Local Borrowing Rate Shift
                    </label>
                    <span className="font-mono font-bold text-slate-900 tabular-nums">
                      +{shock.localRateShiftBps} bps
                    </span>
                  </div>
                  <input
                    id="rate-slider"
                    type="range"
                    min={0}
                    max={600}
                    step={25}
                    value={shock.localRateShiftBps}
                    onChange={(e) =>
                      setShock((prev) => ({
                        ...prev,
                        localRateShiftBps: Number(e.target.value),
                      }))
                    }
                    className="mt-2 h-2 w-full cursor-pointer accent-[#0f4c5c]"
                  />
                </div>

                {/* LC Tenor */}
                <div>
                  <p className="text-xs font-semibold text-slate-800">
                    LC Tenor (Days)
                  </p>
                  <div className="mt-2 grid grid-cols-4 gap-2">
                    {TENOR_OPTIONS.map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() =>
                          setShock((prev) => ({ ...prev, lcTenorDays: t }))
                        }
                        className={`rounded-md border py-1.5 font-mono text-xs font-semibold transition-colors ${
                          shock.lcTenorDays === t
                            ? 'border-[#0f4c5c] bg-[#0f4c5c] text-white'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {t}d
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-5 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
              <div className="flex items-center justify-between">
                <span className="font-medium text-slate-700">
                  Shocked Covenant Status
                </span>
                <StatusBadge status={result.shocked.covenantStatus} />
              </div>
              <p className="mt-1 font-mono text-[11px] text-slate-500">
                CIF + Duty compounds FX × Freight multiplicatively.
              </p>
            </div>
          </section>
        </div>

        {/* KPI Strip */}
        <MetricsPanel
          country={country}
          preset={preset}
          result={result}
          hasLevers={hasLevers}
        />

        {/* Waterfall + 2D Safe Operating Frontier */}
        <WaterfallAndFrontier
          country={country}
          activeMetrics={activeMetrics}
          safeFrontier={result.safeFrontier}
          activeFxBps={shock.fxDepreciationBps}
          activeFreightBps={shock.freightSurgeBps}
        />

        {/* Interactive Recovery Solver */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <Wrench className="h-4 w-4 text-[#0f4c5c]" />
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Interactive Recovery Solver
                </h3>
                <p className="text-xs text-slate-500">
                  Test real treasury countermeasures and watch DSCR move live
                </p>
              </div>
            </div>
            {result.covenantRecovered && (
              <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
                Recovered: {result.shocked.covenantStatus} → SAFE
              </span>
            )}
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
              <div className="flex items-center justify-between text-xs">
                <label
                  htmlFor="pass-through-slider"
                  className="font-semibold text-slate-800"
                >
                  Domestic Price Pass-Through
                </label>
                <span className="font-mono font-bold text-slate-900 tabular-nums">
                  +{(levers.pricePassThroughBps / 100).toFixed(0)}%
                </span>
              </div>
              <input
                id="pass-through-slider"
                type="range"
                min={0}
                max={1500}
                step={100}
                value={levers.pricePassThroughBps}
                onChange={(e) =>
                  setLevers((prev) => ({
                    ...prev,
                    pricePassThroughBps: Number(e.target.value),
                  }))
                }
                className="mt-2.5 h-2 w-full cursor-pointer accent-[#0f4c5c]"
              />
              <p className="mt-1.5 text-[11px] text-slate-500">
                Phased wholesale repricing to protect gross margin.
              </p>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
              <p className="text-xs font-semibold text-slate-800">
                Working-Capital Cash Buffer
              </p>
              <button
                type="button"
                onClick={() =>
                  setLevers((prev) => ({
                    ...prev,
                    cashBufferInjectionLocalMinor:
                      prev.cashBufferInjectionLocalMinor > 0n
                        ? 0n
                        : bufferStepLocalMinor,
                  }))
                }
                className={`mt-2.5 w-full rounded-md border py-1.5 font-mono text-xs font-semibold transition-colors ${
                  levers.cashBufferInjectionLocalMinor > 0n
                    ? 'border-[#0f4c5c] bg-[#0f4c5c] text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                }`}
              >
                {levers.cashBufferInjectionLocalMinor > 0n
                  ? `Active: +${formatMoneyMinor(bufferStepLocalMinor, country.currencySymbol, false)}`
                  : `Add +${formatMoneyMinor(bufferStepLocalMinor, country.currencySymbol, false)} Buffer`}
              </button>
              <p className="mt-1.5 text-[11px] text-slate-500">
                Extends cash runway before customs duty triggers.
              </p>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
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
                    className={`rounded-md border py-1.5 font-mono text-xs font-semibold transition-colors ${
                      levers.tenorExtensionDays === ext
                        ? 'border-[#0f4c5c] bg-[#0f4c5c] text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {ext === 0 ? 'None' : `+${ext}d`}
                  </button>
                ))}
              </div>
              <p className="mt-1.5 text-[11px] text-slate-500">
                Shows interest cost vs. maturity alignment trade-off.
              </p>
            </div>
          </div>
        </section>

        {/* CFO Playbook + Banker Memo CTA */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#0f4c5c]" />
              <h3 className="text-sm font-semibold text-slate-900">
                CFO Action Playbook
              </h3>
              <span className="rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                Deterministic Rule Engine (Bedrock Hook Ready)
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setLedgerOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <Binary className="h-3.5 w-3.5" />
                Inspect Math Proof
              </button>
              <button
                type="button"
                onClick={() => setMemoOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0f4c5c] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#0b3b47]"
              >
                <FileText className="h-3.5 w-3.5" />
                Generate Banker Memo
              </button>
            </div>
          </div>

          <p className="mt-3 text-sm font-semibold text-slate-900">
            {playbook.headline}
          </p>

          <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-3">
            {playbook.bullets.map((b) => (
              <div
                key={b.title}
                className="rounded-lg border border-slate-200 bg-slate-50/60 p-3.5"
              >
                <p className="text-xs font-semibold text-slate-900">{b.title}</p>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                  {b.action}
                </p>
                <p className="mt-2 inline-block rounded bg-white px-2 py-0.5 font-mono text-[11px] font-semibold text-[#0f4c5c] ring-1 ring-slate-200">
                  {b.metricImpact}
                </p>
              </div>
            ))}
          </div>
        </section>

        <footer className="flex flex-wrap items-center justify-between gap-2 pt-2 text-[11px] text-slate-500">
          <span>
            LCRadar · MIT Open Source · Built for AWS Amplify your Ideas
            Competition (#commercial-potential)
          </span>
          <span>
            Illustrative benchmark simulations — not live banking quotes or
            financial advice.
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

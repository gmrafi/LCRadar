'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  BarChart3,
  Binary,
  Check,
  ChevronRight,
  Copy,
  FileScan,
  FileText,
  Globe2,
  Loader2,
  Lock,
  Share2,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Wand2,
  Wrench,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Slider } from '@/components/ui/slider';
import { CHOKEPOINT_PRESETS, COUNTRY_BASELINES, COUNTRY_LIST } from '@/data/country-baselines';
import { CRISIS_SCENARIOS } from '@/data/crisis-scenarios';
import {
  ALL_HUB_PRESETS,
  resolvePresetForCountry,
  SME_PRESETS,
} from '@/data/sme-presets';
import { solveOptimalCovenantRecovery } from '@/lib/auto-solver';
import {
  formatFxRate,
  formatMoneyMinor,
  formatScaled,
  runLcSimulation,
} from '@/lib/finance-engine';
import type { ParsedLcDraft } from '@/lib/mt700-parser';
import { buildDeterministicMt707Bundle, type SwiftMt707Bundle } from '@/lib/mt707-fallback';
import type { HallucinationAudit } from '@/lib/numeric-guardrail';
import { buildDeterministicPlaybook } from '@/lib/playbook-fallback';
import type {
  ChokepointId,
  CountryCode,
  GlobalIntelPayload,
  LcTenorDays,
  RecoveryLevers,
  ShockParameters,
} from '@/lib/types';
import { cn } from '@/lib/utils';
import { BankerMemoModal } from './BankerMemoModal';
import { ChokepointComparison } from './ChokepointComparison';
import { CountryRiskAtlas } from './CountryRiskAtlas';
import { CustomLcDrawer, type CustomLcOverrides } from './CustomLcDrawer';
import { MetricsPanel } from './MetricsPanel';
import { Mt700ScannerDrawer } from './Mt700ScannerDrawer';
import { ProofLedgerDrawer } from './ProofLedgerDrawer';
import { ScenarioCompareModal } from './ScenarioCompareModal';
import {
  CompoundShockAnatomyBar,
  SignatureProofTiles,
} from './ShockAnatomyAndProofStrip';
import { useLanguage } from './LanguageProvider';
import { SiteFooter, SiteHeader } from './SiteChrome';
import { WaterfallAndFrontier } from './WaterfallAndFrontier';
import {
  WelcomeOnboardingModal,
  type CommercialRole,
} from './WelcomeOnboardingModal';

const TENOR_OPTIONS: LcTenorDays[] = [60, 90, 120, 180];
const EXTENSION_OPTIONS: Array<0 | 30 | 60> = [0, 30, 60];
const BUFFER_PRESETS_LOCAL_MINOR: bigint[] = [
  0n,
  75_000_000n,
  150_000_000n,
  300_000_000n,
];

type WorkspaceTab = 'simulate' | 'cash' | 'recovery';
type BriefSubTab = 'cfo' | 'mt707' | 'ledger';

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

interface AiBriefResponse {
  source: 'BEDROCK_LIVE' | 'BEDROCK_CACHED' | 'DETERMINISTIC_FALLBACK';
  bundle: SwiftMt707Bundle;
  hallucinationAudit: HallucinationAudit;
  bedrockMeta: {
    modelId: string;
    inputTokens: number;
    outputTokens: number;
    latencyMs: number;
  } | null;
  notice: string | null;
}

export function CorridorCashWorkbench() {
  const router = useRouter();
  const { lang, setLang, t } = useLanguage();
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('simulate');
  const [briefTab, setBriefTab] = useState<BriefSubTab>('cfo');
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
  const [scannedBadge, setScannedBadge] = useState<string | null>(null);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [customDrawerOpen, setCustomDrawerOpen] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);
  const [customOverrides, setCustomOverrides] = useState<CustomLcOverrides | null>(null);
  const [ledgerOpen, setLedgerOpen] = useState(false);
  const [memoOpen, setMemoOpen] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [copiedMt707, setCopiedMt707] = useState(false);
  const [shareMenuOpen, setShareMenuOpen] = useState(false);
  const [customBufferInput, setCustomBufferInput] = useState('');
  const [chokepoint, setChokepoint] = useState<ChokepointId>('normal');
  const [autoSolveNote, setAutoSolveNote] = useState<string | null>(null);
  const [globalIntel, setGlobalIntel] = useState<GlobalIntelPayload | null>(null);
  const [guideOpen, setGuideOpen] = useState(false);
  const [role, setRole] = useState<CommercialRole>('importer');

  const [aiBrief, setAiBrief] = useState<AiBriefResponse | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [mintingRoom, setMintingRoom] = useState(false);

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

    if (presetParam && ALL_HUB_PRESETS.some((p) => p.id === presetParam)) {
      setSelectedPresetId(presetParam);
    } else if (ccParam && ccParam in COUNTRY_BASELINES) {
      setSelectedPresetId(resolvePresetForCountry(ccParam).id);
    }
    if (ccParam && ccParam in COUNTRY_BASELINES) {
      setSelectedCountry(ccParam);
    } else {
      try {
        const savedHub = window.localStorage.getItem('lcradar_hub') as CountryCode | null;
        if (savedHub && savedHub in COUNTRY_BASELINES) {
          setSelectedCountry(savedHub);
          setSelectedPresetId(resolvePresetForCountry(savedHub).id);
        }
      } catch {
        // Ignore storage errors
      }
    }
    try {
      const savedRole = window.localStorage.getItem('lcradar_role') as CommercialRole | null;
      if (savedRole === 'importer' || savedRole === 'banker' || savedRole === 'advisor') {
        setRole(savedRole);
      }
    } catch {
      // Ignore storage errors
    }
    if (fxParam || frtParam || rateParam || tenorParam) {
      setShock((prev) => {
        const parsedTenor = tenorParam ? Number(tenorParam) : prev.lcTenorDays;
        return {
          ...prev,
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
              ? 150_000_000n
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
    fetch('/api/global-intel')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: GlobalIntelPayload | null) => {
        if (active && data?.fxRates) {
          setGlobalIntel(data);
        }
      })
      .catch(() => {
        // Fallback already rendered from COUNTRY_BASELINES
      });
    return () => {
      active = false;
    };
  }, []);

  const basePreset = resolvePresetForCountry(selectedCountry, selectedPresetId);
  const baseCountry = COUNTRY_BASELINES[selectedCountry];

  const country = useMemo(
    () =>
      customOverrides
        ? { ...baseCountry, customsDutyBps: customOverrides.customsDutyBps }
        : baseCountry,
    [baseCountry, customOverrides]
  );

  const preset = useMemo(
    () =>
      customOverrides
        ? {
            ...basePreset,
            fobUsdCents: customOverrides.fobUsdCents,
            baseFreightUsdCents: customOverrides.baseFreightUsdCents,
            baseRevenueLocalMinor: customOverrides.baseRevenueLocalMinor,
            startingCashLocalMinor: customOverrides.startingCashLocalMinor,
            fixedOperatingExpenseLocalMinor: customOverrides.fixedOperatingExpenseLocalMinor,
            baseDebtServiceLocalMinor: customOverrides.baseDebtServiceLocalMinor,
            covenantThresholdX100: customOverrides.covenantThresholdX100,
          }
        : basePreset,
    [basePreset, customOverrides]
  );

  const hasLevers =
    levers.pricePassThroughBps > 0 ||
    levers.cashBufferInjectionLocalMinor > 0n ||
    levers.tenorExtensionDays > 0;

  const result = useMemo(
    () => runLcSimulation(country, preset, shock, levers),
    [country, preset, shock, levers]
  );

  const fallbackPlaybook = useMemo(
    () => buildDeterministicPlaybook(country, preset, result, levers),
    [country, preset, result, levers]
  );

  const fallbackMt707Bundle = useMemo(
    () =>
      buildDeterministicMt707Bundle({
        country,
        preset,
        result,
        levers,
        lang,
        lcReference: shock.lcReference ?? `LC-${country.code}-2027`,
      }),
    [country, preset, result, levers, lang, shock.lcReference]
  );

  const generateLiveBrief = useCallback(async () => {
    setAiLoading(true);
    try {
      const res = await fetch('/api/ai/brief', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          countryCode: country.code,
          presetId: preset.id,
          shock: {
            fxDepreciationBps: shock.fxDepreciationBps,
            freightSurgeBps: shock.freightSurgeBps,
            localRateShiftBps: shock.localRateShiftBps,
            lcTenorDays: shock.lcTenorDays,
            toleranceBps: shock.toleranceBps,
            clauseFeeUsdCents: shock.clauseFeeUsdCents,
            customFobUsdCents: shock.customFobUsdCents,
            lcReference: shock.lcReference,
          },
          levers: {
            pricePassThroughBps: levers.pricePassThroughBps,
            cashBufferInjectionLocalMinor:
              levers.cashBufferInjectionLocalMinor.toString(),
            tenorExtensionDays: levers.tenorExtensionDays,
          },
          lang,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as AiBriefResponse;
        setAiBrief(data);
      }
    } catch {
      // Deterministic fallback remains displayed
    } finally {
      setAiLoading(false);
    }
  }, [country.code, preset.id, shock, levers, lang]);

  function handleSelectPreset(presetId: string) {
    const found = SME_PRESETS.find((p) => p.id === presetId);
    if (!found) return;
    setSelectedPresetId(found.id);
    setSelectedCountry(found.countryCode);
    setCustomOverrides(null);
    setScannedBadge(null);
    setAiBrief(null);
    try {
      window.localStorage.setItem('lcradar_hub', found.countryCode);
    } catch {
      // Ignore storage errors
    }
    setShock({
      fxDepreciationBps: shock.fxDepreciationBps,
      freightSurgeBps: shock.freightSurgeBps,
      localRateShiftBps: shock.localRateShiftBps,
      lcTenorDays: found.defaultTenorDays,
    });
    setLevers({
      pricePassThroughBps: 0,
      cashBufferInjectionLocalMinor: 0n,
      tenorExtensionDays: 0,
    });
  }

  function handleSelectCountry(code: CountryCode) {
    setSelectedCountry(code);
    setCustomOverrides(null);
    setScannedBadge(null);
    setAiBrief(null);
    try {
      window.localStorage.setItem('lcradar_hub', code);
    } catch {
      // Ignore storage errors
    }
    const matchingPreset = resolvePresetForCountry(code);
    setSelectedPresetId(matchingPreset.id);
    setShock((prev) => ({
      ...prev,
      lcTenorDays: matchingPreset.defaultTenorDays,
    }));
  }

  function handleApplyExtracted(draft: ParsedLcDraft, cacheHit: boolean) {
    setSelectedCountry(draft.corridorCode);
    const matchingPreset = resolvePresetForCountry(draft.corridorCode);
    setSelectedPresetId(matchingPreset.id);
    const clauseFeeUsdCents = draft.clauses.reduce(
      (sum, c) => sum + c.fixedFeeUsdCents,
      0
    );
    setShock((prev) => ({
      ...prev,
      lcTenorDays: draft.tenorDays,
      toleranceBps: draft.toleranceBps,
      clauseFeeUsdCents,
      customFobUsdCents: draft.faceAmountUsdCents,
      lcReference: draft.lcReference,
    }));
    const tolLabel =
      draft.toleranceBps > 0
        ? `Field 39A +${(draft.toleranceBps / 100).toFixed(0)}% Tolerance Detected`
        : `${draft.clauses.length} Clauses Audited`;
    setScannedBadge(
      `Loaded ${draft.lcReference} · ${tolLabel}${cacheHit ? ' · Cached $0.00' : ''}`
    );
    setAiBrief(null);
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

  async function handleMintDealRoom() {
    setMintingRoom(true);
    try {
      const res = await fetch('/api/deal-room', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          countryCode: country.code,
          presetId: preset.id,
          bankLabel: `${country.name} Trade Finance Credit Desk`,
          lcReference: shock.lcReference ?? `LC-${country.code}-2027`,
          autoEscalateOnBreach: true,
          shock: {
            fxDepreciationBps: shock.fxDepreciationBps,
            freightSurgeBps: shock.freightSurgeBps,
            localRateShiftBps: shock.localRateShiftBps,
            lcTenorDays: shock.lcTenorDays,
            toleranceBps: shock.toleranceBps,
            clauseFeeUsdCents: shock.clauseFeeUsdCents,
            customFobUsdCents: shock.customFobUsdCents,
          },
          levers: {
            pricePassThroughBps: levers.pricePassThroughBps,
            cashBufferInjectionLocalMinor:
              levers.cashBufferInjectionLocalMinor.toString(),
            tenorExtensionDays: levers.tenorExtensionDays,
          },
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { url: string };
        router.push(data.url);
      }
    } finally {
      setMintingRoom(false);
    }
  }

  const activeMetrics = hasLevers ? result.mitigated : result.shocked;
  const activeBundle = aiBrief?.bundle ?? fallbackMt707Bundle;

  function handleSelectChokepoint(id: ChokepointId) {
    setChokepoint(id);
    setAutoSolveNote(null);
    setAiBrief(null);
    const meta = CHOKEPOINT_PRESETS.find((c) => c.id === id);
    if (!meta) return;
    setShock((prev) => ({
      ...prev,
      fxDepreciationBps: meta.fxDepreciationBps,
      freightSurgeBps: meta.freightSurgeBps,
      localRateShiftBps: meta.rateShiftBps,
    }));
  }

  function handleAutoSolve() {
    const rec = solveOptimalCovenantRecovery(country, preset, shock);
    setLevers(rec.levers);
    setAiBrief(null);
    setAutoSolveNote(
      rec.foundFeasible
        ? `Auto-Solved -> ${formatScaled(rec.achievedDscrX100, 2)}x SAFE (${rec.summary})`
        : `Best feasible -> ${formatScaled(rec.achievedDscrX100, 2)}x (${rec.summary})`
    );
  }

  const matchedCrisis = CRISIS_SCENARIOS.find(
    (sc) =>
      shock.fxDepreciationBps === sc.fxDepreciationBps &&
      shock.freightSurgeBps === sc.freightSurgeBps &&
      shock.localRateShiftBps === sc.localRateShiftBps
  );

  const tickerItems = useMemo(() => {
    return COUNTRY_LIST.map((c) => {
      const live = globalIntel?.fxRates[c.code];
      return {
        code: c.currencyCode,
        rate: live
          ? live.rate.toLocaleString('en-US', {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })
          : formatFxRate(c.baseFxScaled, 2),
        isLive: live?.source === 'open-er-live' || live?.source === 'ecb-live',
      };
    });
  }, [globalIntel]);

  // Visual DSCR meter position (0.0x to 2.2x clamped)
  const dscrMeterPct = Math.max(
    2,
    Math.min(98, Math.round((Number(activeMetrics.dscrX100) / 220) * 100))
  );

  function markOnboarded(nextRole?: CommercialRole) {
    try {
      window.localStorage.setItem('lcradar_onboarded', '1');
      if (nextRole) window.localStorage.setItem('lcradar_role', nextRole);
    } catch {
      // Ignore storage errors
    }
  }

  function handleChangeRole(nextRole: CommercialRole) {
    setRole(nextRole);
    try {
      window.localStorage.setItem('lcradar_role', nextRole);
    } catch {
      // Ignore storage errors
    }
  }

  function handleStartSampleFromGuide(chosenRole: CommercialRole) {
    markOnboarded(chosenRole);
    setGuideOpen(false);
    if (chosenRole === 'banker') {
      router.push('/deal-room/demo-dhaka-textile-upas');
      return;
    }
    if (chosenRole === 'advisor') {
      router.push('/corridors');
      return;
    }
    setActiveTab('simulate');
  }

  return (
    <div className="min-h-screen bg-slate-100">
      <SiteHeader
        selectedCountry={selectedCountry}
        onSelectCountry={handleSelectCountry}
        onOpenGuide={() => setGuideOpen(true)}
        lang={lang}
        onChangeLang={(next) => {
          setLang(next);
          setAiBrief(null);
        }}
        tickerItems={tickerItems}
        tickerAsOf={
          globalIntel?.sources.openErAsOf ?? globalIntel?.sources.ecbAsOf ?? null
        }
        rightSlot={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setMemoOpen(true)}
              className="h-9 px-2.5"
            >
              <FileText className="h-3.5 w-3.5 text-[#0f766e]" />
              <span className="hidden sm:inline">{t('btnReport')}</span>
            </Button>
            <div className="relative">
              <Button
                size="sm"
                onClick={() => setShareMenuOpen((prev) => !prev)}
                className="h-9 bg-[#0f766e] px-2.5 text-white hover:bg-[#0d625c]"
              >
                {copiedUrl ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">{t('btnCopied')}</span>
                  </>
                ) : (
                  <>
                    <Share2 className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">{t('btnShare')}</span>
                  </>
                )}
              </Button>
              {shareMenuOpen && (
                <div className="absolute right-0 mt-1.5 w-60 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg z-40">
                  <button
                    type="button"
                    onClick={() => {
                      handleCopyShareLink();
                      setShareMenuOpen(false);
                    }}
                    className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-semibold text-slate-800 hover:bg-slate-50"
                  >
                    <Copy className="h-3.5 w-3.5 text-[#0f766e]" />
                    Copy Scenario Link
                  </button>
                  <Link
                    href="/deal-room/demo-dhaka-textile-upas"
                    onClick={() => setShareMenuOpen(false)}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-semibold text-slate-800 hover:bg-slate-50"
                  >
                    <ShieldCheck className="h-3.5 w-3.5 text-[#0f766e]" />
                    Open Live RLS Deal Room Demo
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setShareMenuOpen(false);
                      handleMintDealRoom();
                    }}
                    className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-semibold text-slate-800 hover:bg-emerald-50"
                  >
                    <Lock className="h-3.5 w-3.5 text-[#0f766e]" />
                    Mint 24h Banker Deal Room
                  </button>
                </div>
              )}
            </div>
          </>
        }
      />

      {/* Slim Non-Sticky 4-KPI Bar (Reclaims full screen height while scrolling) */}
      <MetricsPanel
        country={country}
        preset={preset}
        result={result}
        hasLevers={hasLevers}
        chokepoint={chokepoint}
        lang={lang}
      />

      <main
        id="simulator-workspace"
        className="no-print mx-auto max-w-7xl space-y-5 px-4 pt-6 pb-4 sm:px-6 lg:px-8"
      >
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
              {t('workspaceSectionTitle')}
            </h1>
            <p className="mt-0.5 text-sm text-slate-600">
              {t('workspaceSectionSub')}
            </p>
          </div>
          <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 font-mono text-xs font-semibold text-[#0f766e]">
            18 Hubs · BigInt Exact
          </span>
        </div>

        {/* Clean Refined 3-Step Workflow Stepper */}
        <div
          role="tablist"
          aria-label="Simulator workflow steps"
          className="flex flex-col items-stretch gap-1.5 rounded-xl border border-slate-400 bg-white p-1.5 shadow-sm md:flex-row md:items-center"
        >
          <button
            role="tab"
            type="button"
            aria-selected={activeTab === 'simulate'}
            onClick={() => setActiveTab('simulate')}
            className={cn(
              'flex min-h-[48px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-extrabold transition-colors',
              activeTab === 'simulate'
                ? 'bg-[#0f766e] text-white'
                : 'bg-slate-100 text-slate-800 hover:bg-slate-200'
            )}
          >
            <span
              className={cn(
                'flex h-6 w-6 items-center justify-center rounded-full text-xs font-extrabold',
                activeTab === 'simulate'
                  ? 'bg-white text-[#0f766e]'
                  : 'bg-slate-900 text-white'
              )}
            >
              1
            </span>
            <Globe2 className="h-4 w-4" />
            {t('step1Title')}
          </button>

          <ChevronRight className="hidden h-5 w-5 shrink-0 text-slate-400 md:block" aria-hidden="true" />

          <button
            role="tab"
            type="button"
            aria-selected={activeTab === 'cash'}
            onClick={() => setActiveTab('cash')}
            className={cn(
              'flex min-h-[48px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-extrabold transition-colors',
              activeTab === 'cash'
                ? 'bg-[#0f766e] text-white'
                : 'bg-slate-100 text-slate-800 hover:bg-slate-200'
            )}
          >
            <span
              className={cn(
                'flex h-6 w-6 items-center justify-center rounded-full text-xs font-extrabold',
                activeTab === 'cash'
                  ? 'bg-white text-[#0f766e]'
                  : 'bg-slate-900 text-white'
              )}
            >
              2
            </span>
            <BarChart3 className="h-4 w-4" />
            {t('step2Title')}
          </button>

          <ChevronRight className="hidden h-5 w-5 shrink-0 text-slate-400 md:block" aria-hidden="true" />

          <button
            role="tab"
            type="button"
            aria-selected={activeTab === 'recovery'}
            onClick={() => setActiveTab('recovery')}
            className={cn(
              'flex min-h-[48px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-extrabold transition-colors',
              activeTab === 'recovery'
                ? 'bg-[#0f766e] text-white'
                : 'bg-slate-100 text-slate-800 hover:bg-slate-200'
            )}
          >
            <span
              className={cn(
                'flex h-6 w-6 items-center justify-center rounded-full text-xs font-extrabold',
                activeTab === 'recovery'
                  ? 'bg-white text-[#0f766e]'
                  : 'bg-slate-900 text-white'
              )}
            >
              3
            </span>
            <Wrench className="h-4 w-4" />
            {t('step3Title')}
          </button>
        </div>

        {/* Step 1: Side-by-Side Split Workbench (Controls prioritized above map on mobile) */}
        {activeTab === 'simulate' && (
          <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="order-2 lg:order-1 lg:col-span-7">
              <CountryRiskAtlas
                selectedCountry={selectedCountry}
                onSelectCountry={handleSelectCountry}
                chokepoint={chokepoint}
                onSelectChokepoint={handleSelectChokepoint}
                globalIntel={globalIntel}
              />
            </div>

            <Card className="order-1 flex flex-col justify-between overflow-hidden border border-slate-400 p-0 shadow-sm lg:order-2 lg:col-span-5">
              <div className="flex items-center justify-between gap-2 border-b border-slate-300 bg-slate-100 px-5 py-3.5">
                <div className="flex items-center gap-2">
                  <SlidersHorizontal className="h-4 w-4 text-[#0f766e]" />
                  <h2 className="text-sm font-bold text-slate-900">
                    {t('simulatorHeading')}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setAiBrief(null);
                    setShock({
                      fxDepreciationBps: 0,
                      freightSurgeBps: 0,
                      localRateShiftBps: 0,
                      lcTenorDays: preset.defaultTenorDays,
                    });
                  }}
                  className="cursor-pointer rounded-md border border-slate-400 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 hover:border-[#0f766e] hover:text-[#0f766e]"
                >
                  Reset
                </button>
              </div>

              <div className="flex-1 p-5">
                {/* Clean Shipment Selector + 2 Primary Actions */}
                <div className="space-y-2.5 rounded-xl border border-slate-300 bg-slate-50 p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-extrabold uppercase tracking-wide text-slate-700">
                      Shipment / Hub
                    </span>
                    {customOverrides && (
                      <span className="rounded bg-[#1d4ed8] px-2 py-0.5 text-[10px] font-bold text-white">
                        {t('customLcBadge')}
                      </span>
                    )}
                    {scannedBadge && !customOverrides && (
                      <span className="rounded bg-blue-100 px-2 py-0.5 text-[10px] font-bold text-[#1d4ed8]">
                        MT700 Loaded
                      </span>
                    )}
                  </div>
                  <select
                    aria-label="Choose LC shipment hub"
                    value={preset.countryCode}
                    onChange={(e) => handleSelectCountry(e.target.value as CountryCode)}
                    className="h-9 w-full cursor-pointer rounded-lg border border-slate-400 bg-white px-2.5 text-xs font-semibold text-slate-900 focus:border-[#0f766e] focus:outline-none"
                  >
                    {ALL_HUB_PRESETS.map((p) => (
                      <option key={p.id} value={p.countryCode}>
                        {p.title} ({p.subtitle})
                      </option>
                    ))}
                  </select>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setCustomDrawerOpen(true)}
                      className="inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-[#1d4ed8] px-3 text-xs font-extrabold text-white transition-colors hover:bg-[#1e40af]"
                    >
                      <SlidersHorizontal className="h-3.5 w-3.5" />
                      {t('btnEditMyLc')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setScannerOpen(true)}
                      className="inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-[#0f766e] px-3 text-xs font-extrabold text-white transition-colors hover:bg-[#0d625c]"
                    >
                      <FileScan className="h-3.5 w-3.5" />
                      {t('scanMt700')}
                    </button>
                  </div>
                </div>

                {/* Crisis Replay Presets */}
                <div className="mt-3">
                  <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    {lang === 'bn' ? 'ক্রাইসিস রিপ্লে (১-ক্লিক)' : 'Crisis Replay'}
                  </p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {CRISIS_SCENARIOS.map((sc) => {
                      const active = matchedCrisis?.id === sc.id;
                      return (
                        <button
                          key={sc.id}
                          type="button"
                          title={sc.summary}
                          onClick={() => {
                            setAiBrief(null);
                            setShock((prev) => ({
                              ...prev,
                              fxDepreciationBps: sc.fxDepreciationBps,
                              freightSurgeBps: sc.freightSurgeBps,
                              localRateShiftBps: sc.localRateShiftBps,
                            }));
                          }}
                          className={cn(
                            'min-h-[44px] cursor-pointer rounded-md border px-2.5 py-1.5 text-left transition-colors',
                            active
                              ? 'border-[#0f766e] bg-emerald-50 text-[#0f766e] ring-1 ring-[#0f766e]/35'
                              : 'border-slate-300 bg-white text-slate-900 hover:border-[#0f766e]'
                          )}
                        >
                          <span className="block text-[11px] font-bold">
                            {lang === 'bn' ? sc.bnLabel : sc.label}
                          </span>
                          <span className="block truncate font-mono text-[10px] text-slate-500 tabular-nums">
                            FX +{(sc.fxDepreciationBps / 100).toFixed(0)}% · Frt +
                            {(sc.freightSurgeBps / 100).toFixed(0)}%
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Sliders */}
                <div className="mt-4 space-y-4">
                  <div>
                    <div className="mb-1 flex items-center justify-between text-xs sm:text-sm">
                      <span className="font-semibold text-slate-900">
                        USD Exchange Rate Jump
                      </span>
                      <span className="font-mono font-bold text-[#0f766e] tabular-nums">
                        +{(shock.fxDepreciationBps / 100).toFixed(1)}%
                      </span>
                    </div>
                    <Slider
                      min={0}
                      max={2500}
                      step={50}
                      value={[shock.fxDepreciationBps]}
                      onValueChange={(vals) => {
                        setAiBrief(null);
                        setShock((prev) => ({
                          ...prev,
                          fxDepreciationBps: vals[0] ?? prev.fxDepreciationBps,
                        }));
                      }}
                      aria-label="FX Depreciation"
                    />
                  </div>

                  <div>
                    <div className="mb-1 flex items-center justify-between text-xs sm:text-sm">
                      <span className="font-semibold text-slate-900">
                        Ocean Freight Surge
                      </span>
                      <span className="font-mono font-bold text-[#0f766e] tabular-nums">
                        +{(shock.freightSurgeBps / 100).toFixed(0)}%
                      </span>
                    </div>
                    <Slider
                      min={0}
                      max={8000}
                      step={250}
                      value={[shock.freightSurgeBps]}
                      onValueChange={(vals) => {
                        setAiBrief(null);
                        setShock((prev) => ({
                          ...prev,
                          freightSurgeBps: vals[0] ?? prev.freightSurgeBps,
                        }));
                      }}
                      aria-label="Maritime Freight Surge"
                    />
                  </div>

                  <div>
                    <div className="mb-1 flex items-center justify-between text-xs sm:text-sm">
                      <span className="font-semibold text-slate-900">
                        Local Borrowing Rate Shift
                      </span>
                      <span className="font-mono font-bold text-[#0f766e] tabular-nums">
                        +{shock.localRateShiftBps} bps
                      </span>
                    </div>
                    <Slider
                      min={0}
                      max={600}
                      step={25}
                      value={[shock.localRateShiftBps]}
                      onValueChange={(vals) => {
                        setAiBrief(null);
                        setShock((prev) => ({
                          ...prev,
                          localRateShiftBps: vals[0] ?? prev.localRateShiftBps,
                        }));
                      }}
                      aria-label="Local Borrowing Rate Shift"
                    />
                  </div>

                  <div>
                    <p className="mb-2 text-xs font-semibold text-slate-900 sm:text-sm">
                      LC Payment Term (Tenor)
                    </p>
                    <div className="grid grid-cols-4 gap-2">
                      {TENOR_OPTIONS.map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => {
                            setAiBrief(null);
                            setShock((prev) => ({ ...prev, lcTenorDays: t }));
                          }}
                          className={cn(
                            'min-h-[44px] cursor-pointer rounded-lg border font-mono text-xs font-bold transition-colors',
                            shock.lcTenorDays === t
                              ? 'border-[#0f766e] bg-[#0f766e] text-white'
                              : 'border-slate-300 bg-white text-slate-900 hover:border-[#0f766e] hover:text-[#0f766e]'
                          )}
                        >
                          {t}d
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* DSCR Covenant Health Gauge + 1-Click Auto-Solver */}
              <div className="mx-5 mt-4 rounded-xl border border-slate-300 bg-slate-50 p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-bold uppercase tracking-wide text-slate-800">
                    Live DSCR Health Meter
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-slate-900 tabular-nums">
                      {formatScaled(activeMetrics.dscrX100, 2)}x
                    </span>
                    <button
                      type="button"
                      onClick={handleAutoSolve}
                      className={`inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-bold transition-colors ${
                        activeMetrics.covenantStatus !== 'SAFE'
                          ? 'bg-[#0f766e] text-white hover:bg-[#0d625c]'
                          : 'border border-slate-200 bg-white text-[#0f766e] hover:border-[#0f766e]'
                      }`}
                    >
                      <Wand2 className="h-3 w-3" />
                      Auto-Fix
                    </button>
                  </div>
                </div>
                <div className="relative mt-2 flex h-2.5 w-full overflow-hidden rounded-full">
                  <div className="w-[45%] bg-red-600/80" />
                  <div className="w-[12%] bg-[#1d4ed8]" />
                  <div className="flex-1 bg-[#0f766e]" />
                  <div
                    className="absolute top-[-3px] h-[16px] w-1.5 -translate-x-1/2 rounded-full border border-white bg-slate-900 transition-all duration-200"
                    style={{ left: `${dscrMeterPct}%` }}
                  />
                </div>
                <div className="mt-1.5 flex justify-between font-mono text-[10px] font-semibold text-slate-500">
                  <span>0.0x BREACH</span>
                  <span>1.0x / 1.25x</span>
                  <span>2.2x+ SAFE</span>
                </div>
                {autoSolveNote && (
                  <p className="mt-2 rounded bg-emerald-50 px-2 py-1 font-mono text-[10px] font-bold text-[#0f766e]">
                    {autoSolveNote}
                  </p>
                )}
              </div>

              <div className="mt-4 flex items-center justify-between gap-2 px-5 pb-5">
                <button
                  type="button"
                  onClick={() => setCompareOpen(true)}
                  className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-400 bg-white px-3.5 text-xs font-bold text-slate-900 hover:border-slate-600 hover:bg-slate-50"
                >
                  <ArrowLeftRight className="h-3.5 w-3.5" />
                  {t('btnCompareScenarios')}
                </button>
                <Button
                  size="sm"
                  className="h-10 bg-[#0f766e] px-4 text-xs font-extrabold text-white hover:bg-[#0d625c]"
                  onClick={() => setActiveTab('cash')}
                >
                  Next: {t('step2Title')}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            </Card>
          </div>

          <CompoundShockAnatomyBar
            country={country}
            result={result}
            shock={shock}
          />

          <SignatureProofTiles
            shock={shock}
            onOpenScanner={() => setScannerOpen(true)}
          />
          </div>
        )}

        {/* Step 2: Zero-Baseline Waterfall & Interactive 5x5 Frontier + Chokepoint Comparison */}
        {activeTab === 'cash' && (
          <div className="space-y-4">
            <ChokepointComparison
              country={country}
              preset={preset}
              shock={shock}
              levers={levers}
              activeChokepoint={chokepoint}
              onSelectChokepoint={handleSelectChokepoint}
            />
            <WaterfallAndFrontier
              country={country}
              activeMetrics={activeMetrics}
              safeFrontier={result.safeFrontier}
              activeFxBps={shock.fxDepreciationBps}
              activeFreightBps={shock.freightSurgeBps}
              onSelectCell={(fxBps, frtBps) => {
                setAiBrief(null);
                setShock((prev) => ({
                  ...prev,
                  fxDepreciationBps: fxBps,
                  freightSurgeBps: frtBps,
                }));
              }}
            />
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-5 py-3.5">
              <Button
                variant="secondary"
                size="sm"
                className="min-h-[40px]"
                onClick={() => setActiveTab('simulate')}
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back: Corridor &amp; Shocks
              </Button>
              <Link
                href="/portfolio"
                className="text-xs font-semibold text-[#0f766e] hover:underline"
              >
                Stress-test 4 overlapping LCs in Portfolio Radar →
              </Link>
              <Button
                size="sm"
                className="min-h-[40px] bg-[#0f766e] text-white hover:bg-[#0d625c]"
                onClick={() => setActiveTab('recovery')}
              >
                Next: Recovery &amp; Brief
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        )}

        {/* Step 3: Recovery Solver + Segmented Action Plan (CFO Brief / SWIFT MT707 / Audit Ledger) */}
        {activeTab === 'recovery' && (
          <div className="space-y-4">
            <Card className="border-slate-200 p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3.5">
                <div className="flex items-center gap-2">
                  <Wrench className="h-4 w-4 text-[#0f766e]" />
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      Recovery Solver
                    </h3>
                    <p className="text-xs text-slate-600">
                      Combine pricing, cash reserve, and tenor levers live.
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {result.covenantRecovered && (
                    <Badge variant="safe" className="text-xs">
                      Recovered: {result.shocked.covenantStatus} to SAFE
                    </Badge>
                  )}
                  <Button
                    size="sm"
                    disabled={mintingRoom}
                    onClick={handleMintDealRoom}
                    className="min-h-[40px] bg-slate-900 text-white hover:bg-slate-800"
                  >
                    {mintingRoom ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Lock className="h-3.5 w-3.5" />
                    )}
                    Mint 24h Banker Deal Room
                  </Button>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
                {/* Price Pass-Through */}
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <div className="mb-3 flex items-center justify-between text-sm">
                    <span className="font-bold text-slate-900">
                      Price Pass-Through
                    </span>
                    <span className="font-mono font-bold text-[#0f766e] tabular-nums">
                      +{(levers.pricePassThroughBps / 100).toFixed(0)}%
                    </span>
                  </div>
                  <Slider
                    min={0}
                    max={1500}
                    step={100}
                    value={[levers.pricePassThroughBps]}
                    onValueChange={(vals) => {
                      setAiBrief(null);
                      setLevers((prev) => ({
                        ...prev,
                        pricePassThroughBps: vals[0] ?? prev.pricePassThroughBps,
                      }));
                    }}
                    aria-label="Domestic Price Pass-Through"
                  />
                  <p className="mt-3 text-xs text-slate-600">
                    Raise domestic selling prices gradually to defend batch margin.
                  </p>
                </div>

                {/* Cash Buffer Reserve Stepper */}
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-sm font-bold text-slate-900">
                    Cash Buffer Reserve
                  </p>
                  <div className="mt-3 grid grid-cols-2 gap-1.5">
                    {BUFFER_PRESETS_LOCAL_MINOR.map((amt) => {
                      const active = levers.cashBufferInjectionLocalMinor === amt;
                      return (
                        <button
                          key={amt.toString()}
                          type="button"
                          onClick={() => {
                            setAiBrief(null);
                            setLevers((prev) => ({
                              ...prev,
                              cashBufferInjectionLocalMinor: amt,
                            }));
                          }}
                          className={cn(
                            'min-h-[38px] cursor-pointer rounded-md border px-2 font-mono text-[11px] font-bold tabular-nums transition-colors',
                            active
                              ? 'border-[#0f766e] bg-[#0f766e] text-white'
                              : 'border-slate-200 bg-white text-slate-800 hover:border-[#0f766e]'
                          )}
                        >
                          {amt === 0n
                            ? `+${country.currencySymbol}0`
                            : `+${formatMoneyMinor(amt, country.currencySymbol, false)}`}
                        </button>
                      );
                    })}
                  </div>
                  <div className="mt-2 flex items-center gap-1.5">
                    <input
                      type="number"
                      min={0}
                      step={50000}
                      value={customBufferInput}
                      onChange={(e) => setCustomBufferInput(e.target.value)}
                      placeholder={`Custom (${country.currencyCode})`}
                      className="h-8 flex-1 rounded-md border border-slate-200 bg-white px-2 font-mono text-[11px] text-slate-900 focus:border-[#0f766e] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const val = Math.max(0, Math.round(Number(customBufferInput) || 0));
                        setAiBrief(null);
                        setLevers((prev) => ({
                          ...prev,
                          cashBufferInjectionLocalMinor: BigInt(val) * 100n,
                        }));
                      }}
                      className="h-8 cursor-pointer rounded-md border border-slate-200 bg-white px-2.5 text-[11px] font-bold text-[#0f766e] hover:border-[#0f766e]"
                    >
                      Set
                    </button>
                  </div>
                  <p className="mt-2 text-xs text-slate-600">
                    Ring-fence liquidity before customs duty triggers.
                  </p>
                </div>

                {/* Tenor Extension */}
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-sm font-bold text-slate-900">
                    Extend LC Tenor
                  </p>
                  <div className="mt-3 grid grid-cols-3 gap-2">
                    {EXTENSION_OPTIONS.map((ext) => (
                      <button
                        key={ext}
                        type="button"
                        onClick={() => {
                          setAiBrief(null);
                          setLevers((prev) => ({
                            ...prev,
                            tenorExtensionDays: ext,
                          }));
                        }}
                        className={cn(
                          'min-h-[44px] cursor-pointer rounded-lg border font-mono text-xs font-bold transition-colors',
                          levers.tenorExtensionDays === ext
                            ? 'border-[#0f766e] bg-[#0f766e] text-white'
                            : 'border-slate-200 bg-white text-slate-900 hover:border-[#0f766e]'
                        )}
                      >
                        {ext === 0 ? 'None' : `+${ext}d`}
                      </button>
                    ))}
                  </div>
                  <p className="mt-3 text-xs text-slate-600">
                    Request UPAS rollover days to match buyer collections.
                  </p>
                </div>
              </div>
            </Card>

            {/* Segmented Action Plan Card (Zero Vertical Bloat) */}
            <Card className="border-slate-200 p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3.5">
                <div className="flex flex-wrap items-center gap-2">
                  <Sparkles className="h-4 w-4 text-[#0f766e]" />
                  <h3 className="text-base font-bold text-slate-900">
                    Action Desk &amp; Proof
                  </h3>
                  {aiBrief ? (
                    <Badge variant="safe" className="font-mono text-[10px]">
                      <ShieldCheck className="h-3 w-3" />
                      {aiBrief.source === 'BEDROCK_LIVE'
                        ? 'Live Bedrock Nova'
                        : aiBrief.source === 'BEDROCK_CACHED'
                          ? 'Bedrock Cached ($0.00)'
                          : 'Deterministic Fallback'}{' '}
                      · {aiBrief.hallucinationAudit.verifiedNumbersCount}/
                      {aiBrief.hallucinationAudit.verifiedNumbersCount +
                        aiBrief.hallucinationAudit.ungroundedNumbersCaught}{' '}
                      Verified
                    </Badge>
                  ) : (
                    <Badge variant="secondary" className="font-mono text-[10px]">
                      Deterministic Ready
                    </Badge>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={aiLoading}
                    onClick={generateLiveBrief}
                    className="min-h-[38px]"
                  >
                    {aiLoading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="h-3.5 w-3.5 text-[#0f766e]" />
                    )}
                    Generate with Bedrock Nova
                  </Button>
                  <Button
                    size="sm"
                    className="min-h-[38px] bg-[#0f766e] text-white hover:bg-[#0d625c]"
                    onClick={() => setMemoOpen(true)}
                  >
                    <FileText className="h-3.5 w-3.5" />
                    Printable Report
                  </Button>
                </div>
              </div>

              {/* Segmented Sub-Tabs */}
              <div className="mt-4 inline-flex flex-wrap rounded-lg border border-slate-200 bg-slate-50 p-1">
                {(
                  [
                    { id: 'cfo', label: lang === 'bn' ? 'CFO ব্রিফ' : 'CFO Brief (EN/বাংলা)' },
                    { id: 'mt707', label: 'SWIFT MT707 Draft' },
                    { id: 'ledger', label: 'Audit Ledger (BigInt)' },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setBriefTab(t.id)}
                    className={cn(
                      'min-h-[36px] cursor-pointer rounded-md px-3 text-xs font-bold transition-colors',
                      briefTab === t.id
                        ? 'bg-[#0f766e] text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    )}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {aiBrief?.notice && (
                <p className="mt-3 rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700">
                  {aiBrief.notice.includes('Error 002') || aiBrief.notice.includes('not allowed for this account')
                    ? lang === 'bn'
                      ? 'ডিটারমিনিস্টিক MT707 ও CFO ব্রিফ সক্রিয় আছে (লাইভ Bedrock Nova অ্যাক্সেস AWS অ্যাকাউন্ট অনুমোদনের অপেক্ষায়)।'
                      : 'Deterministic MT707 & CFO engine active (live Bedrock Nova pending AWS account unlock). Zero ungrounded numbers.'
                    : aiBrief.notice}
                </p>
              )}

              {briefTab === 'cfo' && (
                <div className="mt-4">
                  <p className="text-sm font-bold text-slate-900 sm:text-base">
                    {activeBundle.headline}
                  </p>
                  <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-3">
                    {activeBundle.bullets.map((b) => (
                      <div
                        key={b.title}
                        className="rounded-xl border border-slate-200 bg-slate-50 p-4"
                      >
                        <p className="text-sm font-bold text-slate-900">{b.title}</p>
                        <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                          {b.action}
                        </p>
                        <span className="mt-3 inline-block rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-mono text-[11px] font-bold text-[#0f766e] tabular-nums">
                          {b.metricImpact}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {briefTab === 'mt707' && (
                <div className="mt-4 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-600">
                      Bank-ready SWIFT MT707 amendment request populated strictly from verified BigInt outputs.
                    </span>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(activeBundle.mt707Draft);
                          setCopiedMt707(true);
                          setTimeout(() => setCopiedMt707(false), 1800);
                        } catch {
                          setCopiedMt707(false);
                        }
                      }}
                    >
                      {copiedMt707 ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-[#0f766e]" />
                          Copied MT707
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          Copy MT707 Draft
                        </>
                      )}
                    </Button>
                  </div>
                  <pre className="overflow-x-auto rounded-lg border border-slate-200 bg-slate-900 p-4 font-mono text-xs leading-relaxed text-emerald-200">
                    {activeBundle.mt707Draft}
                  </pre>
                </div>
              )}

              {briefTab === 'ledger' && (
                <div className="mt-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs text-slate-600">
                      4-decimal FX precision and exact BigInt formulas live strictly inside this audit proof view.
                    </span>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => setLedgerOpen(true)}
                    >
                      <Binary className="h-3.5 w-3.5 text-[#0f766e]" />
                      Expand Full Drawer
                    </Button>
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {activeMetrics.proofLedger.map((entry) => (
                      <div
                        key={entry.step}
                        className="rounded-lg border border-slate-200 bg-slate-50 p-3"
                      >
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-bold text-slate-900">
                            {entry.step}. {entry.label}
                          </span>
                          <span className="rounded bg-white px-1.5 py-0.5 font-mono text-[10px] text-slate-500">
                            {entry.unit}
                          </span>
                        </div>
                        <p className="mt-1 font-mono text-[10px] text-slate-500">
                          {entry.formula}
                        </p>
                        <p className="mt-1 font-mono text-xs font-bold text-[#0f766e] tabular-nums">
                          = {entry.rawValue}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </Card>
          </div>
        )}
      </main>

      <SiteFooter />

      <Mt700ScannerDrawer
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        lang={lang}
        onApplyExtracted={handleApplyExtracted}
      />

      <CustomLcDrawer
        open={customDrawerOpen}
        onClose={() => setCustomDrawerOpen(false)}
        country={baseCountry}
        basePreset={basePreset}
        currentOverrides={customOverrides}
        onApply={(ov) => {
          setCustomOverrides(ov);
          setAiBrief(null);
          setAutoSolveNote(null);
        }}
        onReset={() => {
          setCustomOverrides(null);
          setAiBrief(null);
          setAutoSolveNote(null);
        }}
      />

      <ScenarioCompareModal
        open={compareOpen}
        onClose={() => setCompareOpen(false)}
        countryA={country}
        presetA={preset}
        shockA={shock}
        leversA={levers}
        resultA={result}
        chokepointA={chokepoint}
      />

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
        playbook={
          aiBrief
            ? {
                ...fallbackPlaybook,
                headline: aiBrief.bundle.headline,
                bankerMemoSummary: aiBrief.bundle.bankerMemoSummary,
              }
            : fallbackPlaybook
        }
        mt707Draft={activeBundle.mt707Draft}
        globalIntel={globalIntel}
      />

      <WelcomeOnboardingModal
        open={guideOpen}
        role={role}
        onChangeRole={handleChangeRole}
        selectedCountry={selectedCountry}
        onSelectCountry={handleSelectCountry}
        onClose={() => {
          markOnboarded(role);
          setGuideOpen(false);
        }}
        onStartCustom={() => {
          markOnboarded(role);
          setGuideOpen(false);
          setCustomDrawerOpen(true);
        }}
        onStartScan={() => {
          markOnboarded(role);
          setGuideOpen(false);
          setScannerOpen(true);
        }}
        onStartSample={handleStartSampleFromGuide}
      />
    </div>
  );
}

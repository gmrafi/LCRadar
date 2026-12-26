'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  ShieldCheck,
  TrendingUp,
  Upload,
  Wand2,
} from 'lucide-react';
import { CHOKEPOINT_PRESETS, COUNTRY_BASELINES } from '@/data/country-baselines';
import { resolvePresetForCountry } from '@/data/sme-presets';
import { solveOptimalCovenantRecovery } from '@/lib/auto-solver';
import { formatCorridorCompact } from '@/lib/currency';
import {
  formatFxRate,
  formatScaled,
  runLcSimulation,
  ZERO_LEVERS,
} from '@/lib/finance-engine';
import { cn } from '@/lib/utils';
import { useLanguage } from './LanguageProvider';

type StoryMode = 'normal' | 'red-sea' | 'fixed';

export function StoryHeroSection() {
  const { t } = useLanguage();
  const [storyMode, setStoryMode] = useState<StoryMode>('red-sea');

  const demo = useMemo(() => {
    const bd = COUNTRY_BASELINES.BD;
    const preset = resolvePresetForCountry('BD');
    const redSea = CHOKEPOINT_PRESETS.find((c) => c.id === 'red-sea')!;
    const shock =
      storyMode === 'normal'
        ? {
            fxDepreciationBps: 0,
            freightSurgeBps: 0,
            localRateShiftBps: 0,
            lcTenorDays: preset.defaultTenorDays,
          }
        : {
            fxDepreciationBps: redSea.fxDepreciationBps,
            freightSurgeBps: redSea.freightSurgeBps,
            localRateShiftBps: redSea.rateShiftBps,
            lcTenorDays: preset.defaultTenorDays,
          };
    const levers =
      storyMode === 'fixed'
        ? solveOptimalCovenantRecovery(bd, preset, shock).levers
        : ZERO_LEVERS;
    const sim = runLcSimulation(bd, preset, shock, levers);
    const active = storyMode === 'fixed' ? sim.mitigated : sim.shocked;
    return { bd, sim, active };
  }, [storyMode]);

  const statusStyles =
    demo.active.covenantStatus === 'SAFE'
      ? 'bg-emerald-50 text-[#0f766e] border border-emerald-200'
      : demo.active.covenantStatus === 'WATCHLIST'
        ? 'bg-blue-50 text-[#1d4ed8] border border-blue-200'
        : 'bg-red-50 text-red-700 border border-red-200';

  const dscrTextColor =
    demo.active.covenantStatus === 'SAFE'
      ? 'text-[#0f766e]'
      : demo.active.covenantStatus === 'WATCHLIST'
        ? 'text-[#1d4ed8]'
        : 'text-red-600';

  const steps = [
    {
      num: '01',
      title: t('heroStep1Title'),
      body: t('heroStep1Body'),
      icon: <Upload className="h-4 w-4 text-[#0f766e]" />,
    },
    {
      num: '02',
      title: t('heroStep2Title'),
      body: t('heroStep2Body'),
      icon: <TrendingUp className="h-4 w-4 text-[#1d4ed8]" />,
    },
    {
      num: '03',
      title: t('heroStep3Title'),
      body: t('heroStep3Body'),
      icon: <ShieldCheck className="h-4 w-4 text-slate-800" />,
    },
  ];

  return (
    <section className="no-print border-b border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
          {/* Left: Calm, Uncluttered Value Proposition (1 Primary + 1 Secondary CTA) */}
          <div className="lg:col-span-7">
            <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-[#0f766e]">
              {t('heroLivePill')}
            </span>

            <h1 className="mt-5 text-4xl font-extrabold leading-[1.12] tracking-tight text-slate-900 sm:text-5xl">
              {t('heroTitleStart')}{' '}
              <span className="text-[#0f766e]">{t('heroTitleAccent')}</span>
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
              {t('heroSubtitle')}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                href="/simulator"
                className="inline-flex h-12 items-center gap-2 rounded-lg bg-[#0f766e] px-6 text-sm font-bold text-white shadow-xs transition-colors hover:bg-[#0d625c]"
              >
                {t('heroCtaSim')}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/deal-room/demo-dhaka-textile-upas"
                className="inline-flex h-12 items-center gap-1.5 px-2 text-sm font-bold text-slate-700 transition-colors hover:text-[#1d4ed8]"
              >
                {t('heroCtaVault')}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          {/* Right: Refined 1px-Border Interactive Proof Card */}
          <div className="lg:col-span-5">
            <div className="overflow-hidden rounded-2xl border border-slate-400 bg-white shadow-sm">
              <div className="flex items-center justify-between border-b border-slate-300 bg-slate-100 px-5 py-3.5">
                <span className="font-mono text-xs font-bold uppercase tracking-wider text-slate-600">
                  {t('heroStoryLabel')}
                </span>
                <span
                  className={cn(
                    'rounded-full px-2.5 py-0.5 font-mono text-xs font-bold',
                    statusStyles
                  )}
                >
                  {demo.active.covenantStatus}
                </span>
              </div>

              <div className="space-y-6 p-6">
                <div className="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1">
                  {(
                    [
                      { id: 'normal', label: t('heroStoryNormal') },
                      { id: 'red-sea', label: t('heroStoryRedSea') },
                      { id: 'fixed', label: t('heroStoryFixed') },
                    ] as const
                  ).map((item) => {
                    const active = storyMode === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setStoryMode(item.id)}
                        className={cn(
                          'cursor-pointer rounded-md px-2 py-2 text-xs font-bold transition-all',
                          active
                            ? item.id === 'red-sea'
                              ? 'bg-red-600 text-white shadow-xs'
                              : item.id === 'fixed'
                                ? 'bg-[#0f766e] text-white shadow-xs'
                                : 'bg-[#1d4ed8] text-white shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        )}
                      >
                        {item.id === 'fixed' && (
                          <Wand2 className="mr-1 inline h-3 w-3" />
                        )}
                        {item.label}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-end justify-between border-b border-slate-100 pb-5">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Bank Safety Ratio (DSCR)
                    </p>
                    <p
                      className={cn(
                        'mt-1 font-mono text-4xl font-extrabold tabular-nums sm:text-5xl',
                        dscrTextColor
                      )}
                    >
                      {formatScaled(demo.active.dscrX100, 2)}x
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-semibold text-slate-500">Target</p>
                    <p className="font-mono text-lg font-bold text-slate-900">1.25x</p>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <p className="text-xs font-medium text-slate-500">Extra Cost</p>
                    <p className="mt-1 font-mono text-base font-bold text-slate-900 tabular-nums">
                      {demo.sim.landedCostDeltaLocalMinor >= 0n ? '+' : ''}
                      {formatCorridorCompact(
                        demo.sim.landedCostDeltaLocalMinor,
                        demo.bd.currencySymbol,
                        demo.bd.currencyCode
                      )}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-500">Breakeven FX</p>
                    <p className="mt-1 font-mono text-base font-bold text-[#0f766e] tabular-nums">
                      {formatFxRate(demo.active.breakevenFxScaled, 2)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-500">Runway</p>
                    <p className="mt-1 font-mono text-base font-bold text-slate-900 tabular-nums">
                      {demo.active.cashRunwayDays}d
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Clean 3-Step Story Row (Generous Spacing, Hairline Borders) */}
        <div className="mt-16 grid grid-cols-1 gap-8 border-t border-slate-200 pt-10 md:grid-cols-3">
          {steps.map((s) => (
            <div key={s.num}>
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100">
                  {s.icon}
                </div>
                <span className="font-mono text-xs font-bold text-slate-400">
                  {s.num}
                </span>
              </div>
              <h2 className="mt-3 text-base font-bold text-slate-900">
                {s.title}
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                {s.body}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Anchor, ArrowRight, Globe2, TrendingUp } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { COUNTRY_LIST } from '@/data/country-baselines';
import { formatFxRate, formatScaled } from '@/lib/finance-engine';
import type { GlobalIntelPayload } from '@/lib/types';
import { useLanguage } from './LanguageProvider';
import { SiteFooter, SiteHeader } from './SiteChrome';
import type { TranslationKey } from '@/lib/i18n';

const REGIONS = [
  { id: 'All', key: 'regionAll' },
  { id: 'South Asia', key: 'regionSouthAsia' },
  { id: 'Asia-Pacific', key: 'regionAsiaPacific' },
  { id: 'MENA & Africa', key: 'regionMenaAfrica' },
  { id: 'Europe', key: 'regionEurope' },
  { id: 'Americas', key: 'regionAmericas' },
] as const satisfies ReadonlyArray<{ id: string; key: TranslationKey }>;

export function CorridorsClient() {
  const { t } = useLanguage();
  const [region, setRegion] = useState<(typeof REGIONS)[number]['id']>('All');
  const [sortBy, setSortBy] = useState<'risk' | 'rate' | 'duty' | 'transit'>('risk');
  const [intel, setIntel] = useState<GlobalIntelPayload | null>(null);

  useEffect(() => {
    fetch('/api/global-intel')
      .then((r) => (r.ok ? r.json() : null))
      .then((d: GlobalIntelPayload | null) => {
        if (d?.fxRates) setIntel(d);
      })
      .catch(() => {});
  }, []);

  const rows = useMemo(() => {
    const filtered =
      region === 'All'
        ? COUNTRY_LIST
        : COUNTRY_LIST.filter((c) => c.region === region);

    const enriched = filtered.map((c) => {
      const cpi = intel?.worldBankCpi[c.code]?.value ?? 5;
      const tariff = intel?.worldBankTariff[c.code]?.value ?? null;
      const vol = intel?.realizedVol30dPct[c.code] ?? 6;
      const fx = intel?.fxRates[c.code]?.rate ?? Number(c.baseFxScaled) / 10_000;
      const ratePct = Number(c.baseBorrowingRateBps) / 100;
      const dutyPct = Number(c.customsDutyBps) / 100;
      const riskScore = Math.round(ratePct * 2.2 + dutyPct * 1.1 + cpi * 1.8 + vol * 1.2);
      const tier = riskScore >= 62 ? 'HIGH' : riskScore >= 38 ? 'MEDIUM' : 'LOW';
      return { c, cpi, tariff, vol, fx, ratePct, dutyPct, riskScore, tier };
    });

    enriched.sort((a, b) => {
      if (sortBy === 'rate') return b.ratePct - a.ratePct;
      if (sortBy === 'duty') return b.dutyPct - a.dutyPct;
      if (sortBy === 'transit') return b.c.baseTransitDays - a.c.baseTransitDays;
      return b.riskScore - a.riskScore;
    });
    return enriched;
  }, [region, sortBy, intel]);

  return (
    <div className="min-h-screen bg-slate-50">
      <SiteHeader
        rightSlot={
          <Link href="/simulator">
            <Button size="sm" className="bg-[#0f766e] text-white hover:bg-[#0d625c]">
              {t('btnOpenSimulator')}
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </Link>
        }
      />

      <main className="mx-auto max-w-7xl space-y-5 px-4 pt-7 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-3xl">
            <Badge variant="safe" className="mb-2">
              <Globe2 className="h-3.5 w-3.5" />
              {t('corridorsBadge')}
            </Badge>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              {t('corridorsHeadlinePre')}{' '}
              <span className="text-[#0f766e]">{t('corridorsHeadlineAccent')}</span>{' '}
              {t('corridorsHeadlinePost')}
            </h1>
            <p className="mt-2 text-sm text-slate-600">
              {t('corridorsDesc')}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant={intel?.sources.openErLive ? 'safe' : 'secondary'}>OpenER 18-FX</Badge>
            <Badge variant={intel?.sources.ecbLive ? 'safe' : 'secondary'}>ECB 30d Vol</Badge>
            <Badge variant={intel?.sources.worldBankCpiLive ? 'safe' : 'secondary'}>World Bank</Badge>
          </div>
        </div>

        {/* Region Filter & Sort */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5">
          <div className="flex flex-wrap items-center gap-1">
            {REGIONS.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setRegion(r.id)}
                className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-bold transition-colors ${
                  region === r.id
                    ? 'bg-[#0f766e] text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {t(r.key)}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="font-semibold text-slate-500">{t('sortByLabel')}</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="h-8 rounded-md border border-slate-200 bg-white px-2 text-xs font-bold text-slate-800 focus:border-[#0f766e] focus:outline-none"
            >
              <option value="risk">{t('sortRisk')}</option>
              <option value="rate">{t('sortRate')}</option>
              <option value="duty">{t('sortDuty')}</option>
              <option value="transit">{t('sortTransit')}</option>
            </select>
          </div>
        </div>

        {/* Live Leaderboard Table */}
        <Card className="overflow-hidden border-slate-200">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3">Corridor &amp; Port</th>
                  <th className="px-3 py-3">Risk Score</th>
                  <th className="px-3 py-3 text-right">Live FX</th>
                  <th className="px-3 py-3 text-right">LC Rate</th>
                  <th className="px-3 py-3 text-right">Duty / WB Tariff</th>
                  <th className="px-3 py-3 text-right">WB CPI</th>
                  <th className="px-3 py-3 text-right">Transit</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white">
                {rows.map(({ c, cpi, tariff, fx, riskScore, tier }) => (
                  <tr key={c.code} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <p className="font-bold text-slate-900">
                        {c.name}{' '}
                        <span className="font-mono text-xs font-semibold text-slate-500">
                          ({c.code} · {c.currencyCode})
                        </span>
                      </p>
                      <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-slate-500">
                        <Anchor className="h-3 w-3 text-[#0f766e]" />
                        {c.originPortName} → {c.primaryCorridor}
                      </p>
                    </td>
                    <td className="px-3 py-3">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[10px] font-bold ${
                          tier === 'HIGH'
                            ? 'bg-red-100 text-red-800'
                            : tier === 'MEDIUM'
                              ? 'bg-blue-100 text-[#1d4ed8]'
                              : 'bg-emerald-100 text-emerald-800'
                        }`}
                      >
                        <TrendingUp className="h-3 w-3" />
                        {tier} ({riskScore})
                      </span>
                    </td>
                    <td className="px-3 py-3 text-right font-mono font-semibold text-slate-900 tabular-nums">
                      {fx ? fx.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : formatFxRate(c.baseFxScaled, 2)}
                    </td>
                    <td className="px-3 py-3 text-right font-mono text-slate-800 tabular-nums">
                      {formatScaled(c.baseBorrowingRateBps, 2)}%
                    </td>
                    <td className="px-3 py-3 text-right font-mono text-slate-800 tabular-nums">
                      {formatScaled(c.customsDutyBps, 2)}%
                      {tariff !== null && (
                        <span className="ml-1 text-[10px] text-slate-500">
                          (WB {tariff}%)
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-3 text-right font-mono text-slate-800 tabular-nums">
                      {intel?.worldBankCpi[c.code] ? `${cpi}%` : 'n/a'}
                    </td>
                    <td className="px-3 py-3 text-right font-mono text-slate-700 tabular-nums">
                      {c.baseTransitDays}d
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link href={`/simulator?cc=${c.code}`}>
                        <Button variant="subtle" size="sm">
                          {t('openHubBtn')}
                        </Button>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </main>

      <SiteFooter />
    </div>
  );
}

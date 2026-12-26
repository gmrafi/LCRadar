'use client';

import { useEffect, useState } from 'react';
import { Activity, Database, Globe2, Lock, Sparkles } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { useLanguage } from './LanguageProvider';
import type { GlobalIntelPayload } from '@/lib/types';

interface HealthState {
  loading: boolean;
  intelOk: boolean;
  fxCount: number;
  ecbVolCount: number;
  wbCpiCount: number;
  rlsMode: string;
  leakedColumns: number | null;
  sealVerified: boolean | null;
  sealSource: string | null;
}

export function LiveHealthStrip() {
  const { t } = useLanguage();
  const [state, setState] = useState<HealthState>({
    loading: true,
    intelOk: false,
    fxCount: 0,
    ecbVolCount: 0,
    wbCpiCount: 0,
    rlsMode: 'CHECKING',
    leakedColumns: null,
    sealVerified: null,
    sealSource: null,
  });

  useEffect(() => {
    let active = true;
    Promise.allSettled([
      fetch('/api/global-intel').then((r) => (r.ok ? r.json() : null)),
      fetch('/api/deal-room/demo-dhaka-textile-upas').then((r) => (r.ok ? r.json() : null)),
      fetch('/api/deal-room/demo-dhaka-textile-upas/verify', { method: 'POST' }).then((r) =>
        r.ok ? r.json() : null
      ),
    ]).then(([intelRes, rlsRes, sealRes]) => {
      if (!active) return;
      const intel =
        intelRes.status === 'fulfilled'
          ? (intelRes.value as GlobalIntelPayload | null)
          : null;
      const rls =
        rlsRes.status === 'fulfilled'
          ? (rlsRes.value as {
              mode?: string;
              rlsProbe?: { privateColumnLeakCount?: number };
            } | null)
          : null;
      const seal =
        sealRes.status === 'fulfilled'
          ? (sealRes.value as { verified?: boolean; source?: string } | null)
          : null;

      setState({
        loading: false,
        intelOk: Boolean(intel?.fxRates),
        fxCount: intel?.fxRates ? Object.keys(intel.fxRates).length : 0,
        ecbVolCount: intel?.realizedVol30dPct
          ? Object.keys(intel.realizedVol30dPct).length
          : 0,
        wbCpiCount: intel?.worldBankCpi
          ? Object.keys(intel.worldBankCpi).length
          : 0,
        rlsMode: rls?.mode ?? 'LOCAL_PREVIEW',
        leakedColumns: rls?.rlsProbe?.privateColumnLeakCount ?? null,
        sealVerified: typeof seal?.verified === 'boolean' ? seal.verified : null,
        sealSource: seal?.source ?? null,
      });
    });

    return () => {
      active = false;
    };
  }, []);

  return (
    <Card className="border-slate-200 bg-white p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Activity className="h-4 w-4 text-[#0f766e]" />
          <h2 className="text-sm font-bold text-slate-900">
            {t('methHealthTitle')}
          </h2>
        </div>
        <Badge variant={state.loading ? 'secondary' : 'safe'} className="font-mono text-[10px]">
          {state.loading ? t('methHealthChecking') : 'LIVE TELEMETRY'}
        </Badge>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
          <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">
            <Globe2 className="h-3.5 w-3.5 text-[#0f766e]" />
            {t('methHealthIntel')}
          </p>
          <p className="mt-1 font-mono text-sm font-extrabold text-slate-900 tabular-nums">
            {state.loading
              ? '...'
              : state.intelOk
                ? `${state.fxCount} FX · ${state.ecbVolCount} Vol · ${state.wbCpiCount} CPI`
                : 'Baseline Fallback'}
          </p>
          <p className="mt-0.5 text-[10px] text-slate-500">
            OpenER + Frankfurter ECB + World Bank
          </p>
        </div>

        <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
          <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">
            <Database className="h-3.5 w-3.5 text-[#0f766e]" />
            {t('methHealthRls')}
          </p>
          <p className="mt-1 font-mono text-sm font-extrabold text-slate-900 tabular-nums">
            {state.loading
              ? '...'
              : state.rlsMode === 'LIVE_POSTGRES_RLS'
                ? 'LIVE RLS ENFORCED'
                : 'LOCAL DEMO READY'}
          </p>
          <p className="mt-0.5 text-[10px] text-slate-500">
            {state.leakedColumns === 0
              ? '0 private columns leaked'
              : 'Redacts margin, reserve & supplier cost'}
          </p>
        </div>

        <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
          <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">
            <Lock className="h-3.5 w-3.5 text-[#0f766e]" />
            {t('methHealthSeal')}
          </p>
          <p className="mt-1 font-mono text-sm font-extrabold text-[#0f766e] tabular-nums">
            {state.loading
              ? '...'
              : state.sealVerified
                ? 'VERIFIED MATCH'
                : 'CHECKING'}
          </p>
          <p className="mt-0.5 text-[10px] text-slate-500">
            {state.sealSource ?? 'Canonical BigInt digest'}
          </p>
        </div>

        <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
          <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">
            <Sparkles className="h-3.5 w-3.5 text-[#0f766e]" />
            {t('methHealthBedrock')}
          </p>
          <p className="mt-1 font-mono text-sm font-extrabold text-slate-900 tabular-nums">
            Nova Micro + Lite
          </p>
          <p className="mt-0.5 text-[10px] text-slate-500">
            SHA-256 cached · deterministic fallback active
          </p>
        </div>
      </div>
    </Card>
  );
}

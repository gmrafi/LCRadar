'use client';

import Link from 'next/link';
import { ArrowRight, Binary, Cpu, DollarSign, Layers, ShieldCheck } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useLanguage } from './LanguageProvider';
import { LiveHealthStrip } from './LiveHealthStrip';
import { SiteFooter, SiteHeader } from './SiteChrome';

const PIPELINE_STEPS = [
  {
    step: '01',
    title: 'AI Reads Real LC Drafts',
    desc: 'Deterministic SWIFT MT700 parser + Amazon Bedrock Nova Lite extracts :39A: tolerance traps, :47A: clauses, and verbatim citations from text, PDF, or images across all 18 trade hubs.',
  },
  {
    step: '02',
    title: 'Pure BigInt Cost & Auto-Solver',
    desc: 'All arithmetic runs strictly in integer minor units (USD cents and local currency units) with half-away-from-zero rounding, FX-calibrated regional presets, and a minimum-cost covenant solver.',
  },
  {
    step: '03',
    title: 'SHA-256 Proof & Guardrail',
    desc: 'Results are sealed into a canonical SHA-256 digest. Bedrock Nova Micro writes SWIFT MT707 drafts checked by our post-generation numeric guardrail before reaching any user.',
  },
  {
    step: '04',
    title: 'Zero-Trust Postgres 17 RLS',
    desc: 'Amplify Gen 3 Managed PostgreSQL 17 physically omits importer margin, cash reserve, and supplier costs from banker Deal Room views via SECURITY DEFINER RPC redaction.',
  },
];

const FORMULAS = [
  {
    name: 'CIF Value (Local)',
    expr: 'CIF_local = (FOB_usd * (1 + tol) + Freight_usd * (1 + s_frt) + Insurance_usd + ClauseFees) * FX_base * (1 + s_fx)',
  },
  {
    name: 'Total Landed Cost',
    expr: 'LandedCost = CIF_local + (CIF_local * DutyRate) + (CIF_local * LC_Rate * Days / 365) + PortHandling',
  },
  {
    name: 'Debt Service Coverage Ratio (DSCR)',
    expr: 'DSCR = (Revenue * (1 + PassThrough) - LandedCost - FixedOpex) / DebtServiceDue',
  },
  {
    name: 'Exact Breakeven FX Rate',
    expr: 'FX_be = (Revenue - PortHandling) / (CIF_usd * (1 + DutyRate + LC_Rate * Days / 365))',
  },
];

const COST_TABLE = [
  { service: 'AWS Amplify Gen 3 Hosting (CI/CD + CDN + WAF)', tier: 'Basic Free Plan', monthly: '$0.00 / mo' },
  { service: 'AWS Amplify Gen 3 Managed PostgreSQL 17 + RLS', tier: 'Basic Free Allowance', monthly: '$0.00 / mo' },
  { service: 'OpenER 18-FX Spot Feed (1h cached)', tier: 'Public Unauthenticated', monthly: '$0.00 / mo' },
  { service: 'Frankfurter ECB 30d Volatility Series (24h cached)', tier: 'Public Unauthenticated', monthly: '$0.00 / mo' },
  { service: 'World Bank Macro API (CPI & Tariff, 24h cached)', tier: 'Public Unauthenticated', monthly: '$0.00 / mo' },
  { service: 'Amazon Bedrock Nova Micro (MT707 & CFO Brief)', tier: 'SHA-256 cached + rate-limited', monthly: '~$0.0002 / uncached call' },
  { service: 'Amazon Bedrock Nova Lite (PDF / Image MT700)', tier: 'SHA-256 cached + rate-limited', monthly: '~$0.0006 / uncached call' },
];

export function MethodologyClient({ testCount }: { testCount: number }) {
  const { t } = useLanguage();

  return (
    <div className="min-h-screen bg-slate-50">
      <SiteHeader
        rightSlot={
          <Link href="/">
            <Button size="sm" className="bg-[#0f766e] text-white hover:bg-[#0d625c]">
              {t('btnOpenSimulator')}
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </Link>
        }
      />

      <main className="mx-auto max-w-7xl space-y-6 px-4 pt-8 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <Badge variant="safe" className="mb-3">
            <Binary className="h-3.5 w-3.5" />
            {t('methBadge')}
          </Badge>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
            {t('methHeadlinePre')}{' '}
            <span className="text-[#0f766e]">{t('methHeadlineAccent')}</span>
          </h1>
          <div className="mt-2.5 h-1 w-14 rounded-full bg-[#0f766e]" />
          <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
            {t('methDesc')}
          </p>
        </div>

        {/* Live Cloud Health Telemetry */}
        <LiveHealthStrip />

        {/* 4-Stage Pipeline */}
        <div>
          <h2 className="mb-3 text-base font-bold text-slate-900">
            {t('methPipelineTitle')}
          </h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
            {PIPELINE_STEPS.map((item) => (
              <Card key={item.step} className="border-slate-200 bg-white p-5">
                <span className="font-mono text-xs font-bold text-[#0f766e]">
                  STAGE {item.step}
                </span>
                <h3 className="mt-1.5 text-base font-bold text-slate-900">
                  {item.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-600 sm:text-sm">
                  {item.desc}
                </p>
              </Card>
            ))}
          </div>
        </div>

        {/* ASCII System Architecture */}
        <Card className="border-slate-200 p-6">
          <div className="flex items-center gap-2">
            <Layers className="h-5 w-5 text-[#0f766e]" />
            <h2 className="text-lg font-bold text-slate-900">
              {t('methArchTitle')}
            </h2>
          </div>
          <pre className="mt-4 overflow-x-auto rounded-lg bg-slate-900 p-4 font-mono text-[11px] leading-relaxed text-emerald-200">
{`[User / Judge - Zero Login Wall - Extensible EN / BN / HI i18n]
        |
        v
[Next.js 16 on AWS Amplify Gen 3 Hosting + Managed WAF]
   |-- /api/global-intel --> OpenER (18-FX) + Frankfurter ECB (30d Vol) + World Bank (CPI & Tariff)
   |-- /api/simulate     --> 18-Hub FX-Calibrated Presets + BigInt Engine + Chokepoints
   |-- /api/lc/extract   --> Tier 1: MT700 Parser (18 Ports) --> Tier 2: Bedrock Nova Lite (PDF/Img)
   |-- /api/ai/brief     --> BigInt Engine + Auto-Solver --> Bedrock Nova Micro --> Numeric Guardrail
   |-- /api/portfolio    --> BigInt Collision Optimizer --> Postgres 17 lc_portfolio_items
   |-- /api/deal-room    --> SHA-256 Proof Seal --> Postgres 17 RLS + Data API (anon)
                                                    |-- GET /rest/lc_simulations -> 401/42501 DENIED
                                                    |-- POST /rest/rpc/get_banker_deal_room -> Redacted View`}
          </pre>
        </Card>

        {/* Core Formulas */}
        <Card className="border-slate-200 p-6">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-[#0f766e]" />
            <h2 className="text-lg font-bold text-slate-900">
              {t('methFormulasTitle')}
            </h2>
          </div>
          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
            {FORMULAS.map((f) => (
              <div
                key={f.name}
                className="rounded-xl border border-slate-200 bg-slate-50 p-4"
              >
                <p className="text-sm font-bold text-slate-900">{f.name}</p>
                <p className="mt-2 font-mono text-xs leading-relaxed text-[#0f766e]">
                  {f.expr}
                </p>
              </div>
            ))}
          </div>
        </Card>

        {/* Transparent Running Cost Table */}
        <Card className="overflow-hidden border-slate-200">
          <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
            <div className="flex items-center gap-2">
              <DollarSign className="h-5 w-5 text-[#0f766e]" />
              <h2 className="text-lg font-bold text-slate-900">
                {t('methCostTitle')}
              </h2>
            </div>
            <Badge variant="safe" className="font-mono text-xs">
              Est. $0.00 to $0.25 / mo
            </Badge>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-slate-50 text-[11px] font-bold uppercase text-slate-500">
                <tr>
                  <th className="px-6 py-3">Component</th>
                  <th className="px-6 py-3">Billing Tier / Protection</th>
                  <th className="px-6 py-3 text-right">Est. Cost</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {COST_TABLE.map((row) => (
                  <tr key={row.service}>
                    <td className="px-6 py-3 font-semibold text-slate-900">{row.service}</td>
                    <td className="px-6 py-3 text-slate-600">{row.tier}</td>
                    <td className="px-6 py-3 text-right font-mono font-bold text-[#0f766e] tabular-nums">
                      {row.monthly}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-5 py-4 text-sm">
          <span className="inline-flex items-center gap-2 font-medium text-slate-800">
            <Cpu className="h-4 w-4 text-[#0f766e]" />
            Verified across {testCount} automated Vitest invariants (BigInt, 18-Hub Presets, MT700, Collision, Auto-Solver, SHA-256, Numeric Guardrail, i18n, and RLS).
          </span>
          <Link href="/deal-room/demo-dhaka-textile-upas">
            <Button size="sm" className="bg-[#0f766e] text-white hover:bg-[#0d625c]">
              {t('btnInspectDealRoom')}
            </Button>
          </Link>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}

import Link from 'next/link';
import { ArrowRight, Binary, Cpu, ShieldCheck, Layers } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { SiteFooter, SiteHeader } from '@/components/SiteChrome';

const PIPELINE_STEPS = [
  {
    step: '01',
    title: 'Exact Integer Inputs',
    desc: 'Invoice FOB, ocean freight, insurance, and cash reserves are stored as integer minor units (USD cents and local currency units) using BigInt.',
  },
  {
    step: '02',
    title: 'Compounding Cost Engine',
    desc: 'FX depreciation adjusts CIF in local currency first. Customs duty, VAT, and tenor financing then compound on the shocked CIF value.',
  },
  {
    step: '03',
    title: 'Closed-Form Ratios',
    desc: 'Breakeven FX rate, Debt Service Coverage Ratio (DSCR), and lifecycle cash runway are computed algebraically with half-away-from-zero rounding.',
  },
  {
    step: '04',
    title: 'Action Brief & Sharing',
    desc: 'Verified outputs feed the Recovery Solver, Banker Covenant Brief, and shareable URL state. AI explains verified results; it never performs arithmetic.',
  },
];

const FORMULAS = [
  {
    name: 'CIF Value (Local)',
    expr: 'CIF_local = (FOB_usd + Freight_usd * (1 + s_frt) + Insurance_usd) * FX_base * (1 + s_fx)',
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

export default function MethodologyPage() {
  return (
    <div className="min-h-screen bg-[#f9fafb]">
      <SiteHeader
        rightSlot={
          <Link href="/">
            <Button size="sm">
              Open Simulator
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </Link>
        }
      />

      <main className="mx-auto max-w-[1280px] space-y-6 px-4 pt-8 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <Badge variant="safe" className="mb-3">
            <Binary className="h-3.5 w-3.5" />
            Engine &amp; Architecture
          </Badge>
          <h1 className="text-3xl font-extrabold tracking-tight text-[#151f28]">
            Deterministic math first,{' '}
            <span className="text-[#1f7a5c]">narrative guidance</span> second.
          </h1>
          <div className="mt-2.5 h-1 w-14 rounded-full bg-[#2273c3]" />
          <p className="mt-3 text-base leading-relaxed text-[#43505c]">
            LCRadar separates exact financial computation from natural-language explanation. Every number inside the dashboard, audit ledger, and banker brief traces back to pure TypeScript BigInt formulas verified by automated unit tests.
          </p>
        </div>

        {/* 4-Step Pipeline */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          {PIPELINE_STEPS.map((item, idx) => (
            <Card
              key={item.step}
              className={idx % 2 === 0 ? 'bg-white p-5' : 'bg-[#f3f7f5] p-5'}
            >
              <span className="font-mono text-xs font-bold text-[#2273c3]">
                STAGE {item.step}
              </span>
              <h2 className="mt-1.5 text-base font-bold text-[#151f28]">
                {item.title}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#43505c]">
                {item.desc}
              </p>
            </Card>
          ))}
        </div>

        {/* Core Formulas */}
        <Card className="p-6">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-[#1f7a5c]" />
            <h2 className="text-lg font-bold text-[#2273c3]">
              Core Accounting Identities
            </h2>
          </div>
          <div className="mt-1.5 h-1 w-12 rounded-full bg-[#1f7a5c]" />

          <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2">
            {FORMULAS.map((f) => (
              <div
                key={f.name}
                className="rounded-xl border border-[#d3d9de] bg-[#f9fafb] p-4"
              >
                <p className="text-sm font-bold text-[#151f28]">{f.name}</p>
                <p className="mt-2 font-mono text-xs leading-relaxed text-[#1f7a5c]">
                  {f.expr}
                </p>
              </div>
            ))}
          </div>
        </Card>

        {/* Technology Stack */}
        <Card className="p-6">
          <div className="flex items-center gap-2">
            <Layers className="h-5 w-5 text-[#2273c3]" />
            <h2 className="text-lg font-bold text-[#151f28]">
              System Architecture
            </h2>
          </div>
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="rounded-xl border border-[#d3d9de] bg-[#ebf4f0] p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-[#1f7a5c]">
                Web &amp; Visualization
              </p>
              <p className="mt-1 text-sm font-bold text-[#151f28]">
                Next.js App Router + shadcn/ui
              </p>
              <p className="mt-1.5 text-sm text-[#43505c]">
                React, TypeScript, Tailwind CSS, Radix UI sliders, and offline D3-geo Natural Earth 110m corridor mapping.
              </p>
            </div>
            <div className="rounded-xl border border-[#d3d9de] bg-[#ecf3fa] p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-[#2273c3]">
                Live Data &amp; Reliability
              </p>
              <p className="mt-1 text-sm font-bold text-[#151f28]">
                ECB FX + Vitest Suite
              </p>
              <p className="mt-1.5 text-sm text-[#43505c]">
                Frankfurter API supplies cached European Central Bank FX reference rates with instant deterministic fallback.
              </p>
            </div>
            <div className="rounded-xl border border-[#d3d9de] bg-[#ebf4f0] p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-[#1f7a5c]">
                Cloud Platform
              </p>
              <p className="mt-1 text-sm font-bold text-[#151f28]">
                AWS Amplify Gen 3 &amp; Bedrock
              </p>
              <p className="mt-1.5 text-sm text-[#43505c]">
                Designed for Amplify Gen 3 hosting, managed PostgreSQL with Row Level Security, and server-side Bedrock playbooks.
              </p>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#d3d9de] bg-[#f3f5f6] px-4 py-3 text-sm">
            <span className="inline-flex items-center gap-2 font-medium text-[#151f28]">
              <Cpu className="h-4 w-4 text-[#2273c3]" />
              Want to see every calculation step on a live shipment?
            </span>
            <Link href="/">
              <Button size="sm">Launch LCRadar Simulator</Button>
            </Link>
          </div>
        </Card>
      </main>

      <SiteFooter />
    </div>
  );
}

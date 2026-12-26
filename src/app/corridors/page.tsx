import Link from 'next/link';
import { Anchor, ArrowRight, Globe2, TrendingUp } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { SiteFooter, SiteHeader } from '@/components/SiteChrome';
import { COUNTRY_LIST } from '@/data/country-baselines';
import { formatFxRate, formatScaled } from '@/lib/finance-engine';

export default function CorridorsPage() {
  return (
    <div className="min-h-screen bg-slate-50">
      <SiteHeader
        rightSlot={
          <Link href="/">
            <Button size="sm" className="bg-[#0f766e] text-white hover:bg-[#0d625c]">
              Open Simulator
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </Link>
        }
      />

      <main className="mx-auto max-w-7xl space-y-6 px-4 pt-8 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <Badge variant="safe" className="mb-3">
            <Globe2 className="h-3.5 w-3.5" />
            Regional Coverage
          </Badge>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
            Why trade finance behaves{' '}
            <span className="text-[#0f766e]">differently</span> in each corridor.
          </h1>
          <div className="mt-2.5 h-1 w-14 rounded-full bg-[#0f766e]" />
          <p className="mt-3 text-base leading-relaxed text-slate-600">
            The underlying LC accounting rules stay constant, while currency regimes, customs duties, and local borrowing rates vary sharply across ports. Compare all 9 corridors below and launch any market straight into the simulator.
          </p>
        </div>

        {/* Comparison Table */}
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#d3d9de] bg-[#f3f5f6] text-xs font-bold uppercase tracking-wide text-[#5c6773]">
                <tr>
                  <th className="px-5 py-3.5">Corridor</th>
                  <th className="px-4 py-3.5">Currency</th>
                  <th className="px-4 py-3.5 text-right">Base FX</th>
                  <th className="px-4 py-3.5 text-right">LC Rate</th>
                  <th className="px-4 py-3.5 text-right">Duty &amp; VAT</th>
                  <th className="px-4 py-3.5">90d Volatility</th>
                  <th className="px-4 py-3.5">Primary Port</th>
                  <th className="px-5 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#d3d9de] bg-white">
                {COUNTRY_LIST.map((c) => (
                  <tr
                    key={c.code}
                    className="transition-colors hover:bg-[#f9fafb]"
                  >
                    <td className="px-5 py-4 font-bold text-[#151f28]">
                      {c.name}{' '}
                      <span className="ml-1 font-mono text-xs font-semibold text-[#5c6773]">
                        ({c.code})
                      </span>
                    </td>
                    <td className="px-4 py-4 font-mono text-xs font-bold text-[#0f766e]">
                      {c.currencyCode}
                    </td>
                    <td className="px-4 py-4 text-right font-mono font-semibold text-[#151f28] tabular-nums">
                      {formatFxRate(c.baseFxScaled, 2)}
                    </td>
                    <td className="px-4 py-4 text-right font-mono font-semibold text-[#151f28] tabular-nums">
                      {formatScaled(c.baseBorrowingRateBps, 2)}%
                    </td>
                    <td className="px-4 py-4 text-right font-mono font-semibold text-[#151f28] tabular-nums">
                      {formatScaled(c.customsDutyBps, 2)}%
                    </td>
                    <td className="px-4 py-4 text-xs font-medium text-[#43505c]">
                      <span className="inline-flex items-center gap-1">
                        <TrendingUp className="h-3.5 w-3.5 text-[#0f766e]" />
                        {c.fxVolatilityBand}
                      </span>
                    </td>
                    <td className="px-4 py-4 text-xs text-slate-600">
                      <span className="inline-flex items-center gap-1">
                        <Anchor className="h-3.5 w-3.5 text-[#0f766e]" />
                        {c.primaryCorridor}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <Link href={`/?cc=${c.code}`}>
                        <Button variant="subtle" size="sm">
                          Simulate
                        </Button>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        {/* Three Archetypes */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <Card className="border-slate-200 bg-emerald-50/40 p-5">
            <p className="text-xs font-bold uppercase tracking-wide text-[#0f766e]">
              FX &amp; Duty Compounding
            </p>
            <h2 className="mt-1 text-base font-bold text-[#151f28]">
              Bangladesh, India, Vietnam
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#43505c]">
              Higher import duties are assessed on CIF value at clearance, so exchange rate and freight jumps multiply together into landed cost.
            </p>
          </Card>

          <Card className="border-slate-200 bg-slate-50 p-5">
            <p className="text-xs font-bold uppercase tracking-wide text-slate-700">
              Freight &amp; Margin Hubs
            </p>
            <h2 className="mt-1 text-base font-bold text-slate-900">
              Singapore, South Korea, Germany
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Lower funding costs and tighter currency bands shift the primary threat toward maritime routing shocks and thin operating margins.
            </p>
          </Card>

          <Card className="border-slate-200 bg-emerald-50/40 p-5">
            <p className="text-xs font-bold uppercase tracking-wide text-[#0f766e]">
              Pegged &amp; Carry Profiles
            </p>
            <h2 className="mt-1 text-base font-bold text-[#151f28]">
              UAE, Japan, Thailand
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#43505c]">
              Compare a USD-pegged transshipment hub (UAE) directly against ultra-low rate USD/JPY volatility (Japan) and mid-range ASEAN terms (Thailand).
            </p>
          </Card>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}

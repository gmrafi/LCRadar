import { NextResponse } from 'next/server';
import { COUNTRY_BASELINES } from '@/data/country-baselines';
import { formatFxRate } from '@/lib/finance-engine';
import type { CountryCode } from '@/lib/types';

export const revalidate = 3600; // Cache ECB rates for 1 hour

const FRANKFURTER_SUPPORTED: CountryCode[] = ['IN', 'SG', 'TH', 'KR', 'JP', 'DE'];

export async function GET() {
  const rates: Record<string, { rate: string; source: 'ecb-live' | 'baseline' }> = {};

  for (const [code, country] of Object.entries(COUNTRY_BASELINES)) {
    rates[code] = {
      rate: formatFxRate(country.baseFxScaled, 4),
      source: 'baseline',
    };
  }

  try {
    const symbols = FRANKFURTER_SUPPORTED.map(
      (code) => COUNTRY_BASELINES[code].currencyCode
    ).join(',');
    const res = await fetch(
      `https://api.frankfurter.app/latest?from=USD&to=${symbols}`,
      { next: { revalidate: 3600 }, signal: AbortSignal.timeout(3500) }
    );

    if (res.ok) {
      const data = (await res.json()) as {
        date?: string;
        rates?: Record<string, number>;
      };
      if (data.rates) {
        for (const code of FRANKFURTER_SUPPORTED) {
          const ccy = COUNTRY_BASELINES[code].currencyCode;
          const live = data.rates[ccy];
          if (typeof live === 'number' && Number.isFinite(live) && live > 0) {
            rates[code] = {
              rate: live.toFixed(4),
              source: 'ecb-live',
            };
          }
        }
        return NextResponse.json({
          source: 'ecb-live',
          asOf: data.date ?? null,
          rates,
        });
      }
    }
  } catch {
    // Clean fallback to deterministic baseline values below
  }

  return NextResponse.json({
    source: 'baseline',
    asOf: null,
    rates,
  });
}

import { COUNTRY_LIST } from '@/data/country-baselines';
import type { GlobalIntelPayload } from '@/lib/types';

export const revalidate = 3600; // Cache multi-source global feeds for 1 hour

interface OpenErResponse {
  result?: string;
  time_last_update_utc?: string;
  rates?: Record<string, number>;
}

interface FrankfurterLatest {
  date?: string;
  rates?: Record<string, number>;
}

interface FrankfurterSeries {
  rates?: Record<string, Record<string, number>>;
}

interface WorldBankRow {
  countryiso3code?: string;
  value?: number | null;
  date?: string;
}

function computeRealizedVolPct(series: number[]): number | null {
  if (series.length < 3) return null;
  const mean = series.reduce((a, b) => a + b, 0) / series.length;
  if (mean <= 0) return null;
  const variance =
    series.reduce((sum, v) => sum + (v - mean) ** 2, 0) / series.length;
  // Approximate annualized volatility scaled from range/dispersion percentage
  const cvPct = (Math.sqrt(variance) / mean) * 100;
  return Number((cvPct * Math.sqrt(12)).toFixed(2));
}

/**
 * Multi-source unauthenticated global trade-finance intelligence aggregator:
 * 1. Open Exchange Rates (open.er-api.com): Live USD spot rates for ALL 18 currencies.
 * 2. Frankfurter ECB API: Cross-verification & realized 30d historical FX volatility.
 * 3. World Bank Open Data API: Official CPI Inflation (FP.CPI.TOTL.ZG) & Weighted Tariff Rate (TM.TAX.MRCH.WM.AR.ZS).
 *
 * Gracefully degrades per source so no upstream outage can ever cause a 500 error.
 */
export async function GET() {
  const iso3List = COUNTRY_LIST.map((c) => c.iso3).join(';');
  const startDate = new Date(Date.now() - 35 * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);
  const ecbSymbols = 'EUR,INR,SGD,THB,KRW,JPY,BRL,MXN,ZAR,TRY';

  const [openErRes, ecbLatestRes, ecbHistRes, wbCpiRes, wbTariffRes] =
    await Promise.allSettled([
      fetch('https://open.er-api.com/v6/latest/USD', {
        next: { revalidate: 3600 },
        signal: AbortSignal.timeout(6000),
      }),
      fetch(`https://api.frankfurter.app/latest?from=USD&to=${ecbSymbols}`, {
        next: { revalidate: 3600 },
        signal: AbortSignal.timeout(6000),
      }),
      fetch(
        `https://api.frankfurter.app/${startDate}..?from=USD&to=${ecbSymbols}`,
        {
          next: { revalidate: 3600 },
          signal: AbortSignal.timeout(6000),
        }
      ),
      fetch(
        `https://api.worldbank.org/v2/country/${iso3List}/indicator/FP.CPI.TOTL.ZG?format=json&mrnev=1&per_page=50`,
        {
          next: { revalidate: 86400 },
          signal: AbortSignal.timeout(8000),
        }
      ),
      fetch(
        `https://api.worldbank.org/v2/country/${iso3List}/indicator/TM.TAX.MRCH.WM.AR.ZS?format=json&mrnev=1&per_page=50`,
        {
          next: { revalidate: 86400 },
          signal: AbortSignal.timeout(8000),
        }
      ),
    ]);

  let openErLive = false;
  let openErAsOf: string | null = null;
  let openErRates: Record<string, number> = {};
  if (openErRes.status === 'fulfilled' && openErRes.value.ok) {
    try {
      const json = (await openErRes.value.json()) as OpenErResponse;
      if (json.result === 'success' && json.rates) {
        openErLive = true;
        openErAsOf = json.time_last_update_utc?.slice(5, 16) ?? null;
        openErRates = json.rates;
      }
    } catch {
      // Fallback safely
    }
  }

  let ecbLive = false;
  let ecbAsOf: string | null = null;
  let ecbRates: Record<string, number> = {};
  if (ecbLatestRes.status === 'fulfilled' && ecbLatestRes.value.ok) {
    try {
      const json = (await ecbLatestRes.value.json()) as FrankfurterLatest;
      if (json.rates) {
        ecbLive = true;
        ecbAsOf = json.date ?? null;
        ecbRates = json.rates;
      }
    } catch {
      // Fallback safely
    }
  }

  const realizedVol30dPct: Record<string, number> = {};
  if (ecbHistRes.status === 'fulfilled' && ecbHistRes.value.ok) {
    try {
      const json = (await ecbHistRes.value.json()) as FrankfurterSeries;
      if (json.rates) {
        const dateKeys = Object.keys(json.rates).sort();
        for (const c of COUNTRY_LIST) {
          const vals = dateKeys
            .map((d) => json.rates?.[d]?.[c.currencyCode])
            .filter((v): v is number => typeof v === 'number' && v > 0);
          const vol = computeRealizedVolPct(vals);
          if (vol !== null) {
            realizedVol30dPct[c.code] = vol;
          }
        }
      }
    } catch {
      // Non-fatal
    }
  }

  const worldBankCpi: Record<string, { value: number; year: string }> = {};
  let worldBankCpiLive = false;
  if (wbCpiRes.status === 'fulfilled' && wbCpiRes.value.ok) {
    try {
      const json = (await wbCpiRes.value.json()) as [unknown, WorldBankRow[]];
      const rows = Array.isArray(json?.[1]) ? json[1] : [];
      for (const row of rows) {
        if (row.countryiso3code && typeof row.value === 'number' && row.date) {
          const c = COUNTRY_LIST.find((x) => x.iso3 === row.countryiso3code);
          if (c) {
            worldBankCpi[c.code] = {
              value: Number(row.value.toFixed(2)),
              year: row.date,
            };
          }
        }
      }
      worldBankCpiLive = Object.keys(worldBankCpi).length > 0;
    } catch {
      // Non-fatal
    }
  }

  const worldBankTariff: Record<string, { value: number; year: string }> = {};
  let worldBankTariffLive = false;
  if (wbTariffRes.status === 'fulfilled' && wbTariffRes.value.ok) {
    try {
      const json = (await wbTariffRes.value.json()) as [unknown, WorldBankRow[]];
      const rows = Array.isArray(json?.[1]) ? json[1] : [];
      for (const row of rows) {
        if (row.countryiso3code && typeof row.value === 'number' && row.date) {
          const c = COUNTRY_LIST.find((x) => x.iso3 === row.countryiso3code);
          if (c) {
            worldBankTariff[c.code] = {
              value: Number(row.value.toFixed(2)),
              year: row.date,
            };
          }
        }
      }
      worldBankTariffLive = Object.keys(worldBankTariff).length > 0;
    } catch {
      // Non-fatal
    }
  }

  const fxRates: GlobalIntelPayload['fxRates'] = {};
  for (const c of COUNTRY_LIST) {
    const erVal = openErRates[c.currencyCode];
    const ecbVal = ecbRates[c.currencyCode];
    if (typeof erVal === 'number' && Number.isFinite(erVal)) {
      fxRates[c.code] = { rate: erVal, source: 'open-er-live' };
    } else if (typeof ecbVal === 'number' && Number.isFinite(ecbVal)) {
      fxRates[c.code] = { rate: ecbVal, source: 'ecb-live' };
    } else {
      fxRates[c.code] = {
        rate: Number(c.baseFxScaled) / 10_000,
        source: 'baseline',
      };
    }
  }

  const payload: GlobalIntelPayload = {
    updatedAt: new Date().toISOString(),
    sources: {
      openErLive,
      openErAsOf,
      ecbLive,
      ecbAsOf,
      worldBankCpiLive,
      worldBankTariffLive,
    },
    fxRates,
    realizedVol30dPct,
    worldBankCpi,
    worldBankTariff,
  };

  return Response.json(payload);
}

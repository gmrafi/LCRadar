import { NextResponse } from 'next/server';
import { COUNTRY_BASELINES } from '@/data/country-baselines';
import { resolvePresetForCountry } from '@/data/sme-presets';
import { formatScaled, runLcSimulation } from '@/lib/finance-engine';
import { buildDeterministicPlaybook } from '@/lib/playbook-fallback';
import type { CountryCode, LcTenorDays } from '@/lib/types';

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      presetId?: string;
      countryCode?: CountryCode;
      fxDepreciationBps?: number;
      freightSurgeBps?: number;
      localRateShiftBps?: number;
      lcTenorDays?: LcTenorDays;
      pricePassThroughBps?: number;
      cashBufferInjectionLocalMinor?: string;
      tenorExtensionDays?: 0 | 30 | 60;
    };

    const targetCode = (body.countryCode ?? 'BD') as CountryCode;
    const preset = resolvePresetForCountry(targetCode, body.presetId);
    const country = COUNTRY_BASELINES[targetCode] ?? COUNTRY_BASELINES[preset.countryCode];

    const shock = {
      fxDepreciationBps: Number(body.fxDepreciationBps ?? 1200),
      freightSurgeBps: Number(body.freightSurgeBps ?? 3000),
      localRateShiftBps: Number(body.localRateShiftBps ?? 150),
      lcTenorDays: (body.lcTenorDays ?? preset.defaultTenorDays) as LcTenorDays,
    };

    const levers = {
      pricePassThroughBps: Number(body.pricePassThroughBps ?? 0),
      cashBufferInjectionLocalMinor: BigInt(
        body.cashBufferInjectionLocalMinor ?? '0'
      ),
      tenorExtensionDays: (body.tenorExtensionDays ?? 0) as 0 | 30 | 60,
    };

    const result = runLcSimulation(country, preset, shock, levers);
    // Amazon Bedrock integration will hook in here once the AWS account is active;
    // deterministic fallback guarantees zero downtime.
    const playbook = buildDeterministicPlaybook(
      country,
      preset,
      result,
      levers
    );

    return NextResponse.json({
      countryCode: country.code,
      currencyCode: country.currencyCode,
      landedCostDeltaLocal: formatScaled(result.landedCostDeltaLocalMinor, 2),
      landedCostDeltaUsd: formatScaled(result.landedCostDeltaUsdCents, 2),
      breakevenFx: formatScaled(result.shocked.breakevenFxScaled, 4),
      shockedDscr: formatScaled(result.shocked.dscrX100, 2),
      shockedStatus: result.shocked.covenantStatus,
      mitigatedDscr: formatScaled(result.mitigated.dscrX100, 2),
      mitigatedStatus: result.mitigated.covenantStatus,
      cashRunwayDays: result.mitigated.cashRunwayDays,
      playbook,
    });
  } catch {
    return NextResponse.json(
      { error: 'Invalid simulation payload' },
      { status: 400 }
    );
  }
}

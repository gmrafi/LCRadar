import { COUNTRY_BASELINES } from '@/data/country-baselines';
import { resolvePresetForCountry } from '@/data/sme-presets';
import { getAdminPool, isDirectDbConfigured } from '@/lib/db';
import {
  buildDealRoomRecordFromSeed,
  DEMO_DEAL_ROOM_SEEDS,
} from '@/lib/demo-deal-rooms';
import { runLcSimulation } from '@/lib/finance-engine';
import { verifyLedgerSeal, type SealableLedgerPayload } from '@/lib/seal';
import type { CountryCode, LcTenorDays, RecoveryLevers, ShockParameters } from '@/lib/types';

export async function POST(
  request: Request,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  const simulateTamper = new URL(request.url).searchParams.get('tamper') === '1';

  if (isDirectDbConfigured()) {
    try {
      const pool = await getAdminPool();
      const res = await pool.query<{
        corridor_code: string;
        currency_code: string;
        lc_reference: string;
        lc_face_amount_minor: string;
        tolerance_bps: number;
        tenor_days: number;
        fx_shock_bps: number;
        freight_shock_bps: number;
        rate_shock_bps: number;
        post_shock_dscr_bps: number;
        breakeven_fx_scaled: string;
        covenant_status: string;
        recommended_tenor_ext_days: number;
        recommended_price_pass_bps: number;
        fx_rate_source: string;
        ledger_sha256_hash: string;
        canonical_inputs_json: {
          countryCode?: CountryCode;
          presetId?: string;
          shock?: ShockParameters;
          levers?: {
            pricePassThroughBps: number;
            cashBufferInjectionLocalMinor: string;
            tenorExtensionDays: 0 | 30 | 60;
          };
        };
        canonical_ledger_json: SealableLedgerPayload['ledgerSteps'];
      }>(
        `select
          s.corridor_code, s.currency_code, s.lc_reference, s.lc_face_amount_minor,
          s.tolerance_bps, s.tenor_days, s.fx_shock_bps, s.freight_shock_bps, s.rate_shock_bps,
          s.post_shock_dscr_bps, s.breakeven_fx_scaled, s.covenant_status,
          s.recommended_tenor_ext_days, s.recommended_price_pass_bps, s.fx_rate_source,
          s.ledger_sha256_hash, s.canonical_inputs_json, s.canonical_ledger_json
         from public.banker_deal_rooms r
         join public.lc_simulations s on s.id = r.simulation_id
         where r.share_token = $1
         limit 1`,
        [token]
      );

      const row = res.rows[0];
      if (!row) {
        return Response.json({ error: 'Deal Room not found.' }, { status: 404 });
      }

      let recomputedSteps = row.canonical_ledger_json;
      let recomputedDscrBps = row.post_shock_dscr_bps;
      let recomputedBreakeven = row.breakeven_fx_scaled;
      let recomputedStatus = row.covenant_status;

      // Re-run BigInt simulation strictly from canonical stored inputs when present
      if (row.canonical_inputs_json?.presetId && row.canonical_inputs_json?.shock) {
        const country = COUNTRY_BASELINES[(row.canonical_inputs_json.countryCode ?? row.corridor_code) as CountryCode];
        const preset = resolvePresetForCountry(
          (row.canonical_inputs_json.countryCode ?? row.corridor_code) as CountryCode,
          row.canonical_inputs_json.presetId
        );
        const shock: ShockParameters = {
          ...row.canonical_inputs_json.shock,
          lcTenorDays: (row.canonical_inputs_json.shock.lcTenorDays ?? row.tenor_days) as LcTenorDays,
        };
        const levers: RecoveryLevers = {
          pricePassThroughBps: row.canonical_inputs_json.levers?.pricePassThroughBps ?? 0,
          cashBufferInjectionLocalMinor: BigInt(
            row.canonical_inputs_json.levers?.cashBufferInjectionLocalMinor ?? '0'
          ),
          tenorExtensionDays: row.canonical_inputs_json.levers?.tenorExtensionDays ?? 0,
        };
        const sim = runLcSimulation(country, preset, shock, levers);
        recomputedSteps = sim.shocked.proofLedger;
        recomputedDscrBps = Number(sim.shocked.dscrX100) * 100;
        recomputedBreakeven = sim.shocked.breakevenFxScaled.toString();
        recomputedStatus = sim.shocked.covenantStatus;
      }

      const effectiveFaceAmount = simulateTamper
        ? (BigInt(row.lc_face_amount_minor) + 1n).toString()
        : row.lc_face_amount_minor.toString();

      const check = verifyLedgerSeal(
        {
          corridorCode: row.corridor_code,
          currencyCode: row.currency_code,
          lcReference: row.lc_reference,
          lcFaceAmountMinor: effectiveFaceAmount,
          toleranceBps: row.tolerance_bps,
          tenorDays: row.tenor_days,
          fxShockBps: row.fx_shock_bps,
          freightShockBps: row.freight_shock_bps,
          rateShockBps: row.rate_shock_bps,
          postShockDscrBps: recomputedDscrBps,
          breakevenFxScaled: recomputedBreakeven.toString(),
          covenantStatus: recomputedStatus,
          recommendedTenorExtDays: row.recommended_tenor_ext_days,
          recommendedPricePassBps: row.recommended_price_pass_bps,
          fxRateSource: row.fx_rate_source,
          ledgerSteps: recomputedSteps,
        },
        row.ledger_sha256_hash
      );

      return Response.json({
        ...check,
        tamperSimulated: simulateTamper,
        algorithm: 'SHA-256',
        checkedAt: new Date().toISOString(),
        source: 'POSTGRES_RECOMPUTED',
      });
    } catch (err) {
      return Response.json(
        {
          error: 'Verification failed.',
          detail: err instanceof Error ? err.message.slice(0, 120) : 'DB error',
        },
        { status: 500 }
      );
    }
  }

  const seed =
    DEMO_DEAL_ROOM_SEEDS.find((s) => s.shareToken === token) ??
    DEMO_DEAL_ROOM_SEEDS[0]!;
  const rec = buildDealRoomRecordFromSeed(seed);
  const payloadForLocal = simulateTamper
    ? {
        ...rec.sealPayload,
        lcFaceAmountMinor: (BigInt(rec.sealPayload.lcFaceAmountMinor) + 1n).toString(),
      }
    : rec.sealPayload;
  const check = verifyLedgerSeal(payloadForLocal, rec.seal.sha256Hash);
  return Response.json({
    ...check,
    tamperSimulated: simulateTamper,
    algorithm: 'SHA-256',
    checkedAt: new Date().toISOString(),
    source: 'LOCAL_RECOMPUTED',
  });
}

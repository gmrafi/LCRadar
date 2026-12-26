import { randomBytes } from 'crypto';
import { z } from 'zod';
import { COUNTRY_BASELINES } from '@/data/country-baselines';
import { resolvePresetForCountry } from '@/data/sme-presets';
import { getAdminPool, isDirectDbConfigured } from '@/lib/db';
import { runLcSimulation } from '@/lib/finance-engine';
import { checkRateLimit } from '@/lib/rate-limit';
import { computeLedgerSeal } from '@/lib/seal';
import { attachSessionCookie, getClientIp, getOrCreateSessionId } from '@/lib/session';
import { CORRIDOR_CODES, type CountryCode, type LcTenorDays, type RecoveryLevers, type ShockParameters } from '@/lib/types';

const CreateDealRoomSchema = z.object({
  countryCode: z.enum(CORRIDOR_CODES),
  presetId: z.string().min(1).max(60),
  bankLabel: z.string().min(2).max(100).default('Trade Finance Credit Desk'),
  lcReference: z.string().min(2).max(60).optional(),
  autoEscalateOnBreach: z.boolean().default(true),
  shock: z.object({
    fxDepreciationBps: z.number().min(0).max(2500),
    freightSurgeBps: z.number().min(0).max(8000),
    localRateShiftBps: z.number().min(0).max(600),
    lcTenorDays: z.union([z.literal(60), z.literal(90), z.literal(120), z.literal(180)]),
    toleranceBps: z.number().min(0).max(2500).optional(),
    clauseFeeUsdCents: z.number().min(0).max(10_000_000).optional(),
    customFobUsdCents: z.string().regex(/^\d+$/).optional(),
  }),
  levers: z.object({
    pricePassThroughBps: z.number().min(0).max(1500),
    cashBufferInjectionLocalMinor: z.string().regex(/^\d+$/),
    tenorExtensionDays: z.union([z.literal(0), z.literal(30), z.literal(60)]),
  }),
  privateGrossMarginBps: z.number().int().min(100).max(8000).default(2140),
  privateCashReserveMinor: z.string().regex(/^\d+$/).default('685000000'),
  privateSupplierUnitCostMinor: z.string().regex(/^\d+$/).default('49200'),
  privateInternalNotes: z
    .string()
    .max(400)
    .default('Confidential importer pricing and total treasury reserve balance.'),
});

export async function POST(request: Request) {
  const { sessionId, isNew } = await getOrCreateSessionId();
  const ip = getClientIp(request);

  const limit = checkRateLimit(`dealroom:${ip}`, 15);
  if (!limit.allowed) {
    return Response.json(
      { error: 'Hourly Deal Room limit reached. Please retry shortly.' },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const parsed = CreateDealRoomSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: 'Invalid simulation parameters.', details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const country = COUNTRY_BASELINES[d.countryCode as CountryCode];
  const preset = resolvePresetForCountry(d.countryCode as CountryCode, d.presetId);
  const lcReference = d.lcReference ?? `LC-${country.code}-${Date.now().toString().slice(-5)}`;

  const shock: ShockParameters = {
    fxDepreciationBps: d.shock.fxDepreciationBps,
    freightSurgeBps: d.shock.freightSurgeBps,
    localRateShiftBps: d.shock.localRateShiftBps,
    lcTenorDays: d.shock.lcTenorDays as LcTenorDays,
    toleranceBps: d.shock.toleranceBps,
    clauseFeeUsdCents: d.shock.clauseFeeUsdCents,
    customFobUsdCents: d.shock.customFobUsdCents,
    lcReference,
  };
  const levers: RecoveryLevers = {
    pricePassThroughBps: d.levers.pricePassThroughBps,
    cashBufferInjectionLocalMinor: BigInt(d.levers.cashBufferInjectionLocalMinor),
    tenorExtensionDays: d.levers.tenorExtensionDays,
  };

  const result = runLcSimulation(country, preset, shock, levers);
  const lcFaceMinor = shock.customFobUsdCents
    ? BigInt(shock.customFobUsdCents) + preset.baseFreightUsdCents
    : preset.fobUsdCents + preset.baseFreightUsdCents;

  const sealPayload = {
    corridorCode: country.code,
    currencyCode: country.currencyCode,
    lcReference,
    lcFaceAmountMinor: lcFaceMinor.toString(),
    toleranceBps: shock.toleranceBps ?? 0,
    tenorDays: shock.lcTenorDays,
    fxShockBps: shock.fxDepreciationBps,
    freightShockBps: shock.freightSurgeBps,
    rateShockBps: shock.localRateShiftBps,
    postShockDscrBps: Number(result.shocked.dscrX100) * 100,
    breakevenFxScaled: result.shocked.breakevenFxScaled.toString(),
    covenantStatus: result.shocked.covenantStatus,
    recommendedTenorExtDays: levers.tenorExtensionDays,
    recommendedPricePassBps: levers.pricePassThroughBps,
    fxRateSource: 'BASELINE_OR_ECB_LIVE',
    ledgerSteps: result.shocked.proofLedger,
  };
  const seal = computeLedgerSeal(sealPayload);
  const shareToken = `rm-${randomBytes(9).toString('base64url')}`;

  if (!isDirectDbConfigured()) {
    // Graceful local-dev mode before .env.local Postgres vars are set
    return Response.json(
      {
        persisted: false,
        shareToken: 'demo-dhaka-textile-upas',
        url: '/deal-room/demo-dhaka-textile-upas',
        sealShortHash: seal.shortHash,
        notice: 'Database relay env vars absent locally; routed to seeded Deal Room preview.',
      },
      { status: 200 }
    );
  }

  try {
    const pool = await getAdminPool();
    const canonicalInputs = {
      countryCode: country.code,
      presetId: preset.id,
      lcReference,
      shock: {
        ...shock,
        customFobUsdCents: shock.customFobUsdCents ?? undefined,
      },
      levers: {
        pricePassThroughBps: levers.pricePassThroughBps,
        cashBufferInjectionLocalMinor: levers.cashBufferInjectionLocalMinor.toString(),
        tenorExtensionDays: levers.tenorExtensionDays,
      },
      fxRateSource: 'BASELINE_OR_ECB_LIVE',
    };

    const simRes = await pool.query<{ id: string }>(
      `insert into public.lc_simulations (
        importer_session_id, corridor_code, lc_reference, currency_code,
        lc_face_amount_minor, tolerance_bps, tenor_days,
        fx_shock_bps, freight_shock_bps, rate_shock_bps,
        post_shock_dscr_bps, breakeven_fx_scaled, covenant_status,
        recommended_tenor_ext_days, recommended_price_pass_bps,
        private_gross_margin_bps, private_cash_reserve_minor,
        private_supplier_unit_cost_minor, private_internal_notes,
        canonical_inputs_json, canonical_ledger_json, ledger_sha256_hash,
        fx_rate_source, auto_escalate_on_breach
      ) values (
        $1, $2, $3, $4,
        $5, $6, $7,
        $8, $9, $10,
        $11, $12, $13,
        $14, $15,
        $16, $17,
        $18, $19,
        $20::jsonb, $21::jsonb, $22,
        $23, $24
      ) returning id`,
      [
        sessionId,
        country.code,
        lcReference,
        country.currencyCode,
        lcFaceMinor.toString(),
        shock.toleranceBps ?? 0,
        shock.lcTenorDays,
        shock.fxDepreciationBps,
        shock.freightSurgeBps,
        shock.localRateShiftBps,
        Number(result.shocked.dscrX100) * 100,
        result.shocked.breakevenFxScaled.toString(),
        result.shocked.covenantStatus,
        levers.tenorExtensionDays,
        levers.pricePassThroughBps,
        d.privateGrossMarginBps,
        d.privateCashReserveMinor,
        d.privateSupplierUnitCostMinor,
        d.privateInternalNotes,
        JSON.stringify(canonicalInputs),
        JSON.stringify(result.shocked.proofLedger),
        seal.sha256Hash,
        'BASELINE_OR_ECB_LIVE',
        d.autoEscalateOnBreach,
      ]
    );

    const simulationId = simRes.rows[0]!.id;
    await pool.query(
      `insert into public.banker_deal_rooms (
        simulation_id, importer_session_id, share_token, bank_label, expires_at, is_demo
      ) values ($1, $2, $3, $4, now() + interval '24 hours', false)`,
      [simulationId, sessionId, shareToken, d.bankLabel]
    );

    const headers = new Headers({ 'content-type': 'application/json' });
    attachSessionCookie(headers, sessionId, isNew);

    return new Response(
      JSON.stringify({
        persisted: true,
        shareToken,
        url: `/deal-room/${shareToken}`,
        sealShortHash: seal.shortHash,
        ledgerSha256Hash: seal.sha256Hash,
        expiresInHours: 24,
      }),
      { status: 201, headers }
    );
  } catch (err) {
    return Response.json(
      {
        error: 'Failed to persist Deal Room in Postgres.',
        detail: err instanceof Error ? err.message.slice(0, 140) : 'Database error',
      },
      { status: 500 }
    );
  }
}

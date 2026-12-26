import {
  fetchBankerDealRoomViaDataApi,
  getAdminPool,
  isDataApiConfigured,
  isDirectDbConfigured,
} from '@/lib/db';
import {
  buildDealRoomRecordFromSeed,
  DEMO_DEAL_ROOM_SEEDS,
} from '@/lib/demo-deal-rooms';
import { getOrCreateSessionId } from '@/lib/session';

const REDACTED_FIELDS = [
  'private_gross_margin_bps',
  'private_cash_reserve_minor',
  'private_supplier_unit_cost_minor',
  'private_internal_notes',
];

export async function GET(
  _request: Request,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  const { sessionId } = await getOrCreateSessionId();

  // Live Amplify Gen 3 Postgres 17 + PostgREST Data API path
  if (isDataApiConfigured() && isDirectDbConfigured()) {
    try {
      const apiResult = await fetchBankerDealRoomViaDataApi(token);
      const pool = await getAdminPool();

      const metaRes = await pool.query<{
        room_id: string;
        bank_label: string;
        expires_at: string;
        revoked_at: string | null;
        is_demo: boolean;
        importer_session_id: string;
        private_gross_margin_bps: number;
        private_cash_reserve_minor: string;
        private_supplier_unit_cost_minor: string;
        private_internal_notes: string | null;
        auto_escalate_on_breach: boolean;
        covenant_status: string;
      }>(
        `select
          r.id as room_id, r.bank_label, r.expires_at, r.revoked_at, r.is_demo, r.importer_session_id,
          s.private_gross_margin_bps, s.private_cash_reserve_minor, s.private_supplier_unit_cost_minor,
          s.private_internal_notes, s.auto_escalate_on_breach, s.covenant_status
         from public.banker_deal_rooms r
         join public.lc_simulations s on s.id = r.simulation_id
         where r.share_token = $1
         limit 1`,
        [token]
      );

      const meta = metaRes.rows[0];
      if (!meta) {
        return Response.json(
          { error: 'Deal Room token not found.', code: 'NOT_FOUND' },
          { status: 404 }
        );
      }

      if (apiResult.row) {
        // Increment audit counter asynchronously
        pool
          .query(
            'update public.banker_deal_rooms set access_count = access_count + 1, last_accessed_at = now() where share_token = $1',
            [token]
          )
          .catch(() => {});
      }

      const canViewImporterVault =
        meta.is_demo || meta.importer_session_id === sessionId;

      return Response.json({
        mode: 'LIVE_POSTGRES_RLS',
        shareToken: token,
        isDemo: meta.is_demo,
        isRevoked: Boolean(meta.revoked_at),
        revokedAt: meta.revoked_at,
        expiresAt: meta.expires_at,
        bankLabel: meta.bank_label,
        bankerView: apiResult.row
          ? {
              allowed: true,
              httpStatus: apiResult.status,
              rowsReturned: 1,
              policyEvaluated:
                meta.auto_escalate_on_breach && meta.covenant_status === 'BREACH'
                  ? 'private.fetch_redacted_deal_room (breach_auto_escalation_or_active_token)'
                  : 'private.fetch_redacted_deal_room (active_unrevoked_token)',
              redactedFields: REDACTED_FIELDS,
              payload: apiResult.row,
            }
          : {
              allowed: false,
              httpStatus: 403,
              rowsReturned: 0,
              policyEvaluated:
                'private.fetch_redacted_deal_room (DENIED: revoked_at is not null or expired)',
              redactedFields: REDACTED_FIELDS,
              payload: null,
            },
        directTableProbe: apiResult.directTableProbe,
        importerVault: canViewImporterVault
          ? {
              accessible: true,
              private_gross_margin_bps: meta.private_gross_margin_bps,
              private_cash_reserve_minor: meta.private_cash_reserve_minor,
              private_supplier_unit_cost_minor: meta.private_supplier_unit_cost_minor,
              private_internal_notes: meta.private_internal_notes,
            }
          : { accessible: false },
      });
    } catch (err) {
      return Response.json(
        {
          error: 'Failed to inspect live Postgres Deal Room.',
          detail: err instanceof Error ? err.message.slice(0, 140) : 'DB error',
        },
        { status: 500 }
      );
    }
  }

  // Deterministic preview fallback when running locally without Postgres relay vars
  const seed =
    DEMO_DEAL_ROOM_SEEDS.find((s) => s.shareToken === token) ??
    DEMO_DEAL_ROOM_SEEDS[0]!;
  const rec = buildDealRoomRecordFromSeed(seed);
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

  return Response.json({
    mode: 'SEEDED_PREVIEW',
    shareToken: seed.shareToken,
    isDemo: true,
    isRevoked: false,
    revokedAt: null,
    expiresAt,
    bankLabel: seed.bankLabel,
    bankerView: {
      allowed: true,
      httpStatus: 200,
      rowsReturned: 1,
      policyEvaluated: 'private.fetch_redacted_deal_room (demo_preview_contract)',
      redactedFields: REDACTED_FIELDS,
      payload: {
        room_id: `preview-${seed.shareToken}`,
        bank_label: seed.bankLabel,
        expires_at: expiresAt,
        revoked_at: null,
        access_count: 1,
        is_demo: true,
        simulation_id: `sim-${seed.shareToken}`,
        corridor_code: rec.country.code,
        lc_reference: seed.lcReference,
        currency_code: rec.country.currencyCode,
        lc_face_amount_minor: rec.lcFaceMinor.toString(),
        tolerance_bps: seed.toleranceBps,
        tenor_days: seed.shock.lcTenorDays,
        fx_shock_bps: seed.shock.fxDepreciationBps,
        freight_shock_bps: seed.shock.freightSurgeBps,
        rate_shock_bps: seed.shock.localRateShiftBps,
        post_shock_dscr_bps: Number(rec.result.shocked.dscrX100) * 100,
        breakeven_fx_scaled: rec.result.shocked.breakevenFxScaled.toString(),
        covenant_status: rec.result.shocked.covenantStatus,
        recommended_tenor_ext_days: seed.levers.tenorExtensionDays,
        recommended_price_pass_bps: seed.levers.pricePassThroughBps,
        canonical_ledger_json: rec.result.shocked.proofLedger,
        ledger_sha256_hash: rec.seal.sha256Hash,
        fx_rate_source: seed.fxRateSource,
        fx_rate_timestamp: new Date().toISOString(),
        auto_escalate_on_breach: seed.autoEscalateOnBreach,
        created_at: new Date().toISOString(),
      },
    },
    directTableProbe: {
      status: 401,
      code: '42501',
      message: 'permission denied for table lc_simulations (policy contract preview)',
    },
    importerVault: {
      accessible: true,
      private_gross_margin_bps: seed.privateGrossMarginBps,
      private_cash_reserve_minor: seed.privateCashReserveMinor.toString(),
      private_supplier_unit_cost_minor: seed.privateSupplierUnitCostMinor.toString(),
      private_internal_notes: seed.privateInternalNotes,
    },
  });
}

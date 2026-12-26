import pg from 'pg';
import { createDatabaseConnector } from '@aws-amplifygen3/db-js';

let _pool: pg.Pool | null = null;
let _poolCreatedAt = 0;

/**
 * Checks whether Amplify Gen 3's Postgres relay environment variables are available
 * (automatically injected in deployed Amplify Gen 3 preview/production environments).
 */
export function isDirectDbConfigured(): boolean {
  return Boolean(
    process.env.AMPLIFY_BACKEND_BRANCH_ARN &&
      process.env.AMPLIFY_DATABASE_HOST &&
      process.env.AMPLIFY_DATABASE_PORT &&
      process.env.AMPLIFY_DATABASE_NAME
  );
}

/**
 * Checks whether Amplify Gen 3's Data API (PostgREST + RLS) endpoint is configured.
 */
export function isDataApiConfigured(): boolean {
  return Boolean(
    process.env.AMPLIFY_BACKEND_URL && process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY
  );
}

/**
 * Lazily constructs a pg.Pool connected through @aws-amplifygen3/db-js (IAM relay token).
 * Refreshes every 40 minutes so short-lived AWS Sign-In tokens never expire mid-request.
 * Server-side only; never import into Client Components.
 */
export async function getAdminPool(): Promise<pg.Pool> {
  if (!isDirectDbConfigured()) {
    throw new Error('Amplify Gen 3 Postgres relay env vars are not configured.');
  }
  const now = Date.now();
  if (_pool && now - _poolCreatedAt < 40 * 60 * 1000) {
    return _pool;
  }
  if (_pool) {
    const oldPool = _pool;
    oldPool.end().catch(() => {});
  }
  const connector = createDatabaseConnector();
  const config = await connector.pgConfig();
  _pool = new pg.Pool({
    ...config,
    max: 5,
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 8_000,
  });
  _poolCreatedAt = now;
  return _pool;
}

export interface RedactedBankerDealRoomRow {
  room_id: string;
  bank_label: string;
  expires_at: string;
  revoked_at: string | null;
  access_count: number;
  is_demo: boolean;
  simulation_id: string;
  corridor_code: string;
  lc_reference: string;
  currency_code: string;
  lc_face_amount_minor: string;
  tolerance_bps: number;
  tenor_days: number;
  fx_shock_bps: number;
  freight_shock_bps: number;
  rate_shock_bps: number;
  post_shock_dscr_bps: number;
  breakeven_fx_scaled: string;
  covenant_status: 'SAFE' | 'WATCHLIST' | 'BREACH';
  recommended_tenor_ext_days: number;
  recommended_price_pass_bps: number;
  canonical_ledger_json: Array<{
    step: number;
    label: string;
    formula: string;
    rawValue: string;
    unit: string;
  }>;
  ledger_sha256_hash: string;
  fx_rate_source: string;
  fx_rate_timestamp: string;
  auto_escalate_on_breach: boolean;
  created_at: string;
}

/**
 * Calls Amplify Gen 3 PostgREST Data API strictly as the unprivileged `anon` role
 * using the publishable key. Enforces real PostgreSQL grant + SECURITY DEFINER
 * boundary so private_* columns never leave the database engine.
 */
export async function fetchBankerDealRoomViaDataApi(
  shareToken: string
): Promise<{
  status: number;
  row: RedactedBankerDealRoomRow | null;
  directTableProbe: { status: number; code: string; message: string };
}> {
  const baseUrl = process.env.AMPLIFY_BACKEND_URL!.replace(/\/+$/, '');
  const apikey = process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY!;

  const [rpcRes, probeRes] = await Promise.all([
    fetch(`${baseUrl}/rest/rpc/get_banker_deal_room`, {
      method: 'POST',
      headers: {
        apikey,
        'content-type': 'application/json',
      },
      body: JSON.stringify({ p_share_token: shareToken }),
      cache: 'no-store',
    }),
    fetch(`${baseUrl}/rest/lc_simulations?select=private_gross_margin_bps&limit=1`, {
      method: 'GET',
      headers: { apikey },
      cache: 'no-store',
    }),
  ]);

  let probeBody: { code?: string; message?: string } = {};
  try {
    probeBody = (await probeRes.json()) as { code?: string; message?: string };
  } catch {
    probeBody = {};
  }

  let row: RedactedBankerDealRoomRow | null = null;
  if (rpcRes.ok) {
    const data = (await rpcRes.json()) as RedactedBankerDealRoomRow[];
    if (Array.isArray(data) && data.length > 0) {
      row = data[0] ?? null;
    }
  }

  return {
    status: rpcRes.status,
    row,
    directTableProbe: {
      status: probeRes.status,
      code: probeBody.code ?? (probeRes.ok ? 'OK' : 'DENIED'),
      message:
        probeBody.message ??
        (probeRes.status === 401 || probeRes.status === 403
          ? 'permission denied for table lc_simulations'
          : 'blocked by RLS'),
    },
  };
}

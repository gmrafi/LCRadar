-- migrations/20261226180000_create_lcradar_rls.sql
-- LCRadar Managed PostgreSQL 17 Schema with Zero-Trust Row-Level Security (RLS)
--
-- Security architecture on AWS Amplify Gen 3:
-- 1. All tables reside in public with ENABLE ROW LEVEL SECURITY.
-- 2. anon receives NO direct SELECT/INSERT/UPDATE/DELETE grants on private tables,
--    so direct PostgREST reads (GET /rest/lc_simulations) fail with 42501 permission denied.
-- 3. Banker read-only access flows exclusively through public.get_banker_deal_room(token),
--    backed by private.fetch_redacted_deal_room(token) in a non-exposed schema.
--    Private importer secrets (gross margin, cash reserve, supplier unit cost, internal notes)
--    are physically excluded from the banker projection at the PostgreSQL layer.
-- 4. Server-side API routes manage authenticated importer sessions via HttpOnly cookie
--    (lcradar_sid) and SigV4-signed Amplify Gen 3 service_role access.

create schema if not exists private;

-- 1. Core Simulation Vault (stores BOTH private importer secrets and public covenant proof)
create table public.lc_simulations (
  id uuid primary key default gen_random_uuid(),
  importer_session_id text not null,
  corridor_code text not null,
  lc_reference text not null,
  currency_code text not null,

  -- Public / banker-verifiable covenant metrics (integer minor units / scaled ints)
  lc_face_amount_minor bigint not null,
  tolerance_bps integer not null default 0,
  tenor_days integer not null,
  fx_shock_bps integer not null,
  freight_shock_bps integer not null,
  rate_shock_bps integer not null,
  post_shock_dscr_bps integer not null,
  breakeven_fx_scaled bigint not null,
  covenant_status text not null check (covenant_status in ('SAFE', 'WATCHLIST', 'BREACH')),
  recommended_tenor_ext_days integer not null default 0,
  recommended_price_pass_bps integer not null default 0,

  -- Strictly private importer commercial secrets (never returned to banker role)
  private_gross_margin_bps integer not null,
  private_cash_reserve_minor bigint not null,
  private_supplier_unit_cost_minor bigint not null,
  private_internal_notes text,

  -- Cryptographic proof seal
  canonical_inputs_json jsonb not null default '{}'::jsonb,
  canonical_ledger_json jsonb not null,
  ledger_sha256_hash text not null,
  fx_rate_source text not null,
  fx_rate_timestamp timestamptz not null default now(),

  -- Optional threshold auto-escalation flag (RLS state machine trigger)
  auto_escalate_on_breach boolean not null default false,

  created_at timestamptz not null default now()
);

create index lc_simulations_session_idx on public.lc_simulations (importer_session_id);
create index lc_simulations_corridor_idx on public.lc_simulations (corridor_code);
create index lc_simulations_status_idx on public.lc_simulations (covenant_status);

-- 2. Time-Bounded Banker Deal Room Tokens
create table public.banker_deal_rooms (
  id uuid primary key default gen_random_uuid(),
  simulation_id uuid not null references public.lc_simulations(id) on delete cascade,
  importer_session_id text not null,
  share_token text not null unique,
  bank_label text not null default 'Trade Finance Credit Desk',
  expires_at timestamptz not null default (now() + interval '24 hours'),
  revoked_at timestamptz,
  access_count integer not null default 0,
  last_accessed_at timestamptz,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

create index banker_deal_rooms_sim_idx on public.banker_deal_rooms (simulation_id);
create index banker_deal_rooms_session_idx on public.banker_deal_rooms (importer_session_id);
create index banker_deal_rooms_expires_idx on public.banker_deal_rooms (expires_at);

-- 3. Multi-LC Portfolio Items
create table public.lc_portfolio_items (
  id uuid primary key default gen_random_uuid(),
  importer_session_id text not null,
  corridor_code text not null,
  lc_reference text not null,
  supplier_label text not null,
  currency_code text not null,
  lc_amount_usd_cents bigint not null,
  tolerance_bps integer not null default 0,
  maturity_day integer not null,
  freight_usd_cents bigint not null,
  duty_vat_bps integer not null,
  local_lc_rate_bps integer not null,
  extension_days integer not null default 0 check (extension_days in (0, 30, 60)),
  status text not null default 'ACTIVE',
  created_at timestamptz not null default now()
);

create index lc_portfolio_items_session_idx on public.lc_portfolio_items (importer_session_id);

-- 4. Cost-Guardrail AI Response Cache (SHA-256 keyed)
create table public.ai_audit_cache (
  cache_key text primary key,
  purpose text not null check (purpose in ('MT700_EXTRACT', 'MT707_BRIEF')),
  model_id text not null,
  response_json jsonb not null,
  hallucination_check_passed boolean not null default true,
  input_tokens integer not null default 0,
  output_tokens integer not null default 0,
  created_at timestamptz not null default now()
);

-- Enable Row-Level Security explicitly on every table
alter table public.lc_simulations enable row level security;
alter table public.banker_deal_rooms enable row level security;
alter table public.lc_portfolio_items enable row level security;
alter table public.ai_audit_cache enable row level security;

-- Authenticated owner policies (used when a user signs in via Amplify Auth)
create policy "lc_simulations_owner_select" on public.lc_simulations for select
  to authenticated using ((select auth.uid()) = importer_session_id);
create policy "lc_simulations_owner_insert" on public.lc_simulations for insert
  to authenticated with check ((select auth.uid()) = importer_session_id);
create policy "lc_simulations_owner_update" on public.lc_simulations for update
  to authenticated using ((select auth.uid()) = importer_session_id)
  with check ((select auth.uid()) = importer_session_id);
create policy "lc_simulations_owner_delete" on public.lc_simulations for delete
  to authenticated using ((select auth.uid()) = importer_session_id);

create policy "banker_deal_rooms_owner_select" on public.banker_deal_rooms for select
  to authenticated using ((select auth.uid()) = importer_session_id);
create policy "banker_deal_rooms_owner_insert" on public.banker_deal_rooms for insert
  to authenticated with check ((select auth.uid()) = importer_session_id);
create policy "banker_deal_rooms_owner_update" on public.banker_deal_rooms for update
  to authenticated using ((select auth.uid()) = importer_session_id)
  with check ((select auth.uid()) = importer_session_id);
create policy "banker_deal_rooms_owner_delete" on public.banker_deal_rooms for delete
  to authenticated using ((select auth.uid()) = importer_session_id);

create policy "lc_portfolio_items_owner_select" on public.lc_portfolio_items for select
  to authenticated using ((select auth.uid()) = importer_session_id);
create policy "lc_portfolio_items_owner_insert" on public.lc_portfolio_items for insert
  to authenticated with check ((select auth.uid()) = importer_session_id);
create policy "lc_portfolio_items_owner_update" on public.lc_portfolio_items for update
  to authenticated using ((select auth.uid()) = importer_session_id)
  with check ((select auth.uid()) = importer_session_id);
create policy "lc_portfolio_items_owner_delete" on public.lc_portfolio_items for delete
  to authenticated using ((select auth.uid()) = importer_session_id);

-- Explicit column-safe grants: authenticated gets only owner-scoped operations;
-- anon receives ZERO direct grants on raw tables (no private secret leakage possible!).
grant select, insert, update, delete on public.lc_simulations to authenticated;
grant select, insert, update, delete on public.banker_deal_rooms to authenticated;
grant select, insert, update, delete on public.lc_portfolio_items to authenticated;

-- Redacted security_invoker view for authenticated/service verification
create view public.v_banker_covenant_proof with (security_invoker = true) as
  select
    s.id,
    s.corridor_code,
    s.lc_reference,
    s.currency_code,
    s.lc_face_amount_minor,
    s.tolerance_bps,
    s.tenor_days,
    s.fx_shock_bps,
    s.freight_shock_bps,
    s.rate_shock_bps,
    s.post_shock_dscr_bps,
    s.breakeven_fx_scaled,
    s.covenant_status,
    s.recommended_tenor_ext_days,
    s.recommended_price_pass_bps,
    s.canonical_ledger_json,
    s.ledger_sha256_hash,
    s.fx_rate_source,
    s.fx_rate_timestamp,
    s.auto_escalate_on_breach,
    s.created_at
  from public.lc_simulations s;

grant select on public.v_banker_covenant_proof to authenticated;

-- Non-exposed private SECURITY DEFINER helper enforcing time-bounded, non-revoked
-- token gate OR breach auto-escalation state machine while strictly redacting private_* columns.
create function private.fetch_redacted_deal_room(p_share_token text)
returns table (
  room_id uuid,
  bank_label text,
  expires_at timestamptz,
  revoked_at timestamptz,
  access_count integer,
  is_demo boolean,
  simulation_id uuid,
  corridor_code text,
  lc_reference text,
  currency_code text,
  lc_face_amount_minor bigint,
  tolerance_bps integer,
  tenor_days integer,
  fx_shock_bps integer,
  freight_shock_bps integer,
  rate_shock_bps integer,
  post_shock_dscr_bps integer,
  breakeven_fx_scaled bigint,
  covenant_status text,
  recommended_tenor_ext_days integer,
  recommended_price_pass_bps integer,
  canonical_ledger_json jsonb,
  ledger_sha256_hash text,
  fx_rate_source text,
  fx_rate_timestamp timestamptz,
  auto_escalate_on_breach boolean,
  created_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    r.id as room_id,
    r.bank_label,
    r.expires_at,
    r.revoked_at,
    r.access_count,
    r.is_demo,
    s.id as simulation_id,
    s.corridor_code,
    s.lc_reference,
    s.currency_code,
    s.lc_face_amount_minor,
    s.tolerance_bps,
    s.tenor_days,
    s.fx_shock_bps,
    s.freight_shock_bps,
    s.rate_shock_bps,
    s.post_shock_dscr_bps,
    s.breakeven_fx_scaled,
    s.covenant_status,
    s.recommended_tenor_ext_days,
    s.recommended_price_pass_bps,
    s.canonical_ledger_json,
    s.ledger_sha256_hash,
    s.fx_rate_source,
    s.fx_rate_timestamp,
    s.auto_escalate_on_breach,
    s.created_at
  from public.banker_deal_rooms r
  join public.lc_simulations s on s.id = r.simulation_id
  where r.share_token = p_share_token
    and r.revoked_at is null
    and (
      r.expires_at > now()
      or (s.auto_escalate_on_breach = true and s.covenant_status = 'BREACH')
    )
  limit 1;
$$;

revoke execute on function private.fetch_redacted_deal_room(text) from public;
grant usage on schema private to anon, authenticated;
grant execute on function private.fetch_redacted_deal_room(text) to anon, authenticated;

-- Public Data API RPC endpoint (/rest/rpc/get_banker_deal_room)
create function public.get_banker_deal_room(p_share_token text)
returns table (
  room_id uuid,
  bank_label text,
  expires_at timestamptz,
  revoked_at timestamptz,
  access_count integer,
  is_demo boolean,
  simulation_id uuid,
  corridor_code text,
  lc_reference text,
  currency_code text,
  lc_face_amount_minor bigint,
  tolerance_bps integer,
  tenor_days integer,
  fx_shock_bps integer,
  freight_shock_bps integer,
  rate_shock_bps integer,
  post_shock_dscr_bps integer,
  breakeven_fx_scaled bigint,
  covenant_status text,
  recommended_tenor_ext_days integer,
  recommended_price_pass_bps integer,
  canonical_ledger_json jsonb,
  ledger_sha256_hash text,
  fx_rate_source text,
  fx_rate_timestamp timestamptz,
  auto_escalate_on_breach boolean,
  created_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select * from private.fetch_redacted_deal_room(p_share_token);
$$;

revoke execute on function public.get_banker_deal_room(text) from public;
grant execute on function public.get_banker_deal_room(text) to anon, authenticated;

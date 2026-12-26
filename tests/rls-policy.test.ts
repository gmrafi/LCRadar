import { readFileSync } from 'fs';
import { resolve } from 'path';
import { describe, expect, it } from 'vitest';

const MIGRATION_PATH = resolve(
  process.cwd(),
  'migrations/20261226180000_create_lcradar_rls.sql'
);
const SQL = readFileSync(MIGRATION_PATH, 'utf8');

describe('PostgreSQL 17 RLS & Zero-Trust Deal Room Policy Contract', () => {
  it('enables row level security explicitly on all 4 public tables', () => {
    expect(SQL).toMatch(/alter table public\.lc_simulations enable row level security;/i);
    expect(SQL).toMatch(/alter table public\.banker_deal_rooms enable row level security;/i);
    expect(SQL).toMatch(/alter table public\.lc_portfolio_items enable row level security;/i);
    expect(SQL).toMatch(/alter table public\.ai_audit_cache enable row level security;/i);
  });

  it('never uses USING (true) on private tables', () => {
    expect(SQL).not.toMatch(/using\s*\(\s*true\s*\)/i);
  });

  it('never grants direct SELECT or write on raw lc_simulations to anon', () => {
    expect(SQL).not.toMatch(/grant\s+[^;]*public\.lc_simulations\s+to\s+[^;]*anon/i);
    expect(SQL).not.toMatch(/grant\s+[^;]*public\.banker_deal_rooms\s+to\s+[^;]*anon/i);
    expect(SQL).not.toMatch(/grant\s+[^;]*public\.lc_portfolio_items\s+to\s+[^;]*anon/i);
  });

  it('creates v_banker_covenant_proof with security_invoker = true and omits all private_* fields', () => {
    const match = SQL.match(/create view public\.v_banker_covenant_proof[\s\S]*?;/i);
    expect(match).not.toBeNull();
    const viewSql = match![0];
    expect(viewSql).toMatch(/security_invoker\s*=\s*true/i);
    expect(viewSql).not.toContain('private_gross_margin_bps');
    expect(viewSql).not.toContain('private_cash_reserve_minor');
    expect(viewSql).not.toContain('private_supplier_unit_cost_minor');
    expect(viewSql).not.toContain('private_internal_notes');
  });

  it('omits all private_* fields from private.fetch_redacted_deal_room and pins search_path', () => {
    const match = SQL.match(/create function private\.fetch_redacted_deal_room[\s\S]*?\$\$;/i);
    expect(match).not.toBeNull();
    const fnSql = match![0];
    expect(fnSql).toMatch(/set search_path\s*=\s*''/i);
    expect(fnSql).toMatch(/r\.revoked_at is null/i);
    expect(fnSql).toMatch(/r\.expires_at > now\(\)/i);
    expect(fnSql).toMatch(/auto_escalate_on_breach = true and s\.covenant_status = 'BREACH'/i);
    expect(fnSql).not.toContain('private_gross_margin_bps');
    expect(fnSql).not.toContain('private_cash_reserve_minor');
    expect(fnSql).not.toContain('private_supplier_unit_cost_minor');
    expect(fnSql).not.toContain('private_internal_notes');
  });

  it('wraps auth.uid() inside (select auth.uid()) for single-evaluation initplan performance', () => {
    const directCalls = SQL.match(/=\s*auth\.uid\(\)/gi);
    expect(directCalls).toBeNull();
    expect(SQL).toContain('(select auth.uid())');
  });
});

'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Database,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { formatFxRate, formatMoneyMinor, formatScaled } from '@/lib/finance-engine';
import { SiteFooter, SiteHeader, type UiLang } from './SiteChrome';

interface DealRoomApiPayload {
  mode: 'LIVE_POSTGRES_RLS' | 'SEEDED_PREVIEW';
  shareToken: string;
  isDemo: boolean;
  isRevoked: boolean;
  revokedAt: string | null;
  expiresAt: string;
  bankLabel: string;
  bankerView: {
    allowed: boolean;
    httpStatus: number;
    rowsReturned: number;
    policyEvaluated: string;
    redactedFields: string[];
    payload: {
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
      ledger_sha256_hash: string;
      fx_rate_source: string;
      access_count: number;
      auto_escalate_on_breach: boolean;
      canonical_ledger_json: Array<{
        step: number;
        label: string;
        formula: string;
        rawValue: string;
        unit: string;
      }>;
    } | null;
  };
  directTableProbe: {
    status: number;
    code: string;
    message: string;
  };
  importerVault: {
    accessible: boolean;
    private_gross_margin_bps?: number;
    private_cash_reserve_minor?: string;
    private_supplier_unit_cost_minor?: string;
    private_internal_notes?: string | null;
  };
}

interface VerifyResponse {
  verified: boolean;
  tamperSimulated?: boolean;
  recomputedHash: string;
  expectedHash: string;
  algorithm: string;
  checkedAt: string;
  source: string;
}

export function DealRoomInspector({ token }: { token: string }) {
  const [lang, setLang] = useState<UiLang>('en');
  const [data, setData] = useState<DealRoomApiPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [roleView, setRoleView] = useState<'banker' | 'importer'>('banker');
  const [showPayload, setShowPayload] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [verifyRes, setVerifyRes] = useState<VerifyResponse | null>(null);
  const [togglingRevoke, setTogglingRevoke] = useState(false);

  const loadRoom = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/deal-room/${encodeURIComponent(token)}`, {
        cache: 'no-store',
      });
      const json = (await res.json()) as DealRoomApiPayload & { error?: string };
      if (!res.ok) {
        setError(json.error ?? 'Could not load Deal Room.');
        return;
      }
      setData(json);
    } catch {
      setError('Network error loading Deal Room.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadRoom();
  }, [loadRoom]);

  async function handleVerifySeal(simulateTamper = false) {
    setVerifying(true);
    try {
      const url = simulateTamper
        ? `/api/deal-room/${encodeURIComponent(token)}/verify?tamper=1`
        : `/api/deal-room/${encodeURIComponent(token)}/verify`;
      const res = await fetch(url, { method: 'POST' });
      if (res.ok) {
        setVerifyRes((await res.json()) as VerifyResponse);
      }
    } finally {
      setVerifying(false);
    }
  }

  async function handleToggleRevoke(action: 'revoke' | 'restore') {
    setTogglingRevoke(true);
    try {
      const res = await fetch(
        `/api/deal-room/${encodeURIComponent(token)}/revoke?action=${action}`,
        { method: 'POST' }
      );
      if (res.ok) {
        await loadRoom();
      }
    } finally {
      setTogglingRevoke(false);
    }
  }

  const p = data?.bankerView.payload;

  return (
    <div className="min-h-screen bg-slate-50">
      <SiteHeader lang={lang} onChangeLang={setLang} />

      <main className="mx-auto max-w-7xl space-y-5 px-4 pt-6 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link
              href="/"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0f766e] hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {lang === 'bn' ? 'সিমুলেটরে ফিরে যান' : 'Back to Simulator'}
            </Link>
            <h1 className="mt-1 text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
              {lang === 'bn'
                ? 'জিরো-ট্রাস্ট ইমপোর্টার ও ব্যাংকার ডিল রুম'
                : 'Zero-Trust Importer ↔ Banker Deal Room'}
            </h1>
            <p className="mt-1 text-xs text-slate-600 sm:text-sm">
              {lang === 'bn'
                ? 'AWS Amplify Gen 3 Managed PostgreSQL 17 RLS সরাসরি ডাটাবেস লেয়ারে প্রাইভেট মার্জিন লুকিয়ে রাখে এবং তাৎক্ষণিক অ্যাক্সেস বাতিল করে।'
                : 'AWS Amplify Gen 3 Managed PostgreSQL 17 RLS enforces field-level privacy and instant token revocation at the database layer.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/deal-room/demo-dhaka-textile-upas"
              className={`rounded-md border px-3 py-1.5 text-xs font-bold ${
                token === 'demo-dhaka-textile-upas'
                  ? 'border-[#0f766e] bg-[#0f766e] text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-[#0f766e]'
              }`}
            >
              Dhaka Yarn UPAS
            </Link>
            <Link
              href="/deal-room/demo-mumbai-api-breach"
              className={`rounded-md border px-3 py-1.5 text-xs font-bold ${
                token === 'demo-mumbai-api-breach'
                  ? 'border-[#0f766e] bg-[#0f766e] text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-[#0f766e]'
              }`}
            >
              Mumbai Breach Escalation
            </Link>
          </div>
        </div>

        {loading && (
          <Card className="flex items-center justify-center gap-2 border-slate-200 p-10 text-sm text-slate-600">
            <Loader2 className="h-4 w-4 animate-spin text-[#0f766e]" />
            Querying PostgreSQL 17 RLS boundary...
          </Card>
        )}

        {error && !loading && (
          <Card className="border-red-200 bg-red-50 p-6 text-sm text-red-700">
            {error}
          </Card>
        )}

        {data && !loading && (
          <>
            {/* Status & Mode Bar */}
            <Card className="flex flex-wrap items-center justify-between gap-3 border-slate-200 p-4">
              <div className="flex flex-wrap items-center gap-2">
                <Badge
                  variant={
                    data.mode === 'LIVE_POSTGRES_RLS' ? 'safe' : 'secondary'
                  }
                  className="font-mono text-[10px]"
                >
                  <Database className="h-3 w-3" />
                  {data.mode === 'LIVE_POSTGRES_RLS'
                    ? 'LIVE POSTGRES 17 RLS'
                    : 'SEEDED CONTRACT PREVIEW'}
                </Badge>
                <span className="font-mono text-xs font-bold text-slate-800">
                  {data.bankLabel}
                </span>
                <span className="text-xs text-slate-500">
                  Token: <code className="font-mono">{data.shareToken}</code>
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {/* Role Toggle */}
                <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1">
                  <button
                    type="button"
                    onClick={() => setRoleView('banker')}
                    className={`inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-md px-3 text-xs font-bold ${
                      roleView === 'banker'
                        ? 'bg-[#0f766e] text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <EyeOff className="h-3.5 w-3.5" />
                    Banker Redacted (RLS)
                  </button>
                  <button
                    type="button"
                    onClick={() => setRoleView('importer')}
                    className={`inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-md px-3 text-xs font-bold ${
                      roleView === 'importer'
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Importer Vault
                  </button>
                </div>

                <Button
                  variant="secondary"
                  size="sm"
                  disabled={verifying || !p}
                  onClick={() => handleVerifySeal(false)}
                  className="min-h-[38px]"
                >
                  {verifying ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <ShieldCheck className="h-3.5 w-3.5 text-[#0f766e]" />
                  )}
                  Verify SHA-256
                </Button>

                <Button
                  variant="secondary"
                  size="sm"
                  disabled={verifying || !p}
                  onClick={() => handleVerifySeal(true)}
                  className="min-h-[38px] border-amber-200 text-amber-800 hover:border-amber-500"
                >
                  <AlertTriangle className="h-3.5 w-3.5" />
                  Test 1¢ Tamper
                </Button>

                {data.isRevoked ? (
                  <Button
                    size="sm"
                    disabled={togglingRevoke}
                    onClick={() => handleToggleRevoke('restore')}
                    className="min-h-[38px] bg-[#0f766e] text-white hover:bg-[#0d625c]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Restore Access
                  </Button>
                ) : (
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={togglingRevoke}
                    onClick={() => handleToggleRevoke('revoke')}
                    className="min-h-[38px] border-red-200 text-red-700 hover:border-red-500 hover:text-red-800"
                  >
                    <Lock className="h-3.5 w-3.5" />
                    Revoke Access Now
                  </Button>
                )}
              </div>
            </Card>

            {/* SHA-256 Verification Banner */}
            {verifyRes && (
              <div
                className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-4 py-3 text-xs ${
                  verifyRes.verified
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                    : 'border-red-300 bg-red-50 text-red-900'
                }`}
              >
                <div className="flex items-center gap-2 font-bold">
                  {verifyRes.verified ? (
                    <CheckCircle2 className="h-4 w-4 text-[#0f766e]" />
                  ) : (
                    <ShieldAlert className="h-4 w-4 text-red-600" />
                  )}
                  {verifyRes.verified
                    ? 'SHA-256 VERIFIED · ZERO TAMPERING DETECTED'
                    : verifyRes.tamperSimulated
                      ? 'TAMPER TEST PASSED · +1¢ MUTATION IMMEDIATELY INVALIDATED HASH'
                      : 'HASH MISMATCH · POSSIBLE TAMPERING'}
                </div>
                <code className="font-mono text-[11px] break-all">
                  {verifyRes.recomputedHash}
                </code>
              </div>
            )}

            {/* Direct Table Probe Proof */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-900 px-4 py-3 font-mono text-xs text-slate-100">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400" />
                <span>
                  Direct <code className="text-emerald-300">anon</code> probe: <strong>GET /rest/lc_simulations?select=private_gross_margin_bps</strong>
                </span>
              </div>
              <span className="rounded bg-red-900/60 px-2 py-0.5 text-[11px] font-bold text-red-200">
                HTTP {data.directTableProbe.status} · {data.directTableProbe.code}: {data.directTableProbe.message}
              </span>
            </div>

            {/* Revoked State */}
            {roleView === 'banker' && !data.bankerView.allowed && (
              <Card className="border-red-200 bg-red-50 p-8 text-center">
                <ShieldAlert className="mx-auto h-10 w-10 text-red-600" />
                <h2 className="mt-3 text-lg font-extrabold text-red-900">
                  403 / 0 Rows Returned by PostgreSQL RLS
                </h2>
                <p className="mx-auto mt-1 max-w-lg text-xs text-red-800">
                  Access token was revoked (<code>revoked_at</code> set in <code>public.banker_deal_rooms</code>). The database function <code>private.fetch_redacted_deal_room</code> now refuses every banker query immediately.
                </p>
              </Card>
            )}

            {/* Active Split View */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              {/* Public / Verified Covenant Proof */}
              {p && (roleView === 'importer' || data.bankerView.allowed) && (
                <Card className="border-slate-200 p-5 lg:col-span-7">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
                    <div>
                      <h2 className="text-base font-bold text-slate-900">
                        Banker-Verifiable Covenant Proof ({p.lc_reference})
                      </h2>
                      <p className="text-xs text-slate-500">
                        Corridor: {p.corridor_code} ({p.currency_code}) · Tenor: {p.tenor_days}d · Tolerance: +{(p.tolerance_bps / 100).toFixed(0)}%
                      </p>
                    </div>
                    <Badge
                      variant={
                        p.covenant_status === 'SAFE'
                          ? 'safe'
                          : p.covenant_status === 'WATCHLIST'
                            ? 'watchlist'
                            : 'breach'
                      }
                    >
                      {p.covenant_status}
                    </Badge>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                      <p className="text-[10px] font-bold uppercase text-slate-500">Face LC</p>
                      <p className="mt-1 font-mono text-sm font-extrabold text-slate-900 tabular-nums">
                        {formatMoneyMinor(BigInt(p.lc_face_amount_minor), '$', false)}
                      </p>
                    </div>
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                      <p className="text-[10px] font-bold uppercase text-slate-500">Post-Shock DSCR</p>
                      <p className="mt-1 font-mono text-sm font-extrabold text-slate-900 tabular-nums">
                        {formatScaled(BigInt(Math.round(p.post_shock_dscr_bps / 100)), 2)}x
                      </p>
                    </div>
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                      <p className="text-[10px] font-bold uppercase text-slate-500">Breakeven FX</p>
                      <p className="mt-1 font-mono text-sm font-extrabold text-[#0f766e] tabular-nums">
                        {formatFxRate(BigInt(p.breakeven_fx_scaled), 2)}
                      </p>
                    </div>
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                      <p className="text-[10px] font-bold uppercase text-slate-500">Requested Ext.</p>
                      <p className="mt-1 font-mono text-sm font-extrabold text-slate-900 tabular-nums">
                        +{p.recommended_tenor_ext_days}d
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-3">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      Canonical SHA-256 Proof Seal
                    </p>
                    <p className="mt-1 break-all font-mono text-xs font-bold text-[#0f766e]">
                      {p.ledger_sha256_hash}
                    </p>
                  </div>

                  {p.auto_escalate_on_breach && p.covenant_status === 'BREACH' && (
                    <div className="mt-3 flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                      <span>
                        <strong>RLS Auto-Escalation Active:</strong> Policy automatically keeps this redacted covenant record reachable for the linked credit desk while status remains <code>BREACH</code>.
                      </span>
                    </div>
                  )}
                </Card>
              )}

              {/* Private Importer Secrets Panel */}
              <Card
                className={`p-5 lg:col-span-5 ${
                  roleView === 'banker'
                    ? 'border-slate-200 bg-slate-50'
                    : 'border-[#0f766e]/40 bg-emerald-50/30'
                }`}
              >
                <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                  <div className="flex items-center gap-2">
                    {roleView === 'banker' ? (
                      <Lock className="h-4 w-4 text-slate-600" />
                    ) : (
                      <Eye className="h-4 w-4 text-[#0f766e]" />
                    )}
                    <h2 className="text-sm font-bold text-slate-900 sm:text-base">
                      {roleView === 'banker'
                        ? 'Redacted Columns (Blocked by DB)'
                        : 'Private Importer Vault'}
                    </h2>
                  </div>
                  <Badge variant={roleView === 'banker' ? 'secondary' : 'safe'}>
                    {roleView === 'banker' ? 'RLS HIDDEN' : 'OWNER ONLY'}
                  </Badge>
                </div>

                {roleView === 'banker' ? (
                  <div className="mt-4 space-y-2.5">
                    {data.bankerView.redactedFields.map((field) => (
                      <div
                        key={field}
                        className="flex items-center justify-between rounded-lg border border-dashed border-slate-300 bg-white px-3 py-2.5 text-xs"
                      >
                        <code className="font-mono text-slate-700">{field}</code>
                        <span className="rounded bg-slate-900 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-300">
                          OMITTED BY POSTGRES
                        </span>
                      </div>
                    ))}
                    <p className="pt-1 text-[11px] leading-relaxed text-slate-600">
                      These 4 commercial secrets are never returned by <code>private.fetch_redacted_deal_room</code> and cannot be queried directly by <code>anon</code> (<code>HTTP {data.directTableProbe.status}</code> / <code>{data.directTableProbe.code}</code>).
                    </p>
                  </div>
                ) : data.importerVault.accessible ? (
                  <div className="mt-4 space-y-3 text-xs">
                    <div className="rounded-lg border border-slate-200 bg-white p-3">
                      <p className="text-[10px] font-bold uppercase text-slate-500">
                        private_gross_margin_bps
                      </p>
                      <p className="mt-0.5 font-mono text-base font-extrabold text-slate-900 tabular-nums">
                        {formatScaled(BigInt(data.importerVault.private_gross_margin_bps ?? 0), 2)}%
                      </p>
                    </div>
                    <div className="rounded-lg border border-slate-200 bg-white p-3">
                      <p className="text-[10px] font-bold uppercase text-slate-500">
                        private_cash_reserve_minor
                      </p>
                      <p className="mt-0.5 font-mono text-base font-extrabold text-slate-900 tabular-nums">
                        {formatMoneyMinor(
                          BigInt(data.importerVault.private_cash_reserve_minor ?? '0'),
                          '',
                          false
                        )}{' '}
                        (local)
                      </p>
                    </div>
                    <div className="rounded-lg border border-slate-200 bg-white p-3">
                      <p className="text-[10px] font-bold uppercase text-slate-500">
                        private_supplier_unit_cost_minor
                      </p>
                      <p className="mt-0.5 font-mono text-base font-extrabold text-slate-900 tabular-nums">
                        {formatMoneyMinor(
                          BigInt(data.importerVault.private_supplier_unit_cost_minor ?? '0'),
                          '$',
                          true
                        )}{' '}
                        / unit
                      </p>
                    </div>
                    <div className="rounded-lg border border-slate-200 bg-white p-3">
                      <p className="text-[10px] font-bold uppercase text-slate-500">
                        private_internal_notes
                      </p>
                      <p className="mt-1 text-slate-700">
                        {data.importerVault.private_internal_notes}
                      </p>
                    </div>
                  </div>
                ) : (
                  <p className="mt-4 text-xs text-slate-600">
                    Your browser session does not own this private Importer Vault.
                  </p>
                )}
              </Card>
            </div>

            {/* Collapsible Live SQL / RLS Response Payload */}
            <Card className="border-slate-200">
              <button
                type="button"
                onClick={() => setShowPayload((prev) => !prev)}
                className="flex w-full cursor-pointer items-center justify-between px-5 py-3 text-left text-xs font-bold text-slate-900"
              >
                <span>Inspect Live SQL / RLS Response Payload</span>
                {showPayload ? (
                  <ChevronUp className="h-4 w-4 text-slate-500" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-slate-500" />
                )}
              </button>
              {showPayload && (
                <pre className="max-h-80 overflow-auto border-t border-slate-200 bg-slate-900 p-4 font-mono text-[11px] leading-relaxed text-emerald-200">
                  {JSON.stringify(
                    {
                      policyEvaluated: data.bankerView.policyEvaluated,
                      rowsReturned: data.bankerView.rowsReturned,
                      redactedFields: data.bankerView.redactedFields,
                      directTableProbe: data.directTableProbe,
                      payload: data.bankerView.payload,
                    },
                    null,
                    2
                  )}
                </pre>
              )}
            </Card>
          </>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}

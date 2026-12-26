'use client';

import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FileScan,
  Layers,
  Loader2,
  ShieldAlert,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { COUNTRY_BASELINES } from '@/data/country-baselines';
import { formatMoneyMinor } from '@/lib/finance-engine';
import { MT700_FIXTURES, type ParsedLcDraft } from '@/lib/mt700-parser';
import type { UiLang } from './SiteChrome';

interface ExtractApiResponse {
  extracted: ParsedLcDraft;
  cacheHit: boolean;
  bedrockMeta: {
    modelId: string;
    inputTokens: number;
    outputTokens: number;
    latencyMs: number;
  } | null;
  notice: string | null;
}

interface Mt700ScannerDrawerProps {
  open: boolean;
  onClose: () => void;
  lang: UiLang;
  onApplyExtracted: (draft: ParsedLcDraft, cacheHit: boolean) => void;
}

export function Mt700ScannerDrawer({
  open,
  onClose,
  lang,
  onApplyExtracted,
}: Mt700ScannerDrawerProps) {
  const router = useRouter();
  const [rawText, setRawText] = useState(MT700_FIXTURES[0]!.rawText);
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [sendingPortfolio, setSendingPortfolio] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [response, setResponse] = useState<ExtractApiResponse | null>(null);

  if (!open) return null;

  async function handleSendToPortfolio(draft: ParsedLcDraft) {
    setSendingPortfolio(true);
    try {
      const country = COUNTRY_BASELINES[draft.corridorCode];
      const amountUsd = Math.max(5000, Math.round(Number(draft.faceAmountUsdCents) / 100));
      const res = await fetch('/api/portfolio', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          corridorCode: draft.corridorCode,
          lcReference: draft.lcReference,
          supplierLabel: draft.portOfLoading.slice(0, 60) || 'Scanned Supplier',
          currencyCode: country.currencyCode,
          lcAmountUsd: amountUsd,
          toleranceBps: Math.min(2000, draft.toleranceBps),
          maturityDay: Math.min(165, Math.max(20, draft.tenorDays)),
          freightUsd: 6500,
          dutyVatBps: Number(country.customsDutyBps),
          localLcRateBps: Number(country.baseBorrowingRateBps),
        }),
      });
      if (res.ok) {
        onClose();
        router.push('/portfolio');
      }
    } finally {
      setSendingPortfolio(false);
    }
  }

  function friendlyNotice(notice: string): string {
    if (notice.includes('Error 002') || notice.includes('not allowed for this account')) {
      return lang === 'bn'
        ? 'Tier 1 ডিটারমিনিস্টিক SWIFT পার্সার সক্রিয় আছে (অ্যাকাউন্ট-লেভেল Bedrock Nova অ্যাক্সেস অনুমোদনের অপেক্ষায়)।'
        : 'Tier 1 Deterministic SWIFT parser active (live Bedrock Nova pending AWS account unlock).';
    }
    return notice;
  }

  async function handleScan(overrideText?: string) {
    setLoading(true);
    setError(null);
    try {
      let res: Response;
      if (file && !overrideText) {
        const fd = new FormData();
        fd.append('file', file);
        if (rawText.trim()) fd.append('text', rawText);
        res = await fetch('/api/lc/extract', { method: 'POST', body: fd });
      } else {
        res = await fetch('/api/lc/extract', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ text: overrideText ?? rawText }),
        });
      }
      const data = (await res.json()) as ExtractApiResponse & { error?: string };
      if (!res.ok) {
        setError(data.error ?? 'Extraction failed.');
        return;
      }
      setResponse(data);
    } catch {
      setError('Network error while scanning LC draft.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/45 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="SWIFT MT700 and Proforma Invoice Scanner"
    >
      <div className="flex h-full w-full max-w-2xl flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-[#0f766e]">
              <FileScan className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                {lang === 'bn'
                  ? 'SWIFT MT700 ও ইনভয়েস স্ক্যানার'
                  : 'SWIFT MT700 & Proforma Invoice Scanner'}
              </h2>
              <p className="text-[11px] text-slate-500">
                AI reads clauses (Bedrock Nova Lite); BigInt engine prices risk.
              </p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            aria-label="Close scanner"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {/* 3 One-Click Authentic Fixtures */}
          <div>
            <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              {lang === 'bn' ? '১-ক্লিক স্যাম্পল ডকুমেন্ট' : 'One-Click Authentic Samples'}
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {MT700_FIXTURES.map((fx) => (
                <button
                  key={fx.id}
                  type="button"
                  onClick={() => {
                    setFile(null);
                    setRawText(fx.rawText);
                    handleScan(fx.rawText);
                  }}
                  className="cursor-pointer rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-left transition-colors hover:border-[#0f766e] hover:bg-emerald-50/40"
                >
                  <span className="block text-xs font-bold text-slate-900">
                    {lang === 'bn' ? fx.bnLabel : fx.label}
                  </span>
                  <span className="mt-1 inline-block rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-amber-800">
                    {fx.tag}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Paste or Upload */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="mt700-text"
                className="text-xs font-bold text-slate-800"
              >
                {lang === 'bn' ? 'MT700 টেক্সট পেস্ট করুন' : 'Paste raw SWIFT MT700 or Proforma text'}
              </label>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:border-[#0f766e] hover:text-[#0f766e]">
                <Upload className="h-3 w-3" />
                {file ? file.name.slice(0, 20) : 'Upload PDF / Image'}
                <input
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg,.txt"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0] ?? null;
                    setFile(f);
                  }}
                />
              </label>
            </div>
            <textarea
              id="mt700-text"
              rows={7}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 p-3 font-mono text-[11px] leading-relaxed text-slate-800 focus:border-[#0f766e] focus:bg-white focus:outline-none"
              placeholder=":20:LCBD2027-..."
            />
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] text-slate-500">
                Max 4 MB PDF/PNG/JPG. Cached by SHA-256 in Postgres.
              </span>
              <Button
                size="sm"
                onClick={() => handleScan()}
                disabled={loading}
                className="min-h-[38px] bg-[#0f766e] text-white hover:bg-[#0d625c]"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Scanning...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-3.5 w-3.5" />
                    Extract &amp; Audit Clauses
                  </>
                )}
              </Button>
            </div>
          </div>

          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </div>
          )}

          {/* Extracted Results + Verbatim Clause Citations */}
          {response && (
            <div className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/40 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-[#0f766e]" />
                  <span className="text-xs font-bold text-slate-900">
                    {response.extracted.lcReference} ({response.extracted.corridorCode})
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge variant="safe" className="font-mono text-[10px]">
                    {response.extracted.extractionEngine === 'BEDROCK_NOVA_LITE'
                      ? 'Bedrock Nova Lite'
                      : response.extracted.extractionEngine === 'DETERMINISTIC_MT700'
                        ? 'Deterministic MT700'
                        : 'Hybrid Fallback'}
                  </Badge>
                  {response.cacheHit && (
                    <Badge variant="secondary" className="font-mono text-[10px]">
                      SHA-256 Cache Hit ($0.00)
                    </Badge>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
                <div className="rounded-md border border-slate-200 bg-white p-2">
                  <p className="text-[10px] font-bold uppercase text-slate-500">Face LC</p>
                  <p className="font-mono font-bold text-slate-900 tabular-nums">
                    {formatMoneyMinor(BigInt(response.extracted.faceAmountUsdCents), '$', false)}
                  </p>
                </div>
                <div className="rounded-md border border-slate-200 bg-white p-2">
                  <p className="text-[10px] font-bold uppercase text-slate-500">39A Tolerance</p>
                  <p className="font-mono font-bold text-amber-700 tabular-nums">
                    +{(response.extracted.toleranceBps / 100).toFixed(0)}%
                  </p>
                </div>
                <div className="rounded-md border border-slate-200 bg-white p-2">
                  <p className="text-[10px] font-bold uppercase text-slate-500">Max Draw</p>
                  <p className="font-mono font-bold text-slate-900 tabular-nums">
                    {formatMoneyMinor(BigInt(response.extracted.maxDrawUsdCents), '$', false)}
                  </p>
                </div>
                <div className="rounded-md border border-slate-200 bg-white p-2">
                  <p className="text-[10px] font-bold uppercase text-slate-500">Tenor</p>
                  <p className="font-mono font-bold text-slate-900 tabular-nums">
                    {response.extracted.tenorDays} Days
                  </p>
                </div>
              </div>

              {response.extracted.clauses.length > 0 && (
                <div className="space-y-2">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-600">
                    Verbatim Risk Clauses Detected ({response.extracted.clauses.length})
                  </p>
                  {response.extracted.clauses.map((c, idx) => (
                    <div
                      key={`${c.field}-${idx}`}
                      className="rounded-lg border border-slate-200 bg-white p-2.5 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 font-bold text-slate-900">
                          {c.severity === 'HIGH' ? (
                            <ShieldAlert className="h-3.5 w-3.5 text-red-600" />
                          ) : (
                            <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
                          )}
                          {c.label}
                        </span>
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-700">
                          {c.field}
                        </span>
                      </div>
                      <p className="mt-1 rounded bg-slate-50 px-2 py-1 font-mono text-[11px] text-slate-600">
                        &ldquo;{c.quote}&rdquo;
                      </p>
                    </div>
                  ))}
                </div>
              )}

              {response.notice && (
                <p className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] text-slate-600">
                  {friendlyNotice(response.notice)}
                </p>
              )}

              <div className="flex flex-col gap-2 sm:flex-row">
                <Button
                  className="min-h-[42px] flex-1 bg-[#0f766e] text-white hover:bg-[#0d625c]"
                  onClick={() => {
                    onApplyExtracted(response.extracted, response.cacheHit);
                    onClose();
                  }}
                >
                  Apply to BigInt Engine
                </Button>
                <Button
                  variant="secondary"
                  disabled={sendingPortfolio}
                  className="min-h-[42px]"
                  onClick={() => handleSendToPortfolio(response.extracted)}
                >
                  {sendingPortfolio ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Layers className="h-3.5 w-3.5 text-[#0f766e]" />
                  )}
                  Send to Portfolio Radar
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

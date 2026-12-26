import { z } from 'zod';
import { getAdminPool, isDirectDbConfigured } from '@/lib/db';
import { DEFAULT_PORTFOLIO_ITEMS, type PortfolioLcItem } from '@/lib/portfolio-engine';
import { CORRIDOR_CODES } from '@/lib/types';
import { attachSessionCookie, getOrCreateSessionId } from '@/lib/session';

const AddPortfolioSchema = z.object({
  corridorCode: z.enum(CORRIDOR_CODES),
  lcReference: z.string().min(2).max(40),
  supplierLabel: z.string().min(2).max(80),
  currencyCode: z.string().min(3).max(3),
  lcAmountUsd: z.number().min(5000).max(5_000_000),
  toleranceBps: z.number().int().min(0).max(2000).default(0),
  maturityDay: z.number().int().min(10).max(170),
  freightUsd: z.number().min(500).max(500_000).default(6000),
  dutyVatBps: z.number().int().min(0).max(5000).default(1500),
  localLcRateBps: z.number().int().min(100).max(3000).default(1100),
});

function serializeItem(item: PortfolioLcItem) {
  return {
    id: item.id,
    corridorCode: item.corridorCode,
    lcReference: item.lcReference,
    supplierLabel: item.supplierLabel,
    currencyCode: item.currencyCode,
    lcAmountUsdCents: item.lcAmountUsdCents.toString(),
    toleranceBps: item.toleranceBps,
    maturityDay: item.maturityDay,
    freightUsdCents: item.freightUsdCents.toString(),
    dutyVatBps: item.dutyVatBps,
    localLcRateBps: item.localLcRateBps,
    extensionDays: item.extensionDays ?? 0,
  };
}

export async function GET() {
  const { sessionId, isNew } = await getOrCreateSessionId();
  const headers = new Headers({ 'content-type': 'application/json' });
  attachSessionCookie(headers, sessionId, isNew);

  if (!isDirectDbConfigured()) {
    return new Response(
      JSON.stringify({
        persisted: false,
        items: DEFAULT_PORTFOLIO_ITEMS.map(serializeItem),
      }),
      { status: 200, headers }
    );
  }

  try {
    const pool = await getAdminPool();
    const res = await pool.query<{
      id: string;
      corridor_code: PortfolioLcItem['corridorCode'];
      lc_reference: string;
      supplier_label: string;
      currency_code: string;
      lc_amount_usd_cents: string;
      tolerance_bps: number;
      maturity_day: number;
      freight_usd_cents: string;
      duty_vat_bps: number;
      local_lc_rate_bps: number;
      extension_days: 0 | 30 | 60;
    }>(
      `select id, corridor_code, lc_reference, supplier_label, currency_code,
              lc_amount_usd_cents, tolerance_bps, maturity_day, freight_usd_cents,
              duty_vat_bps, local_lc_rate_bps, extension_days
       from public.lc_portfolio_items
       where importer_session_id = $1
       order by maturity_day asc`,
      [sessionId]
    );

    if (res.rows.length === 0) {
      // Seed realistic 4-LC portfolio into Postgres for zero-friction first visit
      for (const item of DEFAULT_PORTFOLIO_ITEMS) {
        await pool.query(
          `insert into public.lc_portfolio_items (
            importer_session_id, corridor_code, lc_reference, supplier_label,
            currency_code, lc_amount_usd_cents, tolerance_bps, maturity_day,
            freight_usd_cents, duty_vat_bps, local_lc_rate_bps, extension_days
          ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,0)`,
          [
            sessionId,
            item.corridorCode,
            item.lcReference,
            item.supplierLabel,
            item.currencyCode,
            item.lcAmountUsdCents.toString(),
            item.toleranceBps,
            item.maturityDay,
            item.freightUsdCents.toString(),
            item.dutyVatBps,
            item.localLcRateBps,
          ]
        );
      }
      const seeded = await pool.query<{
        id: string;
        corridor_code: PortfolioLcItem['corridorCode'];
        lc_reference: string;
        supplier_label: string;
        currency_code: string;
        lc_amount_usd_cents: string;
        tolerance_bps: number;
        maturity_day: number;
        freight_usd_cents: string;
        duty_vat_bps: number;
        local_lc_rate_bps: number;
        extension_days: 0 | 30 | 60;
      }>(
        `select id, corridor_code, lc_reference, supplier_label, currency_code,
                lc_amount_usd_cents, tolerance_bps, maturity_day, freight_usd_cents,
                duty_vat_bps, local_lc_rate_bps, extension_days
         from public.lc_portfolio_items
         where importer_session_id = $1
         order by maturity_day asc`,
        [sessionId]
      );
      return new Response(
        JSON.stringify({
          persisted: true,
          items: seeded.rows.map((r) => ({
            id: r.id,
            corridorCode: r.corridor_code,
            lcReference: r.lc_reference,
            supplierLabel: r.supplier_label,
            currencyCode: r.currency_code,
            lcAmountUsdCents: r.lc_amount_usd_cents,
            toleranceBps: r.tolerance_bps,
            maturityDay: r.maturity_day,
            freightUsdCents: r.freight_usd_cents,
            dutyVatBps: r.duty_vat_bps,
            localLcRateBps: r.local_lc_rate_bps,
            extensionDays: r.extension_days,
          })),
        }),
        { status: 200, headers }
      );
    }

    return new Response(
      JSON.stringify({
        persisted: true,
        items: res.rows.map((r) => ({
          id: r.id,
          corridorCode: r.corridor_code,
          lcReference: r.lc_reference,
          supplierLabel: r.supplier_label,
          currencyCode: r.currency_code,
          lcAmountUsdCents: r.lc_amount_usd_cents,
          toleranceBps: r.tolerance_bps,
          maturityDay: r.maturity_day,
          freightUsdCents: r.freight_usd_cents,
          dutyVatBps: r.duty_vat_bps,
          localLcRateBps: r.local_lc_rate_bps,
          extensionDays: r.extension_days,
        })),
      }),
      { status: 200, headers }
    );
  } catch {
    return new Response(
      JSON.stringify({
        persisted: false,
        items: DEFAULT_PORTFOLIO_ITEMS.map(serializeItem),
      }),
      { status: 200, headers }
    );
  }
}

export async function POST(request: Request) {
  const { sessionId, isNew } = await getOrCreateSessionId();
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'Invalid JSON.' }, { status: 400 });
  }
  const parsed = AddPortfolioSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: 'Invalid LC fields.' }, { status: 400 });
  }

  const d = parsed.data;
  const amountCents = BigInt(Math.round(d.lcAmountUsd * 100));
  const freightCents = BigInt(Math.round(d.freightUsd * 100));
  const headers = new Headers({ 'content-type': 'application/json' });
  attachSessionCookie(headers, sessionId, isNew);

  if (!isDirectDbConfigured()) {
    return new Response(
      JSON.stringify({
        persisted: false,
        item: {
          id: `local-${Date.now()}`,
          corridorCode: d.corridorCode,
          lcReference: d.lcReference,
          supplierLabel: d.supplierLabel,
          currencyCode: d.currencyCode,
          lcAmountUsdCents: amountCents.toString(),
          toleranceBps: d.toleranceBps,
          maturityDay: d.maturityDay,
          freightUsdCents: freightCents.toString(),
          dutyVatBps: d.dutyVatBps,
          localLcRateBps: d.localLcRateBps,
          extensionDays: 0,
        },
      }),
      { status: 201, headers }
    );
  }

  try {
    const pool = await getAdminPool();
    const res = await pool.query<{ id: string }>(
      `insert into public.lc_portfolio_items (
        importer_session_id, corridor_code, lc_reference, supplier_label,
        currency_code, lc_amount_usd_cents, tolerance_bps, maturity_day,
        freight_usd_cents, duty_vat_bps, local_lc_rate_bps, extension_days
      ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,0)
      returning id`,
      [
        sessionId,
        d.corridorCode,
        d.lcReference,
        d.supplierLabel,
        d.currencyCode,
        amountCents.toString(),
        d.toleranceBps,
        d.maturityDay,
        freightCents.toString(),
        d.dutyVatBps,
        d.localLcRateBps,
      ]
    );
    return new Response(
      JSON.stringify({
        persisted: true,
        item: {
          id: res.rows[0]!.id,
          corridorCode: d.corridorCode,
          lcReference: d.lcReference,
          supplierLabel: d.supplierLabel,
          currencyCode: d.currencyCode,
          lcAmountUsdCents: amountCents.toString(),
          toleranceBps: d.toleranceBps,
          maturityDay: d.maturityDay,
          freightUsdCents: freightCents.toString(),
          dutyVatBps: d.dutyVatBps,
          localLcRateBps: d.localLcRateBps,
          extensionDays: 0,
        },
      }),
      { status: 201, headers }
    );
  } catch (err) {
    return Response.json(
      {
        error: 'Failed to save portfolio LC.',
        detail: err instanceof Error ? err.message.slice(0, 120) : 'DB error',
      },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const { sessionId } = await getOrCreateSessionId();
  const url = new URL(request.url);
  const id = url.searchParams.get('id');
  if (!id) {
    return Response.json({ error: 'Missing id.' }, { status: 400 });
  }
  if (!isDirectDbConfigured() || id.startsWith('local-') || id.startsWith('lc-')) {
    return Response.json({ persisted: false, deleted: true });
  }
  try {
    const pool = await getAdminPool();
    await pool.query(
      'delete from public.lc_portfolio_items where id = $1 and importer_session_id = $2',
      [id, sessionId]
    );
    return Response.json({ persisted: true, deleted: true });
  } catch {
    return Response.json({ error: 'Delete failed.' }, { status: 500 });
  }
}

import { getAdminPool, isDirectDbConfigured } from '@/lib/db';
import { getOrCreateSessionId } from '@/lib/session';

export async function POST(
  request: Request,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  const { sessionId } = await getOrCreateSessionId();
  const url = new URL(request.url);
  const action = url.searchParams.get('action') === 'restore' ? 'restore' : 'revoke';

  if (!isDirectDbConfigured()) {
    return Response.json({
      persisted: false,
      action,
      revoked: action === 'revoke',
      notice: 'Preview simulation only (no Postgres relay attached locally).',
    });
  }

  try {
    const pool = await getAdminPool();
    const roomRes = await pool.query<{
      importer_session_id: string;
      is_demo: boolean;
    }>(
      'select importer_session_id, is_demo from public.banker_deal_rooms where share_token = $1 limit 1',
      [token]
    );
    const room = roomRes.rows[0];
    if (!room) {
      return Response.json({ error: 'Deal Room not found.' }, { status: 404 });
    }

    // Ownership guard: only the owning session or demo room inspection controls can toggle
    if (!room.is_demo && room.importer_session_id !== sessionId) {
      return Response.json({ error: 'Unauthorized session.' }, { status: 403 });
    }

    if (action === 'restore') {
      await pool.query(
        'update public.banker_deal_rooms set revoked_at = null, expires_at = now() + interval \'24 hours\' where share_token = $1',
        [token]
      );
      return Response.json({ persisted: true, action: 'restore', revoked: false });
    }

    const upd = await pool.query<{ revoked_at: string }>(
      'update public.banker_deal_rooms set revoked_at = now() where share_token = $1 returning revoked_at',
      [token]
    );

    return Response.json({
      persisted: true,
      action: 'revoke',
      revoked: true,
      revokedAt: upd.rows[0]?.revoked_at ?? new Date().toISOString(),
    });
  } catch (err) {
    return Response.json(
      {
        error: 'Failed to update revocation state.',
        detail: err instanceof Error ? err.message.slice(0, 120) : 'DB error',
      },
      { status: 500 }
    );
  }
}

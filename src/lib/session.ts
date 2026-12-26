import { randomUUID } from 'crypto';
import { cookies } from 'next/headers';

export const SESSION_COOKIE_NAME = 'lcradar_sid';

export async function getOrCreateSessionId(): Promise<{
  sessionId: string;
  isNew: boolean;
}> {
  const store = await cookies();
  const existing = store.get(SESSION_COOKIE_NAME)?.value;
  if (existing && /^[a-zA-Z0-9-]{16,64}$/.test(existing)) {
    return { sessionId: existing, isNew: false };
  }
  return { sessionId: `anon-${randomUUID()}`, isNew: true };
}

export function attachSessionCookie(
  headers: Headers,
  sessionId: string,
  isNew: boolean
): void {
  if (!isNew) return;
  const isProd = process.env.NODE_ENV === 'production';
  const attrs = [
    `${SESSION_COOKIE_NAME}=${sessionId}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${60 * 60 * 24 * 30}`,
    ...(isProd ? ['Secure'] : []),
  ];
  headers.append('Set-Cookie', attrs.join('; '));
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    return forwarded.split(',')[0]?.trim() || 'unknown';
  }
  return request.headers.get('x-real-ip') || 'local';
}

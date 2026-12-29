import { userRef } from './log';
import { clientIdFromHeaders } from './rate-limit';

type HeaderSource =
  | { get(name: string): string | null | undefined }
  | Record<string, unknown>
  | null
  | undefined;

export interface AuthEventOptions {
  /** Account the event concerns; logged only as a keyed reference, never the address. */
  email?: string | null;
  /** Request headers (a Headers object or NextAuth's plain header record) for client IP and user agent. */
  headers?: HeaderSource;
  /** Short machine-readable cause, e.g. "bad_password". */
  reason?: string;
  /** Warn for failures and denials so they are easy to filter. */
  level?: 'info' | 'warn';
  /** Small non-sensitive extras such as a count. Never pass passwords, tokens or addresses. */
  meta?: Record<string, string | number | boolean>;
}

function headerLookup(headers: HeaderSource): (name: string) => string | undefined {
  if (!headers) return () => undefined;
  if (typeof (headers as { get?: unknown }).get === 'function') {
    return (name) => (headers as { get(n: string): string | null | undefined }).get(name) ?? undefined;
  }
  return (name) => {
    const value = (headers as Record<string, unknown>)[name];
    const first = Array.isArray(value) ? value[0] : value;
    return typeof first === 'string' ? first : undefined;
  };
}

function cleanUserAgent(value: string | undefined): string | undefined {
  if (!value) return undefined;
  // Strip control characters so a crafted header cannot forge extra log lines.
  return value.replace(/[\u0000-\u001f\u007f]/g, ' ').slice(0, 160);
}

/**
 * Write one structured, single-line JSON record for an authentication event so it can be searched in
 * the hosting provider's log viewer (filter on `"type":"auth"`). Contains no secrets or raw addresses.
 */
export function logAuthEvent(event: string, options: AuthEventOptions = {}): void {
  const get = headerLookup(options.headers);
  const record: Record<string, unknown> = {
    ts: new Date().toISOString(),
    type: 'auth',
    event,
  };
  if (options.email !== undefined) record.user = userRef(options.email);
  if (options.headers) {
    record.ip = clientIdFromHeaders(get);
    const ua = cleanUserAgent(get('user-agent'));
    if (ua) record.ua = ua;
  }
  if (options.reason) record.reason = options.reason;
  if (options.meta) Object.assign(record, options.meta);

  const line = JSON.stringify(record);
  if (options.level === 'warn') console.warn(line);
  else console.log(line);
}

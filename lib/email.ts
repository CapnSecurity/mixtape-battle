import { isValidEmail } from './input-sanitization';

/** Canonical form used for every stored and looked-up address: trimmed and lower-cased. */
export function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

/** Normalised address when `value` is a valid email, otherwise null. */
export function parseEmail(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const email = normalizeEmail(value);
  return isValidEmail(email) ? email : null;
}

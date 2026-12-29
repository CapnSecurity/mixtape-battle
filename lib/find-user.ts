import type { PrismaClient } from '@prisma/client';
import { prisma } from './prisma';
import { normalizeEmail } from './email';

/**
 * Look a user up by email regardless of how it was typed. Stored addresses are lower-case, but the
 * case-insensitive fallback keeps legacy mixed-case rows reachable. Pass a transaction client as `db`
 * to run the lookups inside it.
 */
export async function findUserByEmail(email: string, db: Pick<PrismaClient, 'user'> = prisma) {
  const normalized = normalizeEmail(email);
  const exact = await db.user.findUnique({ where: { email: normalized } });
  if (exact) return exact;
  return db.user.findFirst({ where: { email: { equals: normalized, mode: 'insensitive' } } });
}

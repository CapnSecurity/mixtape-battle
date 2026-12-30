import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { rateLimiters } from '@/lib/rate-limit';
import { sanitizeError, logError } from '@/lib/error-handler';
import { readJsonObject } from '@/lib/http';
import { logAuthEvent } from '@/lib/auth-log';
import { parseEmail } from '@/lib/email';
import { findUserByEmail } from '@/lib/find-user';
import { createPasswordResetToken, sendPasswordResetEmail } from '@/lib/password-reset';

const MAX_REQUESTS_PER_EMAIL_PER_HOUR = 3;

async function processRequest(email: string, headers: Headers): Promise<void> {
  const user = await findUserByEmail(email);
  if (!user?.email) {
    logAuthEvent('reset_target_not_found', { email, headers, reason: 'no_such_user', level: 'warn', meta: { requestedBy: 'self' } });
    return;
  }

  // Per-account cap so one address cannot be used to flood a user's inbox from many IPs.
  const recent = await prisma.passwordReset.count({
    where: { email: user.email, createdAt: { gt: new Date(Date.now() - 60 * 60 * 1000) } },
  });
  if (recent >= MAX_REQUESTS_PER_EMAIL_PER_HOUR) {
    logAuthEvent('reset_throttled', { email, headers, reason: 'per_account_limit', level: 'warn' });
    return;
  }

  const token = await createPasswordResetToken(user.email);
  logAuthEvent('reset_requested', { email, headers, meta: { requestedBy: 'self' } });
  await sendPasswordResetEmail(user.email, token);
  logAuthEvent('reset_email_sent', { email, headers });
}

export async function POST(req: NextRequest) {
  try {
    const rateLimitResult = await rateLimiters.passwordReset(req);
    if (!rateLimitResult.success) return rateLimitResult.response;

    const body = await readJsonObject(req);
    if (body instanceof NextResponse) return body;

    const email = parseEmail(body.email);
    if (!email) {
      return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
    }

    // Work continues after responding so response time does not reveal whether the account exists.
    processRequest(email, req.headers).catch((error) => logError('[FORGOT-PASSWORD]', error));

    return NextResponse.json({ ok: true });
  } catch (error: any) {
    logError('[FORGOT-PASSWORD]', error);
    return NextResponse.json(
      { error: sanitizeError(error, 'Unable to process your request. Please try again.') },
      { status: 500 }
    );
  }
}

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { randomBytes } from 'crypto';
import { createPasswordResetToken, sendPasswordResetEmail } from '@/lib/password-reset';
import { rateLimiters } from '@/lib/rate-limit';
import { sanitizeError, logError, ErrorMessages } from '@/lib/error-handler';
import { verifyCsrfToken, csrfErrorResponse } from '@/lib/csrf';
import { readJsonObject } from '@/lib/http';
import { userRef } from '@/lib/log';
import { logAuthEvent } from '@/lib/auth-log';
import { parseEmail } from '@/lib/email';
import { findUserByEmail } from '@/lib/find-user';

export async function POST(req: NextRequest) {
  try {
    console.log("[SEND-RESET] Request received");
    
    // Rate limit check - prevent password reset spam
    const rateLimitResult = await rateLimiters.passwordReset(req);
    if (!rateLimitResult.success) {
      console.log("[SEND-RESET] Rate limit exceeded");
      return rateLimitResult.response;
    }
    
    // Check if user is admin
    const session = await getServerSession(authOptions);
    if (!session?.user || !(session.user as any).isAdmin) {
      console.log("[SEND-RESET] Unauthorized - not admin");
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await readJsonObject(req);
    if (body instanceof NextResponse) return body;

    // Verify CSRF token
    if (!verifyCsrfToken(req, body)) {
      console.log('[SEND-RESET] Invalid CSRF token');
      return csrfErrorResponse();
    }

    const email = parseEmail(body.email);
    if (!email) {
      return NextResponse.json({ error: 'Invalid email' }, { status: 400 });
    }
    const adminEmail = session.user.email ?? null;

    // Check if user exists
    const user = await findUserByEmail(email);
    if (!user) {
      logAuthEvent('reset_target_not_found', { email, headers: req.headers, reason: 'no_such_user', level: 'warn', meta: { requestedBy: userRef(adminEmail) } });
      // Return success anyway to prevent account enumeration
      // Timing attack mitigation: still generate token and do work
      const dummyToken = randomBytes(32).toString('hex');
      await new Promise(resolve => setTimeout(resolve, Math.random() * 100 + 50)); // Random delay 50-150ms
      return NextResponse.json({ ok: true });
    }

    const token = await createPasswordResetToken(user.email ?? email);
    logAuthEvent('reset_requested', { email, headers: req.headers, meta: { requestedBy: userRef(adminEmail) } });

    await sendPasswordResetEmail(email, token);
    logAuthEvent('reset_email_sent', { email, headers: req.headers });
    return NextResponse.json({ ok: true });
  } catch (error: any) {
    logError('[SEND-RESET]', error);
    return NextResponse.json(
      { error: sanitizeError(error, 'Failed to send password reset email') },
      { status: 500 }
    );
  }
}

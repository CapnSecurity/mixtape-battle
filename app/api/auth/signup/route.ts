import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '../../../../lib/prisma';
import bcrypt from 'bcryptjs';
import { rateLimiters } from '@/lib/rate-limit';
import { validatePassword } from '@/lib/password-validation';
import { sanitizeError, logError, ErrorMessages } from '@/lib/error-handler';
import { logAuthEvent } from '@/lib/auth-log';
import { parseEmail } from '@/lib/email';
import { findUserByEmail } from '@/lib/find-user';
import { readJsonObject } from '@/lib/http';

export async function POST(req: NextRequest) {
  try {
    // Rate limit signup to prevent account creation spam
    const rateLimitResult = await rateLimiters.auth(req);
    if (!rateLimitResult.success) {
      console.log("[SIGNUP] Rate limit exceeded");
      return rateLimitResult.response;
    }

    // Public registration is opt-in; otherwise accounts are created via the invite flow
    // (/signup?token=... -> /api/invite/accept).
    if (process.env.ALLOW_PUBLIC_SIGNUP !== 'true') {
      console.log("[SIGNUP] Rejected: public signup is disabled");
      return NextResponse.json(
        { error: 'Public sign-up is disabled. Please use the link in your invitation email.' },
        { status: 403 }
      );
    }

    const body = await readJsonObject(req);
    if (body instanceof NextResponse) return body;
    const { password } = body;
    const email = parseEmail(body.email);

    if (!email || typeof password !== 'string' || !password) {
      return NextResponse.json({ error: 'Valid email and password required' }, { status: 400 });
    }

    // Validate password strength
    const passwordValidation = validatePassword(password);
    if (!passwordValidation.isValid) {
      logAuthEvent('password_rejected', { email, headers: req.headers, reason: 'does_not_meet_requirements', level: 'warn', meta: { failedRules: passwordValidation.errors.length, method: 'signup' } });
      return NextResponse.json({ 
        error: 'Password does not meet requirements',
        details: passwordValidation.errors 
      }, { status: 400 });
    }
    
    const existing = await findUserByEmail(email);
    if (existing) {
      // Use generic message to prevent account enumeration
      return NextResponse.json({ error: 'Unable to create account. Email may already be registered.' }, { status: 400 });
    }
    
    const hash = await bcrypt.hash(password, 12);
    const user = await prisma.user.create({
      data: { email, password: hash },
    });
    
    logAuthEvent('signup_created', { email, headers: req.headers });
    return NextResponse.json({ ok: true, user: { id: user.id, email: user.email } });
  } catch (error: any) {
    logError('[SIGNUP]', error);
    return NextResponse.json(
      { error: sanitizeError(error, ErrorMessages.ACCOUNT_ERROR) },
      { status: 500 }
    );
  }
}

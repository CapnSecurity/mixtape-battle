import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { randomBytes } from 'crypto';
import nodemailer from 'nodemailer';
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

    // Generate secure token
    const token = randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24); // 24 hours

    // Store password reset token in DB
    await prisma.passwordReset.create({
      data: {
        email: user.email ?? email,
        token,
        expiresAt,
      },
    });
    logAuthEvent('reset_requested', { email, headers: req.headers, meta: { requestedBy: userRef(adminEmail) } });

  // Email password reset link
  const baseUrl = process.env.NEXTAUTH_URL || 'http://localhost:3000';
  const resetUrl = `${baseUrl}/settings?token=${token}`;
  
  const transporter = nodemailer.createTransport({
    host: process.env.EMAIL_SERVER_HOST,
    port: Number(process.env.EMAIL_SERVER_PORT),
    secure: Number(process.env.EMAIL_SERVER_PORT) === 465,
    auth: {
      user: process.env.EMAIL_SERVER_USER,
      pass: process.env.EMAIL_SERVER_PASSWORD,
    },
  });

  const mailOptions = {
    from: process.env.EMAIL_FROM,
    to: email,
    subject: 'Reset Your Password - The Mixtape Band Manager',
    text: `You have requested to reset your password for The Mixtape Band Manager. Click here to set a new password: ${resetUrl}\n\nThis link will expire in 24 hours.`,
    html: `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #1a1a1a;">Reset Your Password</h2>
        <p>You have requested to reset your password for <strong>The Mixtape Band Manager</strong>.</p>
        <p>Click the button below to set a new password:</p>
        <div style="text-align: center; margin: 30px 0;">
          <a href="${resetUrl}" style="background: linear-gradient(135deg, #f59e0b, #ec4899); color: white; padding: 12px 30px; text-decoration: none; border-radius: 8px; font-weight: bold; display: inline-block;">Reset Password</a>
        </div>
        <p>Or copy and paste this link into your browser:</p>
        <p style="background: #f5f5f5; padding: 12px; border-radius: 6px; word-break: break-all;">${resetUrl}</p>
        <p style="color: #666; font-size: 14px; margin-top: 30px;">This link will expire in 24 hours.</p>
        <p style="color: #666; font-size: 14px;">If you didn't request this, please ignore this email.</p>
      </div>
    `
  };

  await transporter.sendMail(mailOptions);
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

import { randomBytes } from 'crypto';
import nodemailer from 'nodemailer';
import { prisma } from '@/lib/prisma';

export const RESET_TOKEN_TTL_MS = 1000 * 60 * 60 * 24;

/** Creates a single-use reset token for the account email and returns it. */
export async function createPasswordResetToken(email: string): Promise<string> {
  const token = randomBytes(32).toString('hex');
  await prisma.passwordReset.create({
    data: { email, token, expiresAt: new Date(Date.now() + RESET_TOKEN_TTL_MS) },
  });
  return token;
}

function createTransporter() {
  return nodemailer.createTransport({
    host: process.env.EMAIL_SERVER_HOST,
    port: Number(process.env.EMAIL_SERVER_PORT),
    secure: Number(process.env.EMAIL_SERVER_PORT) === 465,
    // Local MailHog has no credentials; sending empty ones makes nodemailer fail.
    auth: process.env.EMAIL_SERVER_USER
      ? { user: process.env.EMAIL_SERVER_USER, pass: process.env.EMAIL_SERVER_PASSWORD }
      : undefined,
  });
}

/** Tells the account owner their password changed so an unexpected change is noticed quickly. */
export async function sendPasswordChangedEmail(to: string): Promise<void> {
  const baseUrl = process.env.NEXTAUTH_URL || 'http://localhost:3000';
  const forgotUrl = `${baseUrl}/forgot-password`;

  await createTransporter().sendMail({
    from: process.env.EMAIL_FROM,
    to,
    subject: 'Your Password Was Changed - The Mixtape Band Manager',
    text: `The password for your The Mixtape Band Manager account was just changed.\n\nIf this was you, no further action is needed. If it wasn't, reset your password right away: ${forgotUrl}`,
    html: `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #1a1a1a;">Your Password Was Changed</h2>
        <p>The password for your <strong>The Mixtape Band Manager</strong> account was just changed.</p>
        <p>If this was you, no further action is needed.</p>
        <p style="color: #b91c1c;"><strong>If it wasn't you,</strong> <a href="${forgotUrl}">reset your password right away</a> and contact your band admin.</p>
      </div>
    `,
  });
}

export async function sendPasswordResetEmail(to: string, token: string): Promise<void> {
  const baseUrl = process.env.NEXTAUTH_URL || 'http://localhost:3000';
  const resetUrl = `${baseUrl}/settings?token=${token}`;

  const transporter = createTransporter();

  await transporter.sendMail({
    from: process.env.EMAIL_FROM,
    to,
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
    `,
  });
}

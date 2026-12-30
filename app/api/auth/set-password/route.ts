import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "../../../../lib/auth-with-credentials";
import { prisma } from "../../../../lib/prisma";
import bcrypt from "bcryptjs";
import { Session } from "next-auth";
import { validatePassword } from "@/lib/password-validation";
import { sanitizeError, logError, ErrorMessages } from "@/lib/error-handler";
import { verifyCsrfToken, csrfErrorResponse } from "@/lib/csrf";
import { logAuthEvent } from "@/lib/auth-log";
import { findUserByEmail } from "@/lib/find-user";
import { sendPasswordChangedEmail } from "@/lib/password-reset";
import { readJsonObject, isCleanString } from "@/lib/http";

export async function POST(req: NextRequest) {
  try {
    const body = await readJsonObject(req);
    if (body instanceof NextResponse) return body;
    const { password, resetToken } = body;

    if (resetToken !== undefined && resetToken !== null && !isCleanString(resetToken, 200)) {
      return NextResponse.json({ error: "Invalid or expired reset link" }, { status: 400 });
    }
    if (password !== undefined && !isCleanString(password, 200)) {
      return NextResponse.json({ error: "Invalid password" }, { status: 400 });
    }

    // Require CSRF token for session-based password changes
    if (!resetToken && !verifyCsrfToken(req, body)) {
      return csrfErrorResponse();
    }

    if (!password) {
      return NextResponse.json(
        { error: "Password is required" },
        { status: 400 }
      );
    }

    // Validate password strength
    const passwordValidation = validatePassword(password);
    if (!passwordValidation.isValid) {
      logAuthEvent("password_rejected", {
        headers: req.headers,
        reason: "does_not_meet_requirements",
        level: "warn",
        meta: { failedRules: passwordValidation.errors.length, method: resetToken ? "reset_link" : "session" },
      });
      return NextResponse.json(
        { 
          error: "Password does not meet requirements",
          details: passwordValidation.errors 
        },
        { status: 400 }
      );
    }

    let userEmail: string;

    if (resetToken) {
      const passwordReset = await prisma.passwordReset.findUnique({
        where: { token: resetToken },
      });

      const tokenProblem = !passwordReset
        ? "unknown_token"
        : passwordReset.usedAt
          ? "token_already_used"
          : passwordReset.expiresAt < new Date()
            ? "token_expired"
            : null;
      if (!passwordReset || tokenProblem) {
        logAuthEvent("reset_token_invalid", {
          email: passwordReset?.email,
          headers: req.headers,
          reason: tokenProblem ?? "unknown_token",
          level: "warn",
        });
        return NextResponse.json({ error: "Invalid or expired reset link" }, { status: 400 });
      }

      const user = await findUserByEmail(passwordReset.email);
      if (!user) {
        logAuthEvent("reset_token_invalid", {
          email: passwordReset.email,
          headers: req.headers,
          reason: "user_not_found",
          level: "warn",
        });
        return NextResponse.json({ error: "Invalid or expired reset link" }, { status: 400 });
      }

      // Consume the token and change the password together: if the update fails the link stays usable.
      const hashedPassword = await bcrypt.hash(password, 10);
      const changed = await prisma.$transaction(async (tx) => {
        const claimed = await tx.passwordReset.updateMany({
          where: { token: resetToken, usedAt: null, expiresAt: { gt: new Date() } },
          data: { usedAt: new Date() },
        });
        if (claimed.count !== 1) return false;
        await tx.user.update({ where: { id: user.id }, data: { password: hashedPassword } });
        return true;
      });
      if (!changed) {
        logAuthEvent("reset_token_invalid", {
          email: passwordReset.email,
          headers: req.headers,
          reason: "token_already_used",
          level: "warn",
        });
        return NextResponse.json({ error: "Invalid or expired reset link" }, { status: 400 });
      }
      userEmail = user.email ?? passwordReset.email;
    } else {
      // Handle password set via authenticated session
      const session = (await getServerSession(authOptions as any)) as Session | null;

      if (!session?.user?.email) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }

      const user = await findUserByEmail(session.user.email);
      if (!user) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
      const hashedPassword = await bcrypt.hash(password, 10);
      await prisma.user.update({ where: { id: user.id }, data: { password: hashedPassword } });
      userEmail = session.user.email;
    }

    logAuthEvent("password_changed", {
      email: userEmail,
      headers: req.headers,
      meta: { method: resetToken ? "reset_link" : "session" },
    });

    // Best effort: a mail failure must not undo or fail a password change that already succeeded.
    sendPasswordChangedEmail(userEmail).catch((err) => logError('[SET-PASSWORD] confirmation email', err));
    return NextResponse.json({ success: true });
  } catch (error: any) {
    logError('[SET-PASSWORD]', error);
    return NextResponse.json(
      { error: sanitizeError(error, ErrorMessages.PASSWORD_CHANGE_FAILED) },
      { status: 500 }
    );
  }
}

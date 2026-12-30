"use client";

import { useState, useEffect, Suspense } from "react";
import { useSession, signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import Button from "@/src/components/ui/Button";
import Input from "@/src/components/ui/Input";
import { FaLock, FaCheck, FaCog } from "react-icons/fa";
import { useCsrfToken, withCsrfToken } from "@/lib/use-csrf";
import { validatePassword } from "@/lib/password-validation";
import PasswordRequirements from "@/src/components/PasswordRequirements";
import ThemeIcon from "@/src/components/ThemeIcon";

function SettingsContent() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();
  const resetToken = searchParams.get('token');

  // Redirect to login if not authenticated and no reset token
  useEffect(() => {
    if (status !== "loading" && !session && !resetToken) {
      router.push("/login");
    }
  }, [status, session, resetToken, router]);
  
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [errorDetails, setErrorDetails] = useState<string[]>([]);
  const [success, setSuccess] = useState(false);
  const [verifyingToken, setVerifyingToken] = useState(false);
  const [tokenValid, setTokenValid] = useState(false);
  const [tokenEmail, setTokenEmail] = useState("");
  const { token: csrfToken } = useCsrfToken();

  // Username state
  const [username, setUsername] = useState("");
  const [usernameLoading, setUsernameLoading] = useState(false);
  const [usernameError, setUsernameError] = useState("");
  const [usernameSuccess, setUsernameSuccess] = useState(false);

  useEffect(() => {
    if (resetToken) {
      verifyResetToken();
    }
  }, [resetToken]);

  useEffect(() => {
    if (session && !resetToken) {
      setUsername(session.user?.name || "");
    }
  }, [session, resetToken]);

  async function verifyResetToken() {
    setVerifyingToken(true);
    try {
      const res = await fetch(`/api/auth/verify-reset-token?token=${resetToken}`);
      if (res.ok) {
        const data = await res.json();
        setTokenValid(true);
        setTokenEmail(data.email);
      } else {
        setError("Invalid or expired password reset link");
      }
    } catch (err) {
      setError("Failed to verify password reset link");
    } finally {
      setVerifyingToken(false);
    }
  }

  const handleSetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setErrorDetails([]);
    setSuccess(false);

    const validation = validatePassword(password);
    if (!validation.isValid) {
      setError("Your password doesn't meet the requirements yet:");
      setErrorDetails(validation.errors);
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    setLoading(true);
    try {
      const body: any = { password };
      if (resetToken) {
        body.resetToken = resetToken;
      }

      const options = {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      };

      const res = await fetch(
        "/api/auth/set-password",
        csrfToken ? withCsrfToken(csrfToken, options) : options
      );

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || "Failed to set password");
        if (Array.isArray(data.details)) setErrorDetails(data.details);
        return;
      }

      const newPassword = password;
      setSuccess(true);
      setPassword("");
      setConfirmPassword("");

      if (resetToken) {
        // Sign in with the new password through the normal credentials flow
        const result = await signIn("credentials", {
          email: tokenEmail,
          password: newPassword,
          redirect: false,
          callbackUrl: "/dashboard",
        });
        setTimeout(() => {
          if (result && !result.error) window.location.href = result.url || "/dashboard";
          else router.push("/login");
        }, 1500);
        return;
      }

      setTimeout(() => {
        router.push("/dashboard");
      }, 2000);
    } catch (err) {
      setError("An unexpected error occurred");
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateUsername = async (e: React.FormEvent) => {
    e.preventDefault();
    setUsernameError("");
    setUsernameSuccess(false);

    if (username.length > 8) {
      setUsernameError("Username must be 8 characters or less");
      return;
    }

    if (username && !/^[a-zA-Z0-9_-]+$/.test(username)) {
      setUsernameError("Username can only contain letters, numbers, hyphens, and underscores");
      return;
    }

    setUsernameLoading(true);
    try {
      const res = await fetch(
        "/api/auth/update-username",
        withCsrfToken(csrfToken, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ username: username.trim() }),
        })
      );

      if (!res.ok) {
        const data = await res.json();
        setUsernameError(data.error || "Failed to update username");
        return;
      }

      setUsernameSuccess(true);
      setTimeout(() => setUsernameSuccess(false), 3000);
      
      // Refresh session to update displayed name
      window.location.reload();
    } catch (err) {
      setUsernameError("An unexpected error occurred");
    } finally {
      setUsernameLoading(false);
    }
  };

  return (
    <div className="min-h-screen px-6 py-16">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12">
          <ThemeIcon name="mixer" size={96} className="mb-4" />
          <h1 className="text-5xl font-bold text-[var(--text)] mb-3">
            {resetToken ? "Reset Your Password" : "Account Settings"}
          </h1>
          <p className="text-[var(--muted)] text-lg">
            {resetToken ? (verifyingToken ? "Verifying link..." : tokenEmail || session?.user?.email) : session?.user?.email}
          </p>
        </div>

        {verifyingToken && (
          <div className="p-10 rounded-3xl border border-[var(--ring)]/30 bg-[var(--surface)]/90 shadow-[var(--shadow)] backdrop-blur-xl mb-8 text-center">
            <p className="text-[var(--muted)]">Verifying password reset link...</p>
          </div>
        )}

        {resetToken && !verifyingToken && !tokenValid && (
          <div className="p-10 rounded-3xl border border-[var(--pink)]/30 bg-[var(--surface)]/90 shadow-[var(--shadow)] backdrop-blur-xl mb-8 text-center">
            <p className="text-[var(--pink)] font-semibold mb-4">Invalid or Expired Link</p>
            <p className="text-[var(--muted)] mb-6">This password reset link is invalid or has expired.</p>
            <Button onClick={() => router.push("/login")}>Go to Login</Button>
          </div>
        )}

        {/* Username - Only show when logged in and not resetting password */}
        {!resetToken && session && (
          <div className="p-10 rounded-3xl border border-[var(--ring)]/30 bg-[var(--surface)]/90 shadow-[var(--shadow)] backdrop-blur-xl mb-8">
            <h2 className="text-3xl font-bold text-[var(--text)] mb-4 flex items-center gap-3">
              <FaCog className="text-[var(--gold)] text-2xl" />
              Display Name
            </h2>
            <p className="text-[var(--muted)] mb-8 leading-relaxed">
              Set a custom username to display instead of your email. Maximum 8 characters.
            </p>

            <form onSubmit={handleUpdateUsername} className="space-y-6">
              <div className="space-y-3">
                <label htmlFor="username" className="block text-sm font-semibold text-[var(--text)]">
                  Username (max 8 characters)
                </label>
                <Input
                  id="username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="e.g., rocker42"
                  maxLength={8}
                />
                <p className="text-xs text-[var(--muted)]">
                  {username.length}/8 characters • Letters, numbers, hyphens, and underscores only
                </p>
              </div>

              {usernameError && (
                <div className="p-5 bg-[var(--surface2)] border-2 border-[var(--pink)]/70 text-[var(--pink)] rounded-xl text-sm font-medium leading-relaxed">
                  {usernameError}
                </div>
              )}

              {usernameSuccess && (
                <div className="p-5 bg-[var(--surface2)] border-2 border-[var(--gold)]/70 text-[var(--gold)] rounded-xl text-sm font-medium leading-relaxed flex items-center gap-2">
                  <FaCheck /> Username updated successfully!
                </div>
              )}

              <Button
                type="submit"
                size="lg"
                disabled={usernameLoading}
                className="w-full text-lg font-bold"
              >
                {usernameLoading ? "Updating..." : "Update Username"}
              </Button>
            </form>
          </div>
        )}

        {/* Set Password - Show for reset token OR logged in users */}
        {(!resetToken || (resetToken && tokenValid)) && !verifyingToken && (
        <div className="p-10 rounded-3xl border border-[var(--ring)]/30 bg-[var(--surface)]/90 shadow-[var(--shadow)] backdrop-blur-xl mb-8">
          <h2 className="text-3xl font-bold text-[var(--text)] mb-4 flex items-center gap-3">
            <FaLock className="text-[var(--gold)] text-2xl" />
            {resetToken ? "Set New Password" : "Set Password"}
          </h2>
          <p className="text-[var(--muted)] mb-8 leading-relaxed">
            {resetToken 
              ? "Choose a new password for your account." 
              : "Set a password to enable sign-in without magic links."}
          </p>

          <form onSubmit={handleSetPassword} className="space-y-6">
            <div className="space-y-3">
              <label htmlFor="password" className="block text-sm font-semibold text-[var(--text)]">
                New Password
              </label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="New password"
                autoComplete="new-password"
                aria-describedby="password-requirements"
                required
              />
              <PasswordRequirements password={password} />
            </div>

            <div className="space-y-3">
              <label htmlFor="confirmPassword" className="block text-sm font-semibold text-[var(--text)]">
                Confirm Password
              </label>
              <Input
                id="confirmPassword"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
                autoComplete="new-password"
                required
              />
            </div>

            {error && (
              <div role="alert" className="p-5 bg-[var(--surface2)] border-2 border-[var(--pink)]/70 text-[var(--pink)] rounded-xl text-sm font-medium leading-relaxed">
                {error}
                {errorDetails.length > 0 && (
                  <ul className="list-disc pl-5 mt-2 space-y-1">
                    {errorDetails.map((d) => (
                      <li key={d}>{d}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {success && (
              <div className="p-5 bg-[var(--surface2)] border-2 border-[var(--gold)]/70 text-[var(--gold)] rounded-xl text-sm font-medium leading-relaxed flex items-center gap-2">
                <FaCheck /> Password set successfully! {resetToken ? "Signing you in..." : "Redirecting to dashboard..."}
              </div>
            )}

            <Button
              type="submit"
              size="lg"
              disabled={loading}
              className="w-full text-lg font-bold"
            >
              {loading ? "Setting Password..." : "Set Password"}
            </Button>
          </form>
        </div>
        )}

        {/* Back to Dashboard */}
        {!resetToken && (
          <div className="text-center">
            <Button variant="ghost" onClick={() => router.push("/dashboard")}>
            ← Back to Dashboard
          </Button>
        </div>
        )}
      </div>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center"><div className="text-[var(--muted)]">Loading...</div></div>}>
      <SettingsContent />
    </Suspense>
  );
}

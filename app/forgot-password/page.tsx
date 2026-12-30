"use client";

import { useState } from "react";
import Link from "next/link";
import { FaEnvelope, FaKey, FaCheckCircle } from "react-icons/fa";
import AuthShell from "@/src/components/AuthShell";
import Button from "@/src/components/ui/Button";
import Input from "@/src/components/ui/Input";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      if (res.ok) {
        setSent(true);
      } else {
        const data = await res.json().catch(() => ({}));
        setError(data?.error || "Something went wrong. Please try again.");
      }
    } catch {
      setError("An unexpected error occurred.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell>
      <div className="w-full max-w-xl">
        <div className="text-center mb-16">
          <div className="text-7xl mb-4">🎵</div>
          <h1 className="text-6xl font-bold text-[var(--text)] mb-3">Mixtape</h1>
        </div>
        <div className="p-10 sm:p-12 rounded-3xl border border-[var(--ring)]/30 bg-[var(--surface)]/90 shadow-[var(--shadow)] backdrop-blur-xl">
          <h2 className="text-3xl font-bold text-[var(--text)] mb-4 flex items-center gap-3">
            <FaKey className="text-[var(--gold)] text-2xl" /> Forgot Password
          </h2>
          {sent ? (
            <div role="status" className="space-y-4">
              <p className="text-[var(--text)] flex items-center gap-2 font-semibold">
                <FaCheckCircle className="text-[var(--gold)]" /> Check your email
              </p>
              <p className="text-[var(--muted)] text-base leading-relaxed">
                If an account exists for <strong>{email}</strong>, we&apos;ve sent a link to reset your password. The link expires in 24 hours.
              </p>
            </div>
          ) : (
            <>
              <p className="text-[var(--muted)] text-base leading-relaxed mb-8">
                Enter your email and we&apos;ll send you a link to choose a new password.
              </p>
              <form onSubmit={submit} className="space-y-6">
                <div className="space-y-3">
                  <label htmlFor="email" className="block text-sm font-semibold text-[var(--text)] flex items-center gap-2">
                    <FaEnvelope className="text-[var(--gold)]" /> Email Address
                  </label>
                  <Input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    autoComplete="email"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    required
                  />
                </div>
                {error && (
                  <div role="alert" className="p-5 bg-[var(--surface2)] border-2 border-[var(--pink)]/70 text-[var(--pink)] rounded-xl text-sm font-medium leading-relaxed">
                    {error}
                  </div>
                )}
                <Button type="submit" size="lg" disabled={loading} className="w-full text-lg font-bold">
                  {loading ? "Sending..." : "Send Reset Link"}
                </Button>
              </form>
            </>
          )}
        </div>
        <div className="mt-12 text-center text-[var(--muted)] text-sm">
          <Link href="/login" className="inline-flex items-center gap-2 hover:text-[var(--text)] transition font-medium">
            ← Back to Sign In
          </Link>
        </div>
      </div>
    </AuthShell>
  );
}

"use client";

import { useState, useEffect } from "react";
import { signIn, useSession } from "next-auth/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FaSignInAlt, FaUserPlus, FaEnvelope, FaLock, FaEye, FaEyeSlash } from "react-icons/fa";
import AuthShell from "@/src/components/AuthShell";
import Button from "@/src/components/ui/Button";
import Input from "@/src/components/ui/Input";
import PasswordRequirements from "@/src/components/PasswordRequirements";
import { validatePassword } from "@/lib/password-validation";

export default function LoginPage() {
  const router = useRouter();
  const { data: session, status } = useSession();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [mode, setMode] = useState<'signin'|'signup'>('signin');
  const [showPassword, setShowPassword] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      if (mode === 'signin') {
        const result = await signIn("credentials", { 
          email, 
          password, 
          redirect: false, 
          callbackUrl: "/dashboard" 
        });
        if (!result || result?.error) {
          setError("Invalid email or password. If you just asked for a password reset, check that you finished choosing a new password from the email link.");
        } else {
          window.location.href = result.url || "/dashboard";
        }
      } else {
        const validation = validatePassword(password);
        if (!validation.isValid) {
          setError(`Your password doesn't meet the requirements yet: ${validation.errors.join("; ")}.`);
          return;
        }
        const res = await fetch("/api/auth/signup", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password }),
        });
        if (res.status === 409) {
          setError("An account with that email already exists. Please sign in.");
          setMode("signin");
          return;
        }
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          setError(data?.error || "Sign up failed. Please try again.");
          return;
        }
        await new Promise(resolve => setTimeout(resolve, 200));
        const result = await signIn("credentials", { 
          email, 
          password, 
          redirect: false, 
          callbackUrl: "/dashboard" 
        });
        if (!result || result?.error) {
          setError("Sign up succeeded, but sign in failed. Please sign in.");
          setMode("signin");
          return;
        }
        router.push(result.url || "/dashboard");
      }
    } catch (err) {
      setError("An unexpected error occurred.");
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setSent(false);
    setEmail("");
    setError("");
  };

  return (
    <AuthShell>
      <div className="w-full max-w-xl">
        <div className="text-center mb-16">
          <div className="text-7xl mb-4">🎵</div>
          <h1 className="text-6xl font-bold text-[var(--text)] mb-3">Mixtape</h1>
          <p className="text-[var(--muted)] text-xl">
            Band Music Management Platform
          </p>
        </div>
        <div className="p-10 sm:p-12 rounded-3xl border border-[var(--ring)]/30 bg-[var(--surface)]/90 shadow-[var(--shadow)] backdrop-blur-xl">
          <div className="mb-10">
            <h2 className="text-3xl font-bold text-[var(--text)] mb-4 flex items-center gap-3">
              {mode === 'signin' ? <FaSignInAlt className="text-[var(--gold)] text-2xl" /> : <FaUserPlus className="text-[var(--pink)] text-2xl" />}
              {mode === 'signin' ? 'Sign In' : 'Sign Up'}
            </h2>
            <p className="text-[var(--muted)] text-base leading-relaxed">
              {mode === 'signin'
                ? 'Sign in with your email and password below.'
                : 'Create an account with your email and a strong password.'}
            </p>
          </div>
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
                <div className="space-y-3">
                  <label htmlFor="password" className="block text-sm font-semibold text-[var(--text)] flex items-center gap-2">
                    <FaLock className="text-[var(--gold)]" /> Password
                  </label>
                  <div className="relative">
                    <Input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Password"
                      autoComplete={mode === 'signin' ? "current-password" : "new-password"}
                      aria-describedby={mode === 'signup' ? "password-requirements" : undefined}
                      required={mode === 'signup'}
                    />
                    <button
                      type="button"
                      tabIndex={-1}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--muted)] hover:text-[var(--text)] focus:outline-none"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? <FaEyeSlash /> : <FaEye />}
                    </button>
                  </div>
                  {mode === 'signup' && <PasswordRequirements password={password} />}
                  {mode === 'signin' && (
                    <div className="text-right">
                      <Link href="/forgot-password" className="text-sm text-[var(--gold)] hover:underline">
                        Forgot password?
                      </Link>
                    </div>
                  )}
                </div>
                {error && (
                  <div role="alert" className="p-5 bg-[var(--surface2)] border-2 border-[var(--pink)]/70 text-[var(--pink)] rounded-xl text-sm font-medium leading-relaxed">
                    {error}
                  </div>
                )}
                <Button
                  type="submit"
                  size="lg"
                  disabled={loading}
                  className="w-full text-lg font-bold mt-2"
                >
                  {loading ? (
                    <span>
                      {mode === 'signin' ? 'Signing In...' : 'Signing Up...'}
                    </span>
                  ) : (
                    <span className="flex items-center justify-center gap-2">
                      {mode === 'signin' ? <FaSignInAlt className="text-lg" /> : <FaUserPlus className="text-lg" />}
                      {mode === 'signin' ? 'Sign In' : 'Sign Up'}
                    </span>
                  )}
                </Button>
              </form>
              <div className="mt-8 text-[var(--muted)] text-xs text-center space-y-1">
                <p>🔒 Passwords are securely encrypted and never shared.</p>
              </div>
          </div>
        <div className="mt-12 text-center text-[var(--muted)] text-sm">
          <Link href="/" className="inline-flex items-center gap-2 hover:text-[var(--text)] transition font-medium">
            ← Back to Home
          </Link>
        </div>
      </div>
    </AuthShell>
  );
}

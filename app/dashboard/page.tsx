"use client";

import { useSession } from "next-auth/react";
import Link from "next/link";
import Button from "@/src/components/ui/Button";
import ThemeIcon from "@/src/components/ThemeIcon";

export default function DashboardPage() {
  const { data: session } = useSession();
  const rawName = session?.user?.name || session?.user?.email?.split('@')[0] || 'friend';
  const displayName = rawName.replace(/(^|[\s._-])(\p{L})/gu, (_, sep: string, ch: string) => sep + ch.toUpperCase());

  return (
    <div className="min-h-screen px-6 pt-[max(21vw,30vh)] pb-16">
      <div className="max-w-4xl mx-auto">
        {/* Welcome line only: the artwork behind the page carries the site title */}
        <div className="text-center mb-10 text-3xl md:text-4xl font-semibold text-white [text-shadow:0_2px_10px_rgba(0,0,0,0.9)]">
          Welcome back, {displayName}
        </div>

        {/* Menu Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-12">
          {/* Setlist */}
          <Link href="/setlist" className="group">
            <div className="p-8 rounded-3xl border border-[var(--ring)]/30 bg-[var(--surface)]/90 shadow-[var(--shadow)] hover:bg-[var(--surface)] transition">
              <ThemeIcon name="cassette" size={72} className="mb-4" />
              <h2 className="text-2xl font-bold text-[var(--text)] mb-2">Setlist</h2>
              <p className="text-[var(--muted)]">
                Build and order the band's setlist
              </p>
            </div>
          </Link>

          {/* Riffs of Steel (practice tracker, route /woodshed) */}
          <Link href="/woodshed" className="group">
            <div className="p-8 rounded-3xl border border-[var(--ring)]/30 bg-[var(--surface)]/90 shadow-[var(--shadow)] hover:bg-[var(--surface)] transition">
              <ThemeIcon name="boombox" size={72} className="mb-4" />
              <h2 className="text-2xl font-bold text-[var(--text)] mb-2">Riffs of Steel</h2>
              <p className="text-[var(--muted)]">
                Track the songs you're practicing
              </p>
            </div>
          </Link>

          {/* Songs */}
          <Link href="/songs" className="group">
            <div className="p-8 rounded-3xl border border-[var(--ring)]/30 bg-[var(--surface)]/90 shadow-[var(--shadow)] hover:bg-[var(--surface)] transition">
              <ThemeIcon name="guitar" size={72} className="mb-4" />
              <h2 className="text-2xl font-bold text-[var(--text)] mb-2">Songs</h2>
              <p className="text-[var(--muted)]">
                Browse and manage your song library
              </p>
            </div>
          </Link>

          {/* Invite */}
          <Link href="/admin" className="group">
            <div className="p-8 rounded-3xl border border-[var(--ring)]/30 bg-[var(--surface)]/90 shadow-[var(--shadow)] hover:bg-[var(--surface)] transition">
              <ThemeIcon name="sunglasses" size={72} className="mb-4" />
              <h2 className="text-2xl font-bold text-[var(--text)] mb-2">Admin</h2>
              <p className="text-[var(--muted)]">
                Invite band members and manage users
              </p>
            </div>
          </Link>

          {/* Settings */}
          <Link href="/settings" className="group">
            <div className="p-8 rounded-3xl border border-[var(--ring)]/30 bg-[var(--surface)]/90 shadow-[var(--shadow)] hover:bg-[var(--surface)] transition">
              <ThemeIcon name="mixer" size={72} className="mb-4" />
              <h2 className="text-2xl font-bold text-[var(--text)] mb-2">Settings</h2>
              <p className="text-[var(--muted)]">
                Manage your account and username
              </p>
            </div>
          </Link>
        </div>

      </div>
    </div>
  );
}

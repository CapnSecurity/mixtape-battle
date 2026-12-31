"use client";

import { useSession } from "next-auth/react";
import Link from "next/link";
import Button from "@/src/components/ui/Button";
import ThemeIcon from "@/src/components/ThemeIcon";

const TILES = [
  { href: "/setlist", icon: "cassette", title: "Setlist", text: "Build and order the band's setlist" },
  { href: "/woodshed", icon: "boombox", title: "Riffs of Steel", text: "Track the songs you're practicing" },
  { href: "/songs", icon: "guitar", title: "Songs", text: "Browse and manage your song library" },
  { href: "/admin", icon: "sunglasses", title: "Admin", text: "Invite band members and manage users" },
  { href: "/settings", icon: "mixer", title: "Settings", text: "Manage your account and username" },
] as const;

export default function DashboardPage() {
  const { data: session } = useSession();
  const rawName = session?.user?.name || session?.user?.email?.split('@')[0] || 'friend';
  const displayName = rawName.replace(/(^|[\s._-])(\p{L})/gu, (_, sep: string, ch: string) => sep + ch.toUpperCase());

  return (
    <div className="min-h-screen px-6 pt-[calc(var(--hero-offset)+0.5rem)] pb-8">
      <div className="max-w-5xl mx-auto">
        {/* Welcome line only: the artwork behind the page carries the site title */}
        <div className="text-center mb-5 text-3xl md:text-4xl font-semibold text-white [text-shadow:0_2px_10px_rgba(0,0,0,0.9)]">
          Welcome back, {displayName}
        </div>

        {/* Compact tiles so the welcome line and tiles fit on one screen */}
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
          {TILES.map((tile) => (
            <Link key={tile.href} href={tile.href} className="group">
              <div className="h-full p-4 sm:p-5 rounded-2xl border border-[var(--ring)]/30 bg-[var(--surface)]/90 shadow-[var(--shadow)] hover:bg-[var(--surface)] transition">
                <ThemeIcon name={tile.icon} size={56} className="mb-2" />
                <h2 className="text-xl font-bold text-[var(--text)] mb-1">{tile.title}</h2>
                <p className="text-sm text-[var(--muted)]">{tile.text}</p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

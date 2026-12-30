"use client";
import { SessionProvider } from 'next-auth/react'
import Navbar from './components/Navbar'

export default function RootLayoutContent({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <SessionProvider>
      {/* Site-wide backdrop: one fixed layer so every page shares the same background */}
      <div aria-hidden="true" className="fixed inset-0 z-0 overflow-hidden pointer-events-none">
        <div
          className="absolute inset-0 bg-cover bg-center blur-2xl scale-110 saturate-150"
          style={{ backgroundImage: "url(/brand/mixtape.png)" }}
        />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,var(--overlay),var(--overlay-strong))]" />
      </div>
      <div className="relative z-10">
        <Navbar />
        <main className="min-h-screen">
          {children}
        </main>
      </div>
    </SessionProvider>
  )
}

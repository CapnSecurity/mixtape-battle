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
      {/* Starts below the sticky navbar (h-16) so the artwork's title is never covered by it */}
      <div aria-hidden="true" className="fixed inset-x-0 bottom-0 top-16 z-0 overflow-hidden pointer-events-none">
        {/* Blurred copy fills the sides/bottom; the sharp copy is fitted so the whole title always shows */}
        <div
          className="absolute inset-0 bg-cover bg-center blur-2xl scale-110 saturate-150"
          style={{ backgroundImage: "url(/brand/mixtape.png?v=2)" }}
        />
        <div
          className="absolute inset-0 bg-contain bg-top bg-no-repeat"
          style={{ backgroundImage: "url(/brand/mixtape.png?v=2)" }}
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

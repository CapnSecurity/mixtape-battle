import Link from "next/link";
import Button from "@/src/components/ui/Button";
import ThemeIcon from "@/src/components/ThemeIcon";

export default async function Home() {
  return (
    <div className="min-h-screen text-[var(--text)]">
      {/* Hero Section: the artwork behind the page carries the title, so content starts below it */}
      <section className="pt-[max(21vw,30vh)] pb-24 px-4 md:px-8">
        <div className="max-w-4xl mx-auto">
          <div className="text-center">
            <p className="text-3xl md:text-4xl font-semibold text-white! mb-3 [text-shadow:0_2px_10px_rgba(0,0,0,0.9)]">
              Collaborate. Learn. Perform.
            </p>
            <p className="text-lg text-white! mb-12 max-w-2xl mx-auto leading-relaxed [text-shadow:0_2px_8px_rgba(0,0,0,0.9)]">
              Everything your band needs in one place: the song library, setlists and practice tracking.
            </p>

            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button asChild>
                <Link href="/songs">Browse Songs</Link>
              </Button>
              <Button asChild variant="surface">
                <Link href="/setlist">View Setlist</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Cards Section */}
      <section className="py-24 px-4 md:px-8 bg-[var(--surface)]/60">
        <div className="max-w-6xl mx-auto">
          <div className="grid md:grid-cols-3 gap-8">
            <div className="p-8 rounded-2xl border border-[var(--ring)]/15 bg-[var(--surface)]/70">
              <ThemeIcon name="cube" size={64} className="mb-4" />
              <h3 className="text-2xl font-bold text-[var(--text)] mb-2">Learn</h3>
              <p className="text-[var(--muted)]">
                Guitar tabs, bass tabs, lyrics, and videos for every song.
              </p>
            </div>

            <div className="p-8 rounded-2xl border border-[var(--ring)]/15 bg-[var(--surface)]/70">
              <ThemeIcon name="cassette" size={64} className="mb-4" />
              <h3 className="text-2xl font-bold text-[var(--text)] mb-2">Setlist</h3>
              <p className="text-[var(--muted)]">
                Build and order the setlist, with notes for each song.
              </p>
            </div>

            <div className="p-8 rounded-2xl border border-[var(--ring)]/15 bg-[var(--surface)]/70">
              <ThemeIcon name="boombox" size={64} className="mb-4" />
              <h3 className="text-2xl font-bold text-[var(--text)] mb-2">Practice</h3>
              <p className="text-[var(--muted)]">
                Track readiness and practice progress for every member.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

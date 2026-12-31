import Link from "next/link";
import ThemeIcon, { type ThemeIconName } from "@/src/components/ThemeIcon";

type Tile = { icon: ThemeIconName; title: string; text: string; href?: string };

const TILES: Tile[] = [
  { icon: "crate", title: "Browse Songs", text: "Dig through the whole song library.", href: "/songs" },
  { icon: "cube", title: "Learn", text: "Guitar tabs, bass tabs, lyrics, and videos for every song.", href: "/songs" },
  { icon: "cassette", title: "Setlist", text: "Build and order the setlist, with notes for each song.", href: "/setlist" },
  { icon: "boombox", title: "Practice", text: "Track readiness and practice progress for every member.", href: "/woodshed" },
];

const TILE_CLASS =
  "block h-full p-5 rounded-2xl border border-[var(--ring)]/30 bg-[var(--surface)]/90 shadow-[var(--shadow)]";

export default async function Home() {
  return (
    <div className="min-h-screen text-[var(--text)]">
      {/* The artwork behind the page carries the title, so the tiles start below it */}
      <section className="pt-[calc(var(--hero-offset)+0.5rem)] pb-10 px-4 md:px-8">
        <div className="max-w-6xl mx-auto grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {TILES.map((tile) => {
            const body = (
              <>
                <ThemeIcon name={tile.icon} size={56} className="mb-2" />
                <h3 className="text-xl font-bold text-[var(--text)] mb-1">{tile.title}</h3>
                <p className="text-sm text-[var(--muted)]">{tile.text}</p>
              </>
            );
            return tile.href ? (
              <Link key={tile.title} href={tile.href} className={`${TILE_CLASS} hover:bg-[var(--surface)] transition`}>
                {body}
              </Link>
            ) : (
              <div key={tile.title} className={TILE_CLASS}>
                {body}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

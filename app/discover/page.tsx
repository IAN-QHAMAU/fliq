import Link from "next/link";
import { MOODS } from "@/lib/genres";

export const metadata = { title: "Discover" };

const LISTS = [
  { slug: "trending", label: "Trending this week" },
  { slug: "now-playing", label: "In theaters" },
  { slug: "upcoming", label: "Coming soon" },
  { slug: "popular-movies", label: "Popular films" },
  { slug: "popular-tv", label: "Popular series" },
  { slug: "airing", label: "New episodes" },
  { slug: "top-movies", label: "Top rated films" },
  { slug: "top-tv", label: "Top rated series" },
];

export default function DiscoverPage() {
  return (
    <div className="page">
      <p className="eyebrow">Discover</p>
      <h1 className="page-title display">Pick a mood.</h1>
      <p className="muted" style={{ maxWidth: 560, fontSize: 17 }}>Tell fliq how you feel and it’ll line up films and series to match.</p>

      <div className="grid wide" style={{ marginTop: 28, gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 240px), 1fr))" }}>
        {MOODS.map((m) => (
          <Link key={m.slug} href={`/discover/${m.slug}`} className="mood" style={{ ["--h" as string]: m.hue, height: 150 }}>
            <span className="mood-emoji" aria-hidden="true">{m.emoji}</span>
            <div>
              <strong style={{ fontSize: 22 }}>{m.label}</strong>
              <p className="muted" style={{ margin: "2px 0 0", fontSize: 13 }}>{m.blurb}</p>
            </div>
          </Link>
        ))}
      </div>

      <h2 className="section-title" style={{ marginTop: 48 }}>Browse lists</h2>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        {LISTS.map((l) => (
          <Link key={l.slug} href={`/discover/list/${l.slug}`} className="chip">{l.label}</Link>
        ))}
      </div>
    </div>
  );
}

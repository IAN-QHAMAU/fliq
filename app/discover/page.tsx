import Link from "next/link";
import { MOODS } from "@/lib/genres";
import { MoodCard } from "@/components/MoodStrip";

export const metadata = { title: "Discover" };

const LISTS = [
  { slug: "mine-movies", label: "On my services" },
  { slug: "free-movies", label: "Free films" },
  { slug: "free-tv", label: "Free series" },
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

      <div className="mood-grid">
        {MOODS.map((m) => <MoodCard key={m.slug} m={m} big />)}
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

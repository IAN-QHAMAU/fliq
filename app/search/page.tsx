import { PosterCard } from "@/components/Card";
import { SearchInput } from "@/components/SearchInput";
import { SetupNotice } from "@/components/SetupNotice";
import { MoodStrip } from "@/components/MoodStrip";
import { Empty } from "@/components/Empty";
import { hasTmdbKey, search, getTrending } from "@/lib/tmdb";
import { img } from "@/lib/images";

export const metadata = { title: "Search" };

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const q = ((await searchParams).q ?? "").trim().slice(0, 100);
  if (!hasTmdbKey()) return <SetupNotice />;
  const results = q ? await search(q).catch(() => ({ titles: [], people: [], totalPages: 0 })) : null;
  const trending = !q ? await getTrending("all", "day").catch(() => []) : [];

  return (
    <div className="page">
      <h1 className="page-title display">Search</h1>
      <SearchInput initial={q} />

      {results && results.titles.length === 0 && (
        <Empty mood="searching" title={`No matches for “${q}”`}>Check the spelling, or try a shorter title.</Empty>
      )}
      {results && results.titles.length > 0 && (
        <div className="grid">{results.titles.map((t) => <PosterCard key={`${t.mediaType}-${t.id}`} t={t} />)}</div>
      )}
      {results && results.people.length > 0 && (
        <>
          <h2 className="section-title" style={{ marginTop: 40 }}>People</h2>
          <div className="cast" style={{ padding: 0 }}>
            {results.people.map((p) => (
              <div key={p.id} className="cast-item">
                <img src={img(p.profilePath, "w185")!} alt="" loading="lazy" />
                <strong>{p.name}</strong>
                <span>{p.role}</span>
              </div>
            ))}
          </div>
        </>
      )}

      {!q && (
        <>
          <h2 className="section-title">Trending searches</h2>
          <div className="grid" style={{ marginBottom: 40 }}>{trending.slice(0, 12).map((t) => <PosterCard key={`${t.mediaType}-${t.id}`} t={t} />)}</div>
          <div style={{ margin: "0 calc(var(--pad) * -1)" }}><MoodStrip title="Or browse by mood" /></div>
        </>
      )}
    </div>
  );
}

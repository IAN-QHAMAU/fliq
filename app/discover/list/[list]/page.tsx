import { notFound } from "next/navigation";
import Link from "next/link";
import { PosterCard } from "@/components/Card";
import { Pager } from "@/components/Pager";
import { SetupNotice } from "@/components/SetupNotice";
import { getFree, getOnServices, hasTmdbKey, listPage } from "@/lib/tmdb";
import { getRegion, getServices } from "@/lib/region";
import type { MediaType } from "@/lib/types";

const LISTS: Record<string, { title: string; path: string; type: MediaType; regional?: boolean; free?: boolean; mine?: boolean }> = {
  trending: { title: "Trending this week", path: "/trending/all/week", type: "movie" },
  "now-playing": { title: "In theaters", path: "/movie/now_playing", type: "movie", regional: true },
  upcoming: { title: "Coming soon", path: "/movie/upcoming", type: "movie", regional: true },
  "popular-movies": { title: "Popular films", path: "/movie/popular", type: "movie" },
  "popular-tv": { title: "Popular series", path: "/tv/popular", type: "tv" },
  airing: { title: "New episodes this week", path: "/tv/on_the_air", type: "tv" },
  "top-movies": { title: "Top rated films", path: "/movie/top_rated", type: "movie" },
  "top-tv": { title: "Top rated series", path: "/tv/top_rated", type: "tv" },
  "free-movies": { title: "Free films", path: "", type: "movie", regional: true, free: true },
  "free-tv": { title: "Free series", path: "", type: "tv", regional: true, free: true },
  "mine-movies": { title: "Films on your services", path: "", type: "movie", regional: true, mine: true },
  "mine-tv": { title: "Series on your services", path: "", type: "tv", regional: true, mine: true },
};

type Props = { params: Promise<{ list: string }>; searchParams: Promise<{ page?: string }> };

export async function generateMetadata({ params }: Props) {
  return { title: LISTS[(await params).list]?.title ?? "Browse" };
}

export default async function ListPage({ params, searchParams }: Props) {
  const slug = (await params).list;
  const cfg = LISTS[slug];
  if (!cfg) notFound();
  if (!hasTmdbKey()) return <SetupNotice />;
  const page = Math.max(1, Number((await searchParams).page) || 1);
  const region = cfg.regional ? await getRegion() : undefined;
  const services = cfg.mine ? await getServices() : [];
  if (cfg.mine && !services.length)
    return (
      <div className="page">
        <h1 className="page-title display">{cfg.title}</h1>
        <p className="muted">Pick the apps you have first. <Link href="/settings#services" className="row-link">Choose my services →</Link></p>
      </div>
    );
  const { items, totalPages } = await (cfg.free
    ? getFree(cfg.type, region!, page)
    : cfg.mine
      ? getOnServices(cfg.type, region!, services, page)
      : listPage(cfg.path, cfg.type, page, { region })
  ).catch(
    () => ({ items: [], totalPages: 0 }),
  );

  return (
    <div className="page">
      <Link href="/discover" className="row-link" style={{ marginLeft: 0 }}>← Discover</Link>
      <h1 className="page-title display">{cfg.title}</h1>
      {cfg.free && <p className="muted" style={{ marginTop: 0, maxWidth: 640 }}>Free with ads or free outright on legal services in your country, like Tubi, Pluto TV, Plex, Crunchyroll and YouTube. Open a title and tap Watch free.</p>}
      {region && <p className="muted" style={{ marginTop: cfg.free ? 4 : 0 }}>Showing results for {region}. You can change your country in Settings.</p>}
      <div className="grid" style={{ marginTop: 24 }}>{items.map((t) => <PosterCard key={`${t.mediaType}-${t.id}`} t={t} />)}</div>
      <Pager page={page} totalPages={totalPages} base={`/discover/list/${slug}`} />
    </div>
  );
}

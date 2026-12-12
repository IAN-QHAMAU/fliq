import Link from "next/link";
import { notFound } from "next/navigation";
import { PosterCard } from "@/components/Card";
import { Pager } from "@/components/Pager";
import { Empty } from "@/components/Empty";
import { SetupNotice } from "@/components/SetupNotice";
import { getMood } from "@/lib/genres";
import { Stub } from "@/components/Stub";
import { discover, hasTmdbKey } from "@/lib/tmdb";
import type { MediaType } from "@/lib/types";
import { getRegion, getServices } from "@/lib/region";

type Props = { params: Promise<{ mood: string }>; searchParams: Promise<{ type?: string; page?: string; sort?: string; mine?: string }> };

export async function generateMetadata({ params }: Props) {
  const m = getMood((await params).mood);
  return { title: m ? `${m.label} picks` : "Discover" };
}

const SORTS = [
  { v: "popularity.desc", l: "Popular" },
  { v: "vote_average.desc", l: "Top rated" },
  { v: "newest", l: "Newest" },
];

export default async function MoodPage({ params, searchParams }: Props) {
  const mood = getMood((await params).mood);
  if (!mood) notFound();
  if (!hasTmdbKey()) return <SetupNotice />;
  const sp = await searchParams;
  const type: MediaType = sp.type === "tv" ? "tv" : "movie";
  const page = Math.max(1, Number(sp.page) || 1);
  const sort = SORTS.some((s) => s.v === sp.sort) ? sp.sort! : "popularity.desc";
  const today = new Date().toISOString().slice(0, 10);
  const sortParams =
    sort === "newest"
      ? { sort_by: type === "movie" ? "primary_release_date.desc" : "first_air_date.desc", [type === "movie" ? "primary_release_date.lte" : "first_air_date.lte"]: today, "vote_count.gte": 40 }
      : sort === "vote_average.desc"
        ? { sort_by: "vote_average.desc", "vote_count.gte": 800 }
        : {};
  const services = await getServices();
  const mine = sp.mine === "1" && services.length > 0;
  const mineParams = mine
    ? { watch_region: await getRegion(), with_watch_providers: services.join("|"), with_watch_monetization_types: "flatrate|free|ads" }
    : {};
  const { items, totalPages } = await discover(type, { ...mood[type], ...sortParams, ...mineParams }, page).catch(() => ({ items: [], totalPages: 0 }));
  const base = (o: Record<string, string>) => `/discover/${mood.slug}?${new URLSearchParams({ type, sort, ...(mine ? { mine: "1" } : {}), ...o })}`;

  return (
    <div className="page">
      <Link href="/discover" className="row-link" style={{ marginLeft: 0 }}>← All moods</Link>
      <div className="mood-head"><Stub mood={mood.stub} color={mood.tint} size={96} tilt={-6} /><h1 className="page-title display">{mood.label}</h1></div>
      <p className="muted" style={{ fontSize: 17, marginTop: 0 }}>{mood.blurb}</p>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, margin: "22px 0 28px" }}>
        <Link className="chip" aria-current={type === "movie" ? "page" : undefined} href={base({ type: "movie" })}>Films</Link>
        <Link className="chip" aria-current={type === "tv" ? "page" : undefined} href={base({ type: "tv" })}>Series</Link>
        <span style={{ width: 1, background: "var(--line-2)", margin: "0 6px" }} />
        {SORTS.map((s) => (
          <Link key={s.v} className="chip" aria-current={sort === s.v ? "page" : undefined} href={base({ sort: s.v })}>{s.l}</Link>
        ))}
        <span style={{ width: 1, background: "var(--line-2)", margin: "0 6px" }} />
        {services.length ? (
          <Link className="chip" aria-current={mine ? "page" : undefined} href={mine ? `/discover/${mood.slug}?${new URLSearchParams({ type, sort })}` : base({ mine: "1" })}>
            Only my services
          </Link>
        ) : (
          <Link className="chip" href="/settings#services">+ My services</Link>
        )}
      </div>
      {items.length ? (
        <div className="grid">{items.map((t) => <PosterCard key={t.id} t={t} />)}</div>
      ) : (
        <Empty mood="searching" title="Nothing here yet">Try another mood or switch between films and series.</Empty>
      )}
      <Pager page={page} totalPages={totalPages} base={base({})} />
    </div>
  );
}

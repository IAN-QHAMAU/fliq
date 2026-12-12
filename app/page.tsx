import { Hero, type HeroItem } from "@/components/Hero";
import { Row } from "@/components/Row";
import { PosterCard, WideCard } from "@/components/Card";
import { MoodStrip } from "@/components/MoodStrip";
import { ContinueRow } from "@/components/ContinueRow";
import { SetupNotice } from "@/components/SetupNotice";
import { getAiringTv, getFree, getOnServices, getHeroExtras, getNowPlaying, getPopular, getTopRated, getTrending, getUpcoming, hasTmdbKey } from "@/lib/tmdb";
import { getRegion, getServices } from "@/lib/region";
import { getFreeFilms } from "@/lib/youtube";
import { FreeFilmCard } from "@/components/FreeFilmCard";
import Link from "next/link";
import type { Title } from "@/lib/types";

const safe = <T,>(p: Promise<T>, fallback: T) => p.catch((e) => { console.error("[home]", e?.message); return fallback; });

export default async function HomePage() {
  const region = await getRegion();
  const services = await getServices();
  if (!hasTmdbKey()) return <SetupNotice />;

  const [trending, trendingDay, nowPlaying, upcoming, popularTv, topMovies, topTv, airing, freeMovies, freeTv] = await Promise.all([
    safe(getTrending("all", "week"), [] as Title[]),
    safe(getTrending("all", "day"), [] as Title[]),
    safe(getNowPlaying(region), [] as Title[]),
    safe(getUpcoming(region), [] as Title[]),
    safe(getPopular("tv"), [] as Title[]),
    safe(getTopRated("movie"), [] as Title[]),
    safe(getTopRated("tv"), [] as Title[]),
    safe(getAiringTv(), [] as Title[]),
    safe(getFree("movie", region).then((r) => r.items), [] as Title[]),
    safe(getFree("tv", region).then((r) => r.items), [] as Title[]),
  ]);
  const [inApp, mineMovies, mineTv] = await Promise.all([
    safe(getFreeFilms(region), []),
    services.length ? safe(getOnServices("movie", region, services).then((r) => r.items), [] as Title[]) : Promise.resolve([] as Title[]),
    services.length ? safe(getOnServices("tv", region, services).then((r) => r.items), [] as Title[]) : Promise.resolve([] as Title[]),
  ]);

  // Thin local listings (common outside the US): top up with worldwide titles.
  let theaters = nowPlaying;
  if (theaters.length < 8) {
    const world = await safe(getNowPlaying(), [] as Title[]);
    theaters = [...theaters, ...world.filter((w) => !theaters.some((t) => t.id === w.id))];
  }

  const heroBase = trending.filter((t) => t.backdropPath).slice(0, 6);
  const extras = await Promise.all(heroBase.map((t) => getHeroExtras(t.mediaType, t.id)));
  const heroItems: HeroItem[] = heroBase.map((t, i) => ({ ...t, ...extras[i] }));
  const today = new Date().toISOString().slice(0, 10);
  let soon = upcoming.filter((t) => t.date > today);
  // Some countries have no upcoming list on TMDB; fall back to worldwide releases.
  if (!soon.length) soon = (await safe(getUpcoming(), [] as Title[])).filter((t) => t.date > today);

  return (
    <>
      <Hero items={heroItems} />
      <div className="rows">
        <ContinueRow />
        <Row title="Top 10 today" variant="top10">
          {trendingDay.filter((t) => t.posterPath).slice(0, 10).map((t, i) => <PosterCard key={`${t.mediaType}-${t.id}`} t={t} rank={i + 1} />)}
        </Row>
        <Row title="In theaters now" href="/discover/list/now-playing">
          {theaters.map((t) => <WideCard key={t.id} t={t} />)}
        </Row>
        {inApp.length > 0 && (
          <Row title="Free in fliq · press play" href="/free">
            {inApp.slice(0, 20).map((f) => <FreeFilmCard key={f.id} f={f} />)}
          </Row>
        )}
        {mineMovies.length > 0 && (
          <Row title="Films on your services" href="/discover/list/mine-movies" variant="poster">
            {mineMovies.map((t) => <PosterCard key={t.id} t={t} />)}
          </Row>
        )}
        {mineTv.length > 0 && (
          <Row title="Series on your services" href="/discover/list/mine-tv">
            {mineTv.map((t) => <WideCard key={t.id} t={t} />)}
          </Row>
        )}
        {!services.length && (
          <div className="svc-nudge">
            <div>
              <strong>Got Netflix, Prime or Crunchyroll?</strong>
              <p className="muted">Pick your apps and fliq will show what you can watch right now without paying extra.</p>
            </div>
            <Link href="/settings#services" className="btn btn-line btn-sm">Choose my services</Link>
          </div>
        )}
        {freeMovies.length > 0 && (
          <Row title="Free to watch" href="/discover/list/free-movies" variant="poster">
            {freeMovies.map((t) => <PosterCard key={t.id} t={t} />)}
          </Row>
        )}
        <MoodStrip />
        <Row title="Binge-worthy series" href="/discover/list/popular-tv" variant="poster">
          {popularTv.map((t) => <PosterCard key={t.id} t={t} />)}
        </Row>
        {freeTv.length > 0 && (
          <Row title="Free series" href="/discover/list/free-tv">
            {freeTv.map((t) => <WideCard key={t.id} t={t} />)}
          </Row>
        )}
        <Row title="New episodes this week" href="/discover/list/airing">
          {airing.map((t) => <WideCard key={t.id} t={t} />)}
        </Row>
        {soon.length > 0 && (
          <Row title="Coming soon" href="/discover/list/upcoming">
            {soon.map((t) => <WideCard key={t.id} t={t} />)}
          </Row>
        )}
        <Row title="All-time great films" href="/discover/list/top-movies" variant="poster">
          {topMovies.map((t) => <PosterCard key={t.id} t={t} />)}
        </Row>
        <Row title="Acclaimed series" href="/discover/list/top-tv">
          {topTv.map((t) => <WideCard key={t.id} t={t} />)}
        </Row>
      </div>
    </>
  );
}

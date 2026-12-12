import Link from "next/link";
import type { Providers, TitleDetail } from "@/lib/types";
import { backdropSrcSet, img, posterSrcSet } from "@/lib/images";
import { runtimeLabel, year } from "@/lib/genres";
import { PosterCard } from "./Card";
import { Row } from "./Row";
import { TrailerButton } from "./TrailerButton";
import { WatchlistButton } from "./WatchlistButton";
import { WhereToWatch } from "./WhereToWatch";
import { SeasonBrowser } from "./SeasonBrowser";
import { VideoStrip } from "./VideoStrip";
import { ShareButton } from "./ShareButton";
import * as I from "./Icons";
import type { FreeFilm } from "@/lib/youtube";

export function TitleView({
  d,
  providers,
  region,
  services = [],
  freeFilm = null,
}: {
  d: TitleDetail;
  providers: Providers | null;
  region: string;
  services?: number[];
  freeFilm?: FreeFilm | null;
}) {
  // Best way in, in order: an app you already pay for, then a free legal option, then any subscription.
  const yours = providers?.stream.find((p) => services.includes(p.id)) ?? providers?.free.find((p) => services.includes(p.id));
  const firstFree = providers?.free[0];
  const firstStream = yours ?? firstFree ?? providers?.stream[0];
  const ctaLabel = yours ? `Watch on ${yours.name} · yours` : firstFree ? `Watch free on ${firstFree.name}` : `Watch on ${firstStream?.name}`;
  const released = d.date && d.date <= new Date().toISOString().slice(0, 10);

  return (
    <>
      <section className="detail-hero">
        {d.backdropPath && <img className="bg" src={img(d.backdropPath, "w1280")!} srcSet={backdropSrcSet(d.backdropPath)} sizes="100vw" alt="" fetchPriority="high" />}
        <div className="detail-body">
          <div className="detail-poster">
            {d.posterPath && <img src={img(d.posterPath, "w500")!} srcSet={posterSrcSet(d.posterPath)} sizes="270px" alt={`${d.title} poster`} />}
          </div>
          <div>
            <div className="slate">
              <span className="hi">{d.mediaType === "tv" ? "Series" : "Film"}</span>
              {!released && d.date ? <span>Coming soon</span> : <span>{year(d.date) || "TBA"}</span>}
              {d.runtime ? <span>{runtimeLabel(d.runtime)}{d.mediaType === "tv" ? " / ep" : ""}</span> : null}
              {d.certification && <span>{d.certification}</span>}
            </div>
            {d.logoPath ? (
              <h1 style={{ margin: "10px 0 0" }}>
                <img className="detail-logo" src={img(d.logoPath, "w500")!} srcSet={`${img(d.logoPath, "w500")} 1x, ${img(d.logoPath, "original")} 2x`} alt={d.title} />
              </h1>
            ) : (
              <h1 className="detail-title display">{d.title}</h1>
            )}
            {d.tagline && <p className="tagline">“{d.tagline}”</p>}
            <div className="hero-meta">
              {d.voteAverage > 0 && <span className="rating"><I.Star />{d.voteAverage.toFixed(1)}</span>}
              {d.certification && <span className="badge">{d.certification}</span>}
              <span>{d.date ? (released ? year(d.date) : new Date(d.date).toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" })) : "TBA"}</span>
              {d.runtime ? <><span className="dot-sep" /><span>{runtimeLabel(d.runtime)}{d.mediaType === "tv" ? " / ep" : ""}</span></> : null}
              {d.mediaType === "tv" && d.seasons.length ? <><span className="dot-sep" /><span>{d.seasons.length} season{d.seasons.length > 1 ? "s" : ""}</span></> : null}
            </div>
            <div className="genres">{d.genres.map((g) => <span key={g}>{g}</span>)}</div>
            <p className="overview">{d.overview}</p>
            <div className="hero-cta">
              {freeFilm && (
                <Link className="btn btn-accent" href={`/watch/${freeFilm.id}`}>
                  <I.Play /> Watch free in fliq
                </Link>
              )}
              {firstStream && providers && (
                <a className={`btn ${freeFilm ? "btn-line" : "btn-accent"}`} href={providers.link} target="_blank" rel="noreferrer">
                  <I.Play /> {ctaLabel}
                </a>
              )}
              <TrailerButton videos={d.videos} title={d.title} variant={firstStream || freeFilm ? "ghost" : "primary"} label="Trailer" />
              <WatchlistButton t={{ id: d.id, mediaType: d.mediaType, title: d.title, posterPath: d.posterPath, backdropPath: d.backdropPath, date: d.date, voteAverage: d.voteAverage }} />
              <ShareButton title={d.title} />
            </div>
          </div>
        </div>
      </section>

      <WhereToWatch providers={providers} region={region} title={d.title} services={services} />

      {d.mediaType === "tv" && <SeasonBrowser tvId={d.id} seasons={d.seasons} />}

      {d.cast.length > 0 && (
        <section style={{ marginBottom: 44 }}>
          <h2 className="section-title" style={{ padding: "0 var(--pad)" }}>Cast</h2>
          <div className="cast">
            {d.cast.map((c) => (
              <div key={c.id} className="cast-item">
                {c.profilePath ? <img src={img(c.profilePath, "w185")!} alt="" loading="lazy" /> : <div className="ph" />}
                <strong>{c.name}</strong>
                <span>{c.role}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {d.videos.length > 1 && <VideoStrip videos={d.videos} title={d.title} />}

      <section className="section">
        <h2 className="section-title">Details</h2>
        <dl className="facts">
          {d.director && <div><dt>{d.mediaType === "movie" ? "Director" : "Created by"}</dt><dd>{d.director}</dd></div>}
          {d.status && <div><dt>Status</dt><dd>{d.status}</dd></div>}
          <div><dt>{d.mediaType === "movie" ? "Release" : "First aired"}</dt><dd>{d.date ? new Date(d.date).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) : "TBA"}</dd></div>
          {d.voteAverage > 0 && <div><dt>TMDB score</dt><dd>{d.voteAverage.toFixed(1)} / 10</dd></div>}
        </dl>
      </section>

      {d.recommendations.length > 0 && (
        <div style={{ marginBottom: 40 }}>
          <Row title="More like this" variant="poster">
            {d.recommendations.map((t) => <PosterCard key={t.id} t={t} />)}
          </Row>
        </div>
      )}
    </>
  );
}

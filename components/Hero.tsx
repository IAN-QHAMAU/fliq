"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Title, Video } from "@/lib/types";
import { backdropSrcSet, img } from "@/lib/images";
import { hrefFor, runtimeLabel, year } from "@/lib/genres";
import { TrailerButton } from "./TrailerButton";
import { WatchlistButton } from "./WatchlistButton";
import * as I from "./Icons";

export type HeroItem = Title & { logoPath: string | null; videos: Video[]; runtime: number | null; certification: string | null; genres: string[] };

export function Hero({ items }: { items: HeroItem[] }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || items.length < 2) return;
    const t = setTimeout(() => setI((x) => (x + 1) % items.length), 8000);
    return () => clearTimeout(t);
  }, [i, paused, items.length]);

  useEffect(() => {
    const onVis = () => setPaused(document.hidden);
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  if (!items.length) return null;
  const cur = items[i];

  return (
    <section className="hero" aria-roledescription="carousel" aria-label="Featured">
      {items.map((t, idx) => (
        <div key={`${t.mediaType}-${t.id}`} className={`hero-slide${idx === i ? " active" : ""}`} aria-hidden={idx !== i}>
          {t.backdropPath && (
            <img
              src={img(t.backdropPath, "w1280")!}
              srcSet={backdropSrcSet(t.backdropPath)}
              sizes="100vw"
              alt=""
              fetchPriority={idx === 0 ? "high" : "low"}
              loading={idx === 0 ? "eager" : "lazy"}
            />
          )}
        </div>
      ))}

      <div className="hero-body" key={cur.id}>
        <p className="eyebrow" style={{ marginBottom: 12 }}>#{i + 1} trending this week</p>
        {cur.logoPath ? (
          <img className="hero-logo" src={img(cur.logoPath, "w500")!} srcSet={`${img(cur.logoPath, "w500")} 1x, ${img(cur.logoPath, "original")} 2x`} alt={cur.title} />
        ) : (
          <h1 className="hero-title display">{cur.title}</h1>
        )}
        <div className="hero-meta">
          {cur.voteAverage > 0 && <span className="rating"><I.Star />{cur.voteAverage.toFixed(1)}</span>}
          {cur.certification && <span className="badge">{cur.certification}</span>}
          <span>{year(cur.date)}</span>
          {cur.runtime ? <><span className="dot-sep" /><span>{runtimeLabel(cur.runtime)}</span></> : null}
          {cur.genres.length ? <><span className="dot-sep" /><span>{cur.genres.join(", ")}</span></> : null}
          {cur.mediaType === "tv" && <span className="badge">SERIES</span>}
        </div>
        <p className="hero-overview">{cur.overview}</p>
        <div className="hero-cta">
          <TrailerButton videos={cur.videos} title={cur.title} variant="primary" label="Play trailer" />
          <Link href={hrefFor(cur)} className="btn btn-ghost"><I.Info /> Details</Link>
          <WatchlistButton
            compact
            t={{ id: cur.id, mediaType: cur.mediaType, title: cur.title, posterPath: cur.posterPath, backdropPath: cur.backdropPath, date: cur.date, voteAverage: cur.voteAverage }}
          />
        </div>
      </div>

      <div className="hero-dots" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
        {items.map((t, idx) => (
          <button key={t.id} className={idx === i ? "active" : ""} aria-label={`Show ${t.title}`} onClick={() => setI(idx)} />
        ))}
      </div>
    </section>
  );
}

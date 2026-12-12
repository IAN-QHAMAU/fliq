"use client";

import { useEffect, useState } from "react";
import type { Episode, Season } from "@/lib/types";
import { img } from "@/lib/images";

export function SeasonBrowser({ tvId, seasons }: { tvId: number; seasons: Season[] }) {
  const [sel, setSel] = useState(seasons[0]?.number ?? 1);
  const [eps, setEps] = useState<Episode[] | null>(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    let live = true;
    setEps(null);
    setErr("");
    fetch(`/api/season?tv=${tvId}&s=${sel}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d: { episodes: Episode[] }) => live && setEps(d.episodes))
      .catch(() => live && setErr("Couldn’t load episodes. Check your connection."));
    return () => {
      live = false;
    };
  }, [tvId, sel]);

  if (!seasons.length) return null;
  const today = new Date().toISOString().slice(0, 10);

  return (
    <section className="section">
      <h2 className="section-title">Episodes</h2>
      <div className="seasons-bar" role="tablist">
        {seasons.map((s) => (
          <button key={s.number} role="tab" className="chip" aria-pressed={s.number === sel} aria-selected={s.number === sel} onClick={() => setSel(s.number)} style={{ flex: "none" }}>
            {s.name || `Season ${s.number}`} <span className="dim">· {s.episodeCount}</span>
          </button>
        ))}
      </div>
      {err && <p className="muted">{err}</p>}
      <div className="episodes">
        {!eps && !err && Array.from({ length: 3 }).map((_, i) => <div key={i} className="skeleton" style={{ height: 120 }} />)}
        {eps?.map((e) => {
          const future = e.airDate && e.airDate > today;
          return (
            <article key={e.number} className="ep">
              <div className="ep-img">
                {e.stillPath && <img src={img(e.stillPath, "w780")!} alt="" loading="lazy" />}
                <span className="ep-num">E{e.number}</span>
              </div>
              <div>
                <small>
                  {[e.airDate && new Date(e.airDate).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }), e.runtime && `${e.runtime} min`, e.voteAverage ? `★ ${e.voteAverage.toFixed(1)}` : ""]
                    .filter(Boolean)
                    .join(" · ")}
                  {future && <span className="badge" style={{ marginLeft: 8 }}>UPCOMING</span>}
                </small>
                <h4>{e.name}</h4>
                <p>{e.overview || "No description yet."}</p>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

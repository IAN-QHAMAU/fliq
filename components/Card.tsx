import Link from "next/link";
import type { Title } from "@/lib/types";
import { img, posterSrcSet, backdropSrcSet } from "@/lib/images";
import { genreName, hrefFor, year } from "@/lib/genres";
import { Star } from "./Icons";

function chipFor(t: Title): { label: string; hot?: boolean } | null {
  if (!t.date) return null;
  const days = (Date.now() - new Date(t.date).getTime()) / 86400000;
  if (days < 0) return { label: "SOON" };
  if (days < 30) return { label: "NEW", hot: true };
  return null;
}

export function WideCard({ t, rank }: { t: Title; rank?: number }) {
  const chip = chipFor(t);
  const path = t.backdropPath ?? t.posterPath;
  return (
    <Link href={hrefFor(t)} className="card wide" aria-label={t.title}>
      <div className="card-img">
        {path && (
          <img
            src={img(path, "w780")!}
            srcSet={t.backdropPath ? backdropSrcSet(path) : posterSrcSet(path)}
            sizes="(max-width: 820px) 78vw, 26vw"
            alt=""
            loading="lazy"
            decoding="async"
          />
        )}
        {chip && <span className={`card-chip${chip.hot ? " hot" : ""}`}>{chip.label}</span>}
        {rank === undefined && t.voteAverage > 0 && (
          <span className="card-score"><Star />{t.voteAverage.toFixed(1)}</span>
        )}
        <div className="card-overlay">
          <strong>{t.title}</strong>
          <span>{[year(t.date), t.mediaType === "tv" ? "Series" : genreName(t.genreIds)].filter(Boolean).join(" · ")}</span>
        </div>
      </div>
    </Link>
  );
}

export function PosterCard({ t, rank }: { t: Title; rank?: number }) {
  const chip = chipFor(t);
  const inner = (
    <div>
      <div className="card-img">
        {t.posterPath && (
          <img src={img(t.posterPath, "w500")!} srcSet={posterSrcSet(t.posterPath)} sizes="(max-width: 820px) 40vw, 14vw" alt="" loading="lazy" decoding="async" />
        )}
        {chip && <span className={`card-chip${chip.hot ? " hot" : ""}`}>{chip.label}</span>}
      </div>
      {rank === undefined && (
        <div className="card-meta">
          <strong>{t.title}</strong>
          <span>{[year(t.date), t.voteAverage ? `★ ${t.voteAverage.toFixed(1)}` : ""].filter(Boolean).join(" · ")}</span>
        </div>
      )}
    </div>
  );
  return (
    <Link href={hrefFor(t)} className="card poster" aria-label={rank ? `#${rank} ${t.title}` : t.title}>
      {rank ? (
        <>
          <span className="top10-num" aria-hidden="true">{rank}</span>
          {inner}
        </>
      ) : (
        inner
      )}
    </Link>
  );
}

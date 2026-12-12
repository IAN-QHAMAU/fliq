import Link from "next/link";
import type { FreeFilm } from "@/lib/youtube";
import { runtimeLabel } from "@/lib/genres";

export function FreeFilmCard({ f }: { f: FreeFilm }) {
  return (
    <Link href={`/watch/${f.id}`} className="card wide free-card" aria-label={`Watch ${f.title} free`}>
      <div className="card-img">
        <img src={f.thumb} alt="" loading="lazy" decoding="async" />
        <span className="card-chip hot">FREE</span>
        <div className="card-overlay">
          <strong>{f.title}</strong>
          <span>{[f.year, runtimeLabel(Math.round(f.seconds / 60)), f.channel].filter(Boolean).join(" · ")}</span>
        </div>
      </div>
    </Link>
  );
}

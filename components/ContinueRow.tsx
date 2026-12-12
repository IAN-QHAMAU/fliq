"use client";

import Link from "next/link";
import { useProgress } from "@/lib/store";
import { Row } from "./Row";

/** "Continue watching" for videos played from My Library, Classics or Free in fliq. */
export function ContinueRow() {
  const all = useProgress();
  const items = Object.values(all).sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 12);
  if (!items.length) return null;
  return (
    <Row title="Continue watching">
      {items.map((p) => (
        <Link key={p.id} href={p.kind === "library" ? `/play?v=${p.id}` : p.kind === "free" ? `/watch/${p.id.replace(/^yt:/, "")}` : `/play?classic=${p.id}`} className="card wide" aria-label={`Resume ${p.title}`}>
          <div className="card-img">
            {p.thumb ? <img src={p.thumb} alt="" loading="lazy" /> : <div className="skeleton" style={{ position: "absolute", inset: 0 }} />}
            <div className="card-overlay">
              <strong>{p.title}</strong>
              <span>{Math.max(1, Math.round((p.duration - p.position) / 60))} min left</span>
            </div>
            <div className="card-progress"><i style={{ width: `${(p.position / (p.duration || 1)) * 100}%` }} /></div>
          </div>
        </Link>
      ))}
    </Row>
  );
}

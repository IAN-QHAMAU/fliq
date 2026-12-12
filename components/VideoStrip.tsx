"use client";

import { useState } from "react";
import type { Video } from "@/lib/types";
import { TrailerModal } from "./TrailerButton";
import { Play } from "./Icons";
import { Row } from "./Row";

export function VideoStrip({ videos, title }: { videos: Video[]; title: string }) {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <div style={{ marginBottom: 44 }}>
      <Row title="Trailers & clips">
        {videos.map((v, i) => (
          <button key={v.key} className="card wide" onClick={() => setOpen(i)} aria-label={`Play ${v.name}`} style={{ textAlign: "left" }}>
            <div className="card-img">
              <img src={`https://i.ytimg.com/vi/${v.key}/maxresdefault.jpg`} alt="" loading="lazy" />
              <span className="card-chip" style={{ display: "flex", gap: 4 }}><Play width={10} height={10} /> {v.type.toUpperCase()}</span>
              <div className="card-overlay"><strong style={{ fontSize: 15 }}>{v.name}</strong></div>
            </div>
          </button>
        ))}
      </Row>
      {open !== null && <TrailerModal videos={[videos[open], ...videos.filter((_, i) => i !== open)]} title={title} onClose={() => setOpen(null)} />}
    </div>
  );
}

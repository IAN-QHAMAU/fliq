"use client";

import Link from "next/link";
import { PosterCard } from "@/components/Card";
import { useWatchlist, toggleWatchlist } from "@/lib/store";
import * as I from "@/components/Icons";
import { Empty } from "@/components/Empty";

export default function WatchlistPage() {
  const list = useWatchlist();
  return (
    <div className="page">
      <p className="eyebrow">Saved on this device</p>
      <h1 className="page-title display">Watchlist</h1>
      {list.length === 0 ? (
        <Empty mood="sleepy" title="Nothing saved yet">
          <p>Tap <b>+ Watchlist</b> on any film or series to keep it here.</p>
          <Link href="/discover" className="btn btn-primary"><I.Compass /> Find something</Link>
        </Empty>
      ) : (
        <>
          <p className="muted">{list.length} title{list.length > 1 ? "s" : ""}</p>
          <div className="grid" style={{ marginTop: 20 }}>
            {list.map((t) => (
              <div key={`${t.mediaType}-${t.id}`} style={{ position: "relative" }}>
                <PosterCard t={{ ...t, overview: "", genreIds: [] }} />
                <button
                  className="icon-btn"
                  aria-label={`Remove ${t.title}`}
                  onClick={() => toggleWatchlist(t)}
                  style={{ position: "absolute", top: 8, right: 8, background: "rgba(0,0,0,.6)", width: 32, height: 32, zIndex: 4 }}
                >
                  <I.X width={16} height={16} />
                </button>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

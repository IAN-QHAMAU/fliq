"use client";

import Link from "next/link";
import { PosterCard } from "@/components/Card";
import { useWatchlist, toggleWatchlist } from "@/lib/store";
import * as I from "@/components/Icons";

export default function WatchlistPage() {
  const list = useWatchlist();
  return (
    <div className="page">
      <p className="eyebrow">Saved on this device</p>
      <h1 className="page-title display">Watchlist</h1>
      {list.length === 0 ? (
        <div className="empty">
          <h3>Nothing saved yet</h3>
          <p>Tap <b>+ Watchlist</b> on any film or series to keep it here.</p>
          <Link href="/discover" className="btn btn-primary" style={{ marginTop: 12 }}><I.Compass /> Find something</Link>
        </div>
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

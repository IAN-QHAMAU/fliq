"use client";

import type { SavedTitle } from "@/lib/types";
import { isSaved, toggleWatchlist, useWatchlist } from "@/lib/store";
import * as I from "./Icons";

export function WatchlistButton({ t, compact = false }: { t: Omit<SavedTitle, "savedAt">; compact?: boolean }) {
  const list = useWatchlist();
  const saved = isSaved(list, t);
  return (
    <button
      type="button"
      className={`btn btn-ghost${compact ? " btn-icon" : ""}${saved ? " on" : ""}`}
      aria-pressed={saved}
      aria-label={saved ? "Remove from watchlist" : "Add to watchlist"}
      onClick={() => toggleWatchlist(t)}
    >
      {saved ? <I.Check /> : <I.Plus />}
      {!compact && (saved ? "On your list" : "Watchlist")}
    </button>
  );
}

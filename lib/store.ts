"use client";

import { useSyncExternalStore } from "react";
import type { SavedTitle } from "./types";

/**
 * Tiny localStorage-backed stores with cross-tab sync.
 * Everything stays on the device — fliq has no accounts and no tracking.
 */
function createStore<T>(key: string, initial: T) {
  const listeners = new Set<() => void>();
  let cache: T | undefined;

  const read = (): T => {
    if (cache !== undefined) return cache;
    try {
      const raw = localStorage.getItem(key);
      cache = raw ? (JSON.parse(raw) as T) : initial;
    } catch {
      cache = initial;
    }
    return cache;
  };

  const write = (next: T) => {
    cache = next;
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      /* storage full or blocked */
    }
    listeners.forEach((l) => l());
  };

  const subscribe = (l: () => void) => {
    listeners.add(l);
    const onStorage = (e: StorageEvent) => {
      if (e.key === key) {
        cache = undefined;
        l();
      }
    };
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(l);
      window.removeEventListener("storage", onStorage);
    };
  };

  const use = () => useSyncExternalStore(subscribe, read, () => initial);
  return { read, write, use, update: (fn: (v: T) => T) => write(fn(read())) };
}

/* ---------- watchlist ---------- */

const watchlist = createStore<SavedTitle[]>("fliq:watchlist", []);
export const useWatchlist = watchlist.use;

export function isSaved(list: SavedTitle[], t: { id: number | string; mediaType: string }) {
  return list.some((x) => String(x.id) === String(t.id) && x.mediaType === t.mediaType);
}

export function toggleWatchlist(t: Omit<SavedTitle, "savedAt">) {
  watchlist.update((list) =>
    isSaved(list, t) ? list.filter((x) => !(x.id === t.id && x.mediaType === t.mediaType)) : [{ ...t, savedAt: Date.now() }, ...list],
  );
}

/* ---------- playback progress (library + classics) ---------- */

export type Progress = { id: string; position: number; duration: number; updatedAt: number; title: string; kind: "library" | "classic" | "free"; thumb?: string | null };

const progress = createStore<Record<string, Progress>>("fliq:progress", {});
export const useProgress = progress.use;

export function saveProgress(p: Omit<Progress, "updatedAt">) {
  progress.update((all) => {
    const next = { ...all };
    // Treat the last 3% (or final 2 minutes) as finished.
    if (p.duration && (p.position / p.duration > 0.97 || p.duration - p.position < 120)) delete next[p.id];
    else next[p.id] = { ...p, updatedAt: Date.now() };
    return next;
  });
}

export const getProgress = (id: string) => progress.read()[id];
export const clearProgress = (id: string) =>
  progress.update((all) => {
    const next = { ...all };
    delete next[id];
    return next;
  });

/* ---------- settings ---------- */

/** services: TMDB provider ids of the streaming apps this person already pays for. */
export type Settings = { region: string; autoplayTrailers: boolean; services: number[] };
const settings = createStore<Settings>("fliq:settings", {
  region: process.env.NEXT_PUBLIC_DEFAULT_REGION || "KE",
  autoplayTrailers: true,
  services: [],
});
export const useSettings = settings.use;
export const updateSettings = (patch: Partial<Settings>) => {
  settings.update((s) => ({ ...s, ...patch }));
  if (patch.region) document.cookie = `fliq_region=${patch.region}; path=/; max-age=31536000; samesite=lax`;
  // Mirrored to a cookie so server-rendered rows can filter by the apps you have.
  if (patch.services) document.cookie = `fliq_services=${patch.services.join(".")}; path=/; max-age=31536000; samesite=lax`;
};

export function toggleService(id: number) {
  const cur = settings.read().services ?? [];
  updateSettings({ services: cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id] });
}

export function wipeAllLocalData() {
  document.cookie = "fliq_services=; path=/; max-age=0";
  ["fliq:watchlist", "fliq:progress", "fliq:settings"].forEach((k) => localStorage.removeItem(k));
  location.reload();
}

"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Classic } from "@/lib/archive";
import { Search } from "./Icons";
import { Empty } from "./Empty";

export function ClassicsBrowser({ shelves }: { shelves: { slug: string; label: string }[] }) {
  const [shelf, setShelf] = useState("all");
  const [q, setQ] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<Classic[] | null>(null);
  const [total, setTotal] = useState(0);
  const [err, setErr] = useState("");

  useEffect(() => {
    const t = setTimeout(() => { setQuery(q.trim()); setPage(1); }, 400);
    return () => clearTimeout(t);
  }, [q]);

  useEffect(() => {
    let live = true;
    if (page === 1) setItems(null);
    setErr("");
    const params = new URLSearchParams({ shelf, page: String(page) });
    if (query) params.set("q", query);
    fetch(`/api/classics?${params}`)
      .then((r) => r.json())
      .then((d: { items: Classic[]; total: number; error?: string }) => {
        if (!live) return;
        if (d.error) setErr("The Internet Archive didn’t respond. Try again in a moment.");
        setTotal(d.total);
        setItems((prev) => (page === 1 ? d.items : [...(prev ?? []), ...d.items]));
      })
      .catch(() => live && (setErr(navigator.onLine ? "Couldn’t load classics." : "You’re offline. Saved classics are in My Library."), setItems((p) => p ?? [])));
    return () => { live = false; };
  }, [shelf, query, page]);

  return (
    <>
      <form className="search-box" role="search" onSubmit={(e) => e.preventDefault()} style={{ marginBottom: 16 }}>
        <Search />
        <input type="search" placeholder="Search classics: Nosferatu, Chaplin, noir…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search classics" />
      </form>
      {!query && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 26 }}>
          {shelves.map((s) => (
            <button key={s.slug} className="chip" aria-pressed={shelf === s.slug} onClick={() => { setShelf(s.slug); setPage(1); }}>{s.label}</button>
          ))}
        </div>
      )}
      {err && <p className="muted">{err}</p>}
      <div className="grid">
        {items === null
          ? Array.from({ length: 12 }).map((_, i) => <div key={i} className="skeleton" style={{ aspectRatio: "3/4" }} />)
          : items.map((c) => (
              <Link key={c.id} href={`/classics/${c.id}`} className="card poster" aria-label={c.title}>
                <div className="card-img" style={{ aspectRatio: "3/4" }}>
                  <img src={c.thumb} alt="" loading="lazy" style={{ filter: "contrast(1.05)" }} />
                </div>
                <div className="card-meta">
                  <strong>{c.title}</strong>
                  <span>{[c.year, `${Intl.NumberFormat(undefined, { notation: "compact" }).format(c.downloads)} views`].filter(Boolean).join(" · ")}</span>
                </div>
              </Link>
            ))}
      </div>
      {items && items.length === 0 && !err && <Empty mood="searching" title="No classics found">Try a different title or shelf.</Empty>}
      {items && items.length > 0 && items.length < total && (
        <div className="pager"><button className="btn btn-line" onClick={() => setPage((p) => p + 1)}>Load more</button></div>
      )}
    </>
  );
}

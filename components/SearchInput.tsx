"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { Search } from "./Icons";

export function SearchInput({ initial }: { initial: string }) {
  const router = useRouter();
  const [q, setQ] = useState(initial);
  const [pending, start] = useTransition();
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const t = setTimeout(() => {
      start(() => router.replace(q.trim() ? `/search?q=${encodeURIComponent(q.trim())}` : "/search", { scroll: false }));
    }, 350);
    return () => clearTimeout(t);
  }, [q, router]);

  return (
    <form className="search-box" role="search" onSubmit={(e) => e.preventDefault()}>
      <Search />
      <input
        autoFocus
        type="search"
        enterKeyHint="search"
        placeholder="Films, series, people…"
        aria-label="Search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        style={pending ? { opacity: 0.8 } : undefined}
      />
    </form>
  );
}

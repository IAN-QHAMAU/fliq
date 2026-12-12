"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Chevron, ChevronLeft } from "./Icons";

export function Row({
  title,
  href,
  variant = "wide",
  children,
}: {
  title: string;
  href?: string;
  variant?: "wide" | "poster" | "top10";
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });

  const check = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    setEdges({ start: el.scrollLeft < 8, end: el.scrollLeft + el.clientWidth > el.scrollWidth - 8 });
  }, []);

  useEffect(() => {
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, [check]);

  const page = (dir: number) => ref.current?.scrollBy({ left: dir * ref.current.clientWidth * 0.85, behavior: "smooth" });
  const id = `row-${title.replace(/\W+/g, "-").toLowerCase()}`;

  return (
    <section aria-labelledby={id}>
      <div className="row-head">
        <h2 id={id} className="row-title">{title}</h2>
        <span className="row-rule" aria-hidden="true" />
        {href && (
          <Link href={href} className="row-link" style={{ marginLeft: 0 }}>See all <Chevron width={14} height={14} /></Link>
        )}
        <div className="row-arrows">
          <button type="button" aria-label={`Scroll ${title} left`} disabled={edges.start} onClick={() => page(-1)}><ChevronLeft /></button>
          <button type="button" aria-label={`Scroll ${title} right`} disabled={edges.end} onClick={() => page(1)}><Chevron /></button>
        </div>
      </div>
      <div className={`scroller ${variant}`} ref={ref} onScroll={check}>
        {children}
      </div>
    </section>
  );
}

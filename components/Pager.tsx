import Link from "next/link";

export function Pager({ page, totalPages, base }: { page: number; totalPages: number; base: string }) {
  if (totalPages <= 1) return null;
  const href = (p: number) => `${base}${base.includes("?") ? "&" : "?"}page=${p}`;
  return (
    <nav className="pager" aria-label="Pages">
      {page > 1 && <Link className="btn btn-line btn-sm" href={href(page - 1)}>← Previous</Link>}
      <span className="muted" style={{ alignSelf: "center", fontSize: 13 }}>Page {page} of {totalPages}</span>
      {page < totalPages && <Link className="btn btn-line btn-sm" href={href(page + 1)}>Next →</Link>}
    </nav>
  );
}

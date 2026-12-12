import Link from "next/link";

export default function NotFound() {
  return (
    <div className="page empty" style={{ paddingTop: "calc(var(--nav-h) + 80px)" }}>
      <p className="eyebrow">404</p>
      <h3 className="display" style={{ fontSize: 48 }}>Lost in the edit.</h3>
      <p>That page ended up on the cutting-room floor.</p>
      <Link href="/" className="btn btn-primary" style={{ marginTop: 16 }}>Back home</Link>
    </div>
  );
}

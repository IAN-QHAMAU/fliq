import Link from "next/link";
import * as I from "@/components/Icons";

export const metadata = { title: "Offline" };

export default function OfflinePage() {
  return (
    <div className="page empty" style={{ paddingTop: "calc(var(--nav-h) + 80px)" }}>
      <div className="drop-icon" style={{ margin: "0 auto 16px" }}><I.WifiOff /></div>
      <h3>You’re offline</h3>
      <p style={{ maxWidth: 420, margin: "0 auto" }}>This page isn’t saved on your device yet. Everything in your Library still plays without internet.</p>
      <Link href="/library" className="btn btn-primary" style={{ marginTop: 20 }}><I.Library /> Open My Library</Link>
    </div>
  );
}

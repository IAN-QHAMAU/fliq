import Link from "next/link";
import { Empty } from "@/components/Empty";
import * as I from "@/components/Icons";

export const metadata = { title: "Offline" };

export default function OfflinePage() {
  return (
    <div className="page" style={{ paddingTop: "calc(var(--nav-h) + 60px)" }}>
      <Empty mood="offline" color="#C9C7D1" title="You’re offline">
        <p>This page isn’t saved on your device yet. Everything in your Library still plays without internet.</p>
        <Link href="/library" className="btn btn-primary"><I.Library /> Open My Library</Link>
      </Empty>
    </div>
  );
}

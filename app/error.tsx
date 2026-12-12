"use client";

import { Empty } from "@/components/Empty";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  const offline = typeof navigator !== "undefined" && !navigator.onLine;
  return (
    <div className="page" style={{ paddingTop: "calc(var(--nav-h) + 60px)" }}>
      <Empty mood={offline ? "offline" : "teary"} color={offline ? "#C9C7D1" : "#9EC5FF"} title="Something went wrong">
        <p>{offline ? "You’re offline. Your Library still works." : "The reel jammed. Give it another go."}</p>
        <button className="btn btn-primary" onClick={reset}>Try again</button>
      </Empty>
    </div>
  );
}

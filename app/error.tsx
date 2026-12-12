"use client";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="page empty" style={{ paddingTop: "calc(var(--nav-h) + 80px)" }}>
      <h3>Something went wrong</h3>
      <p>{typeof navigator !== "undefined" && !navigator.onLine ? "You’re offline. Your Library still works." : "Please try again."}</p>
      <button className="btn btn-primary" style={{ marginTop: 16 }} onClick={reset}>Try again</button>
    </div>
  );
}

"use client";

import { useState } from "react";
import { Check, Share } from "./Icons";

export function ShareButton({ title }: { title: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className="btn btn-ghost btn-icon"
      aria-label="Share"
      onClick={async () => {
        const url = location.href;
        if (navigator.share) {
          await navigator.share({ title: `${title} on fliq`, url }).catch(() => {});
        } else {
          await navigator.clipboard.writeText(url).catch(() => {});
          setCopied(true);
          setTimeout(() => setCopied(false), 1600);
        }
      }}
    >
      {copied ? <Check /> : <Share />}
    </button>
  );
}

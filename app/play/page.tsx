"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Player } from "@/components/Player";
import { listVault, openVaultItem } from "@/lib/vault";
import type { ClassicDetail } from "@/lib/archive";

type Source = { src: string; title: string; subtitle?: string; id: string; kind: "library" | "classic"; thumb?: string | null; quality?: string | null; revoke?: boolean };

function qualityLabel(h?: number) {
  if (!h) return null;
  if (h >= 2160) return "4K";
  if (h >= 1440) return "1440p";
  if (h >= 1080) return "1080p";
  if (h >= 720) return "720p";
  return `${h}p`;
}

function PlayInner() {
  const sp = useSearchParams();
  const router = useRouter();
  const [source, setSource] = useState<Source | null>(null);
  const [err, setErr] = useState("");
  const v = sp.get("v");
  const classic = sp.get("classic");

  useEffect(() => {
    let url: string | null = null;
    let live = true;
    (async () => {
      if (v) {
        // A video in the vault — check for an offline copy of a classic too.
        const opened = await openVaultItem(v).catch(() => null);
        if (!opened) return setErr("This video isn’t in your Library anymore.");
        url = opened.url;
        if (!live) return URL.revokeObjectURL(url);
        setSource({ src: url, title: opened.item.title, subtitle: opened.item.kind === "classic" ? `Offline · ${opened.item.year || "Classic"}` : "My Library · offline", id: opened.item.source ?? v, kind: opened.item.kind === "classic" ? "classic" : "library", thumb: opened.item.thumb, quality: qualityLabel(opened.item.height) });
      } else if (classic) {
        // Prefer the offline copy if this classic was saved to the Library.
        const saved = (await listVault().catch(() => [])).find((x) => x.source === classic);
        const opened = saved ? await openVaultItem(saved.id).catch(() => null) : null;
        if (opened) {
          url = opened.url;
          if (!live) return URL.revokeObjectURL(url);
          return setSource({ src: url, title: opened.item.title, subtitle: `Offline · ${opened.item.year || "Classic"}`, id: classic, kind: "classic", thumb: opened.item.thumb, quality: qualityLabel(opened.item.height) });
        }
        const res = await fetch(`/api/classics/${encodeURIComponent(classic)}`).catch(() => null);
        const d: ClassicDetail | null = res?.ok ? await res.json() : null;
        if (!d?.best) return setErr(navigator.onLine ? "No playable video file for this title." : "You’re offline. Save classics to your Library to watch them without internet.");
        if (live) setSource({ src: d.best.url, title: d.title, subtitle: [d.year, "Public domain"].filter(Boolean).join(" · "), id: d.id, kind: "classic", thumb: d.thumb, quality: qualityLabel(d.best.height) });
      } else setErr("Nothing to play.");
    })();
    return () => {
      live = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [v, classic]);

  const back = () => (history.length > 1 ? router.back() : router.push(v ? "/library" : "/classics"));

  if (err)
    return (
      <div className="page empty">
        <h3>Can’t play this</h3>
        <p>{err}</p>
        <button className="btn btn-primary" onClick={back} style={{ marginTop: 12 }}>Go back</button>
      </div>
    );
  if (!source) return <div className="player"><div className="p-spin" /></div>;
  return <Player src={source.src} title={source.title} subtitle={source.subtitle} progressId={source.kind === "library" ? v! : source.id} kind={source.kind} thumb={source.thumb} quality={source.quality} onBack={back} />;
}

export default function PlayPage() {
  return (
    <Suspense fallback={<div className="player"><div className="p-spin" /></div>}>
      <PlayInner />
    </Suspense>
  );
}

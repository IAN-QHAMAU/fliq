"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import * as I from "@/components/Icons";
import { Empty } from "@/components/Empty";
import {
  exportVaultItem, formatBytes, listVault, onVaultChange, probeVideo, removeVaultItem, requestPersistence,
  saveBlob, storageEstimate, updateVaultItem, type VaultItem,
} from "@/lib/vault";
import { clearProgress, useProgress } from "@/lib/store";

type Job = { id: string; name: string; progress: number; error?: string };

const VIDEO_EXT = /\.(mp4|m4v|webm|mkv|mov|ogv|avi)$/i;

function cleanTitle(name: string) {
  return name
    .replace(/\.[^.]+$/, "")
    .replace(/[._]+/g, " ")
    .replace(/\b(1080p|720p|2160p|4k|x264|x265|h264|h265|hevc|web-?dl|bluray|brrip|webrip|hdr|aac|ddp?5\.1)\b.*$/i, "")
    .replace(/\s+/g, " ")
    .trim();
}

function qualityOf(h?: number) {
  if (!h) return null;
  return h >= 2000 ? "4K" : h >= 1400 ? "1440p" : h >= 1000 ? "1080p" : h >= 700 ? "720p" : `${h}p`;
}

function fmtDur(s?: number) {
  if (!s) return "";
  const h = Math.floor(s / 3600);
  const m = Math.round((s % 3600) / 60);
  return h ? `${h}h ${m}m` : `${m}m`;
}

export default function LibraryPage() {
  const [items, setItems] = useState<VaultItem[] | null>(null);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [over, setOver] = useState(false);
  const [est, setEst] = useState({ usage: 0, quota: 0 });
  const [filter, setFilter] = useState<"all" | "file" | "classic">("all");
  const input = useRef<HTMLInputElement>(null);
  const progress = useProgress();

  const refresh = useCallback(() => {
    listVault().then(setItems).catch(() => setItems([]));
    storageEstimate().then(setEst);
  }, []);

  useEffect(() => {
    refresh();
    return onVaultChange(refresh);
  }, [refresh]);

  const importFiles = useCallback(async (files: File[]) => {
    const vids = files.filter((f) => f.type.startsWith("video/") || VIDEO_EXT.test(f.name));
    if (!vids.length) return;
    requestPersistence();
    for (const f of vids) {
      const jobId = Math.random().toString(36).slice(2);
      setJobs((j) => [...j, { id: jobId, name: f.name, progress: 0 }]);
      try {
        const tmp = URL.createObjectURL(f);
        const probe = await probeVideo(tmp);
        URL.revokeObjectURL(tmp);
        await saveBlob(
          f,
          { title: cleanTitle(f.name) || f.name, kind: "file", thumb: probe.thumb, duration: probe.duration, height: probe.height || undefined },
          (p) => setJobs((j) => j.map((x) => (x.id === jobId ? { ...x, progress: p } : x))),
        );
        setJobs((j) => j.filter((x) => x.id !== jobId));
      } catch (e) {
        const msg = (e as Error).name === "QuotaExceededError" ? "Not enough storage on this device." : "Couldn’t save this file.";
        setJobs((j) => j.map((x) => (x.id === jobId ? { ...x, error: msg } : x)));
      }
    }
  }, []);

  /* Opened via "Open with fliq" (File Handling API) */
  useEffect(() => {
    const lq = (window as unknown as { launchQueue?: { setConsumer: (cb: (p: { files: FileSystemFileHandle[] }) => void) => void } }).launchQueue;
    lq?.setConsumer(async (params) => {
      if (!params.files?.length) return;
      importFiles(await Promise.all(params.files.map((h) => h.getFile())));
    });
  }, [importFiles]);

  /* Shared from another app (Web Share Target) — the service worker parks files in a cache. */
  useEffect(() => {
    if (!new URLSearchParams(location.search).has("shared") || !("caches" in window)) return;
    (async () => {
      const cache = await caches.open("fliq-share");
      const reqs = await cache.keys();
      const files: File[] = [];
      for (const r of reqs) {
        const res = await cache.match(r);
        if (res) files.push(new File([await res.blob()], decodeURIComponent(res.headers.get("x-name") || "Shared video.mp4"), { type: res.headers.get("content-type") || "video/mp4" }));
        await cache.delete(r);
      }
      history.replaceState(null, "", "/library");
      importFiles(files);
    })();
  }, [importFiles]);

  const shown = (items ?? []).filter((x) => filter === "all" || x.kind === filter);
  const total = (items ?? []).reduce((a, b) => a + b.size, 0);

  return (
    <div className="page">
      <p className="eyebrow">Offline · full quality</p>
      <h1 className="page-title display">My Library</h1>
      <p className="muted" style={{ maxWidth: 620, fontSize: 16, marginTop: 0 }}>
        Add your own movies and fliq keeps them on this device, untouched, at their original resolution. Watch them anywhere, with no internet.
      </p>

      <div
        className={`drop${over ? " over" : ""}`}
        style={{ marginTop: 24 }}
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); importFiles(Array.from(e.dataTransfer.files)); }}
      >
        <div className="drop-icon"><I.Upload /></div>
        <h3>Add videos</h3>
        <p>Drop files here or pick them from your device. MP4 and WebM play everywhere; MKV and MOV depend on your browser.</p>
        <button className="btn btn-primary" style={{ marginTop: 10 }} onClick={() => input.current?.click()}><I.Plus /> Choose files</button>
        <input ref={input} type="file" accept="video/*,.mkv,.m4v" multiple hidden onChange={(e) => { importFiles(Array.from(e.target.files ?? [])); e.target.value = ""; }} />
      </div>

      {jobs.length > 0 && (
        <div style={{ display: "grid", gap: 8, marginTop: 16 }}>
          {jobs.map((j) => (
            <div key={j.id} className="job">
              <div style={{ display: "flex", justifyContent: "space-between", gap: 10, fontSize: 14 }}>
                <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{j.name}</span>
                {j.error ? (
                  <button className="row-link" onClick={() => setJobs((x) => x.filter((y) => y.id !== j.id))}>{j.error} ✕</button>
                ) : (
                  <span className="muted">{Math.round(j.progress * 100)}%</span>
                )}
              </div>
              {!j.error && <div className="job-bar"><i style={{ width: `${j.progress * 100}%` }} /></div>}
            </div>
          ))}
        </div>
      )}

      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10, margin: "32px 0 18px" }}>
        {(["all", "file", "classic"] as const).map((f) => (
          <button key={f} className="chip" aria-pressed={filter === f} onClick={() => setFilter(f)}>
            {f === "all" ? "Everything" : f === "file" ? "My videos" : "Saved classics"}
          </button>
        ))}
        <span className="muted" style={{ marginLeft: "auto", fontSize: 13 }}>
          {items?.length ?? 0} videos · {formatBytes(total)}{est.quota ? ` · ${formatBytes(Math.max(0, est.quota - est.usage))} free` : ""}
        </span>
      </div>

      {items === null ? (
        <div className="grid wide">{[0, 1, 2].map((i) => <div key={i} className="skeleton" style={{ aspectRatio: "16/9" }} />)}</div>
      ) : shown.length === 0 ? (
        <Empty mood={filter === "classic" ? "searching" : "popcorn"} color={filter === "classic" ? undefined : "#FFD27A"} title={filter === "classic" ? "No saved classics yet" : "Your library is empty"}>
          <p>{filter === "classic" ? "Open any classic and tap Save offline." : "Add a video above, or grab a free classic to watch offline."}</p>
          <Link href="/classics" className="btn btn-line"><I.Film /> Browse classics</Link>
        </Empty>
      ) : (
        <div className="grid wide">
          {shown.map((it) => {
            const p = progress[it.kind === "classic" ? it.source ?? it.id : it.id];
            const q = qualityOf(it.height);
            return (
              <div key={it.id} className="vault-card">
                <Link href={`/play?v=${it.id}`} className="card wide" aria-label={`Play ${it.title}`}>
                  <div className="card-img">
                    {it.thumb ? <img src={it.thumb} alt="" loading="lazy" /> : <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center" }}><I.Film width={40} height={40} /></div>}
                    {q && <span className="card-chip">{q}</span>}
                    <div className="card-overlay">
                      <strong>{it.title}</strong>
                      <span>{[it.year, fmtDur(it.duration), formatBytes(it.size)].filter(Boolean).join(" · ")}</span>
                    </div>
                    {p && <div className="card-progress"><i style={{ width: `${(p.position / (p.duration || 1)) * 100}%` }} /></div>}
                  </div>
                </Link>
                <div className="vault-actions">
                  <span className="pill-ok" style={{ marginRight: "auto" }}><I.Check /> Offline</span>
                  <button className="btn btn-line btn-sm" aria-label={`Rename ${it.title}`} onClick={() => { const t = prompt("Rename", it.title); if (t?.trim()) updateVaultItem(it.id, { title: t.trim() }); }}>Rename</button>
                  <button className="btn btn-line btn-sm btn-icon" style={{ width: 36 }} aria-label={`Save ${it.title} to device`} title="Save a copy to your device" onClick={() => exportVaultItem(it.id)}><I.Download /></button>
                  <button className="btn btn-line btn-sm btn-icon" style={{ width: 36 }} aria-label={`Delete ${it.title}`} onClick={() => { if (confirm(`Remove “${it.title}” from this device?`)) { removeVaultItem(it.id); clearProgress(it.source ?? it.id); } }}><I.Trash /></button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

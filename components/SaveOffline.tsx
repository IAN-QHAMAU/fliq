"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { downloadToVault, formatBytes, listVault, requestPersistence, type VaultItem } from "@/lib/vault";
import * as I from "./Icons";

type File = { url: string; size: number; height: number; name: string };

export function SaveOffline({ id, title, year, thumb, files }: { id: string; title: string; year: string; thumb: string; files: File[] }) {
  const [saved, setSaved] = useState<VaultItem | null>(null);
  const [state, setState] = useState<"idle" | "loading" | "error">("idle");
  const [prog, setProg] = useState({ loaded: 0, total: 0 });
  const [pick, setPick] = useState(0);
  const [err, setErr] = useState("");
  const ctrl = useRef<AbortController | null>(null);

  useEffect(() => {
    listVault().then((xs) => setSaved(xs.find((x) => x.source === id) ?? null)).catch(() => {});
    return () => ctrl.current?.abort();
  }, [id]);

  if (!files.length) return null;
  if (saved)
    return (
      <Link href={`/library`} className="btn btn-line"><I.Check /> Saved offline</Link>
    );

  const f = files[pick];
  const start = async () => {
    setState("loading");
    setErr("");
    requestPersistence();
    ctrl.current = new AbortController();
    try {
      const item = await downloadToVault(f.url, { title, kind: "classic", year, thumb, source: id, height: f.height || undefined }, {
        signal: ctrl.current.signal,
        onProgress: (loaded, total) => setProg({ loaded, total: total || f.size }),
      });
      setSaved(item);
      setState("idle");
    } catch (e) {
      if ((e as Error).name === "AbortError") return setState("idle");
      setErr((e as Error).name === "QuotaExceededError" ? "Not enough storage on this device." : "Download failed. Check your connection and try again.");
      setState("error");
    }
  };

  if (state === "loading") {
    const pct = prog.total ? (prog.loaded / prog.total) * 100 : 0;
    return (
      <div className="job" style={{ minWidth: 260 }}>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}>
          <span>Saving… {formatBytes(prog.loaded)}{prog.total ? ` / ${formatBytes(prog.total)}` : ""}</span>
          <button className="row-link" onClick={() => ctrl.current?.abort()}>Cancel</button>
        </div>
        <div className="job-bar"><i style={{ width: `${pct}%` }} /></div>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
      <button className="btn btn-ghost" onClick={start}><I.Download /> Save offline{f.size ? ` · ${formatBytes(f.size)}` : ""}</button>
      {files.length > 1 && (
        <select className="region-select" value={pick} onChange={(e) => setPick(Number(e.target.value))} aria-label="Quality">
          {files.map((x, i) => (
            <option key={x.url} value={i}>{x.height ? `${x.height}p` : x.name.split(".").pop()?.toUpperCase()} · {formatBytes(x.size)}</option>
          ))}
        </select>
      )}
      {err && <span className="muted" style={{ fontSize: 13, width: "100%" }}>{err}</span>}
    </div>
  );
}

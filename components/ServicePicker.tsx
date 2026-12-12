"use client";

import { useEffect, useState } from "react";
import { img } from "@/lib/images";
import { toggleService, updateSettings, useSettings } from "@/lib/store";
import type { Provider } from "@/lib/types";
import * as I from "./Icons";

/** Tick the streaming apps you already have; fliq then shows what's on them first. */
export function ServicePicker() {
  const s = useSettings();
  const mine = s.services ?? [];
  const [list, setList] = useState<Provider[] | null>(null);

  useEffect(() => {
    setList(null);
    fetch(`/api/services?region=${s.region}`)
      .then((r) => r.json())
      .then((d) => setList(d.services ?? []))
      .catch(() => setList([]));
  }, [s.region]);

  // Keep the cookie in step for older installs that saved services before the cookie existed.
  useEffect(() => {
    if (mine.length && !document.cookie.includes("fliq_services=")) updateSettings({ services: mine });
  }, [mine]);

  if (list === null) return <div className="svc-grid">{Array.from({ length: 8 }, (_, i) => <div key={i} className="skeleton" style={{ height: 52, borderRadius: 12 }} />)}</div>;
  if (!list.length) return <p className="muted" style={{ margin: "10px 0 0" }}>Couldn’t load the services for your country. Try again in a bit.</p>;
  const sorted = [...list.filter((p) => mine.includes(p.id)), ...list.filter((p) => !mine.includes(p.id))];
  return (
    <div className="svc-grid">
      {sorted.map((p) => (
        <button key={p.id} type="button" className="svc" aria-pressed={mine.includes(p.id)} onClick={() => toggleService(p.id)}>
          <img src={img(p.logoPath, "w92")!} alt="" loading="lazy" />
          <span>{p.name}</span>
          <I.Check className="tick" />
        </button>
      ))}
    </div>
  );
}

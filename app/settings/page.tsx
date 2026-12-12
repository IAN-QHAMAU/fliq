"use client";

import { useEffect, useState } from "react";
import { updateSettings, useSettings, wipeAllLocalData } from "@/lib/store";
import { formatBytes, listVault, requestPersistence, storageEstimate } from "@/lib/vault";
import { REGIONS } from "@/lib/regions";
import { ServicePicker } from "@/components/ServicePicker";

export default function SettingsPage() {
  const s = useSettings();
  const [est, setEst] = useState({ usage: 0, quota: 0 });
  const [persisted, setPersisted] = useState<boolean | null>(null);
  const [vaultCount, setVaultCount] = useState(0);

  useEffect(() => {
    storageEstimate().then(setEst);
    navigator.storage?.persisted?.().then(setPersisted).catch(() => setPersisted(false));
    listVault().then((x) => setVaultCount(x.length)).catch(() => {});
  }, []);

  return (
    <div className="page" style={{ maxWidth: 760 }}>
      <h1 className="page-title display">Settings</h1>

      <div className="form-row">
        <div>
          <strong>Country</strong>
          <p>Used for “Where to watch”, in-theater listings and age ratings.</p>
        </div>
        <select className="region-select" value={s.region} onChange={(e) => updateSettings({ region: e.target.value })}>
          {REGIONS.map(([c, n]) => <option key={c} value={c}>{n}</option>)}
        </select>
      </div>

      <div className="form-row" id="services" style={{ display: "block" }}>
        <strong>My services</strong>
        <p>Tick the apps you already have. fliq puts what’s on them first, marks them on every title, and can filter moods to just your apps.</p>
        <ServicePicker />
      </div>

      <div className="form-row">
        <div>
          <strong>Offline storage</strong>
          <p>
            {formatBytes(est.usage)} used{est.quota ? ` of ${formatBytes(est.quota)} available` : ""} · {vaultCount} video{vaultCount === 1 ? "" : "s"} in your Library
          </p>
          {est.quota > 0 && <div className="storage-bar" style={{ marginTop: 8, maxWidth: 360 }}><i style={{ width: `${Math.min(100, (est.usage / est.quota) * 100)}%` }} /></div>}
        </div>
      </div>

      <div className="form-row">
        <div>
          <strong>Protect downloads</strong>
          <p>{persisted ? "On. Your browser won’t clear your Library to free up space." : "Ask your browser not to clear your Library when space runs low."}</p>
        </div>
        <button className="btn btn-line btn-sm" disabled={!!persisted} onClick={async () => setPersisted(await requestPersistence())}>
          {persisted ? "Protected" : "Turn on"}
        </button>
      </div>

      <div className="form-row">
        <div>
          <strong>Reset fliq</strong>
          <p>Clears your watchlist, progress and settings. Videos in your Library are kept.</p>
        </div>
        <button className="btn btn-line btn-sm" onClick={() => confirm("Clear watchlist, progress and settings?") && wipeAllLocalData()}>Reset</button>
      </div>

      <p className="dim" style={{ fontSize: 13, marginTop: 28 }}>
        fliq has no accounts and no trackers. Everything you save stays on this device.
      </p>
    </div>
  );
}

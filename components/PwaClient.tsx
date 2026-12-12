"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import * as I from "./Icons";

type BIPEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

/** Registers the service worker, shows an offline pill and a friendly install prompt. */
export function PwaClient() {
  const [online, setOnline] = useState(true);
  const [installEvt, setInstallEvt] = useState<BIPEvent | null>(null);
  const [iosHint, setIosHint] = useState(false);
  const path = usePathname();

  useEffect(() => {
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
    const sync = () => setOnline(navigator.onLine);
    sync();
    window.addEventListener("online", sync);
    window.addEventListener("offline", sync);

    const dismissed = Number(localStorage.getItem("fliq:install-dismissed") || 0);
    const recentlyDismissed = Date.now() - dismissed < 1000 * 60 * 60 * 24 * 14;
    const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone;

    const onBip = (e: Event) => {
      e.preventDefault();
      if (!recentlyDismissed) setInstallEvt(e as BIPEvent);
    };
    window.addEventListener("beforeinstallprompt", onBip);

    // iOS Safari has no install event — show a one-time hint instead.
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) && !/crios|fxios/i.test(navigator.userAgent);
    let t: number | undefined;
    if (ios && !standalone && !recentlyDismissed) t = window.setTimeout(() => setIosHint(true), 6000);

    return () => {
      window.removeEventListener("online", sync);
      window.removeEventListener("offline", sync);
      window.removeEventListener("beforeinstallprompt", onBip);
      clearTimeout(t);
    };
  }, []);

  const dismiss = () => {
    localStorage.setItem("fliq:install-dismissed", String(Date.now()));
    setInstallEvt(null);
    setIosHint(false);
  };

  const hidden = path.startsWith("/play");

  return (
    <>
      {!online && !hidden && (
        <div className="offline-pill" role="status">
          <I.WifiOff width={16} height={16} /> Offline. Your Library still works.
        </div>
      )}
      {!hidden && (installEvt || iosHint) && (
        <div className="install" role="dialog" aria-label="Install fliq">
          <img src="/icons/icon-192.png" alt="" />
          <div>
            <strong>Install fliq</strong>
            {installEvt ? "Full-screen, faster, and works offline." : <>Tap <I.Share width={13} height={13} style={{ display: "inline", verticalAlign: "-2px" }} /> then “Add to Home Screen”.</>}
          </div>
          {installEvt && (
            <button
              className="btn btn-accent btn-sm"
              onClick={async () => {
                await installEvt.prompt();
                await installEvt.userChoice;
                setInstallEvt(null);
              }}
            >
              Install
            </button>
          )}
          <button className="icon-btn" aria-label="Dismiss" onClick={dismiss}><I.X /></button>
        </div>
      )}
    </>
  );
}

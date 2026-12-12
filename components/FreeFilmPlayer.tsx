"use client";

import { useEffect, useRef } from "react";
import { getProgress, saveProgress } from "@/lib/store";

type YTPlayer = { getCurrentTime(): number; getDuration(): number; destroy(): void };
type YTNamespace = {
  Player: new (
    el: HTMLElement,
    opts: {
      host: string;
      videoId: string;
      playerVars: Record<string, string | number>;
      events: { onStateChange?: (e: { data: number }) => void };
    },
  ) => YTPlayer;
};
declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let apiReady: Promise<YTNamespace> | null = null;
function loadApi(): Promise<YTNamespace> {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  apiReady ??= new Promise((resolve) => {
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      prev?.();
      resolve(window.YT!);
    };
    const s = document.createElement("script");
    s.src = "https://www.youtube.com/iframe_api";
    s.async = true;
    document.head.appendChild(s);
  });
  return apiReady;
}

/** Plays an official free film in the YouTube embed player and remembers where you stopped. */
export function FreeFilmPlayer({ id, title, thumb }: { id: string; title: string; thumb: string }) {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let player: YTPlayer | null = null;
    let timer: ReturnType<typeof setInterval> | undefined;
    let dead = false;
    const key = `yt:${id}`;
    const save = () => {
      if (!player) return;
      const position = player.getCurrentTime?.() ?? 0;
      const duration = player.getDuration?.() ?? 0;
      if (position > 20 && duration) saveProgress({ id: key, position, duration, title, kind: "free", thumb });
    };
    const start = Math.floor(getProgress(key)?.position ?? 0);

    loadApi().then((YT) => {
      if (dead || !host.current) return;
      const el = document.createElement("div");
      host.current.appendChild(el);
      player = new YT.Player(el, {
        host: "https://www.youtube-nocookie.com",
        videoId: id,
        playerVars: { autoplay: 1, rel: 0, playsinline: 1, modestbranding: 1, start },
        events: {
          onStateChange: (e) => {
            clearInterval(timer);
            if (e.data === 1) timer = setInterval(save, 10000); // playing
            else save();
          },
        },
      });
    });

    const onHide = () => document.visibilityState === "hidden" && save();
    document.addEventListener("visibilitychange", onHide);
    return () => {
      dead = true;
      save();
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onHide);
      player?.destroy();
    };
  }, [id, title, thumb]);

  return <div ref={host} className="video-frame free-frame" />;
}

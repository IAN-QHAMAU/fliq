"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import * as I from "./Icons";
import { getProgress, saveProgress, type Progress } from "@/lib/store";

const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2];

function fmt(t: number) {
  if (!Number.isFinite(t) || t < 0) t = 0;
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const s = Math.floor(t % 60);
  return h ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}` : `${m}:${String(s).padStart(2, "0")}`;
}

/** Convert SubRip (.srt) to WebVTT so the browser can render it. */
function srtToVtt(srt: string) {
  return "WEBVTT\n\n" + srt.replace(/\r/g, "").replace(/(\d+:\d+:\d+),(\d+)/g, "$1.$2").trim();
}

export type PlayerProps = {
  src: string;
  title: string;
  subtitle?: string;
  progressId: string;
  kind: Progress["kind"];
  thumb?: string | null;
  poster?: string | null;
  onBack: () => void;
  quality?: string | null;
};

export function Player({ src, title, subtitle, progressId, kind, thumb, poster, onBack, quality }: PlayerProps) {
  const wrap = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const seekRef = useRef<HTMLDivElement>(null);
  const idleTimer = useRef<number | undefined>(undefined);
  const lastTap = useRef<{ t: number; x: number }>({ t: 0, x: 0 });
  const subInput = useRef<HTMLInputElement>(null);

  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [dur, setDur] = useState(0);
  const [buf, setBuf] = useState(0);
  const [vol, setVol] = useState(1);
  const [muted, setMuted] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [fs, setFs] = useState(false);
  const [fill, setFill] = useState(false);
  const [idle, setIdle] = useState(false);
  const [waiting, setWaiting] = useState(true);
  const [menu, setMenu] = useState(false);
  const [toast, setToast] = useState<{ text: string; n: number } | null>(null);
  const [hover, setHover] = useState<{ x: number; t: number } | null>(null);
  const [dragging, setDragging] = useState(false);
  const [resumeAt, setResumeAt] = useState<number | null>(null);
  const [subs, setSubs] = useState<{ label: string; url: string }[]>([]);
  const [subOn, setSubOn] = useState<number>(-1);
  const [error, setError] = useState("");

  const flash = (text: string) => setToast({ text, n: Date.now() });

  /* ---------- idle UI ---------- */
  const poke = useCallback(() => {
    setIdle(false);
    clearTimeout(idleTimer.current);
    idleTimer.current = window.setTimeout(() => {
      if (!video.current?.paused) setIdle(true);
    }, 2800);
  }, []);

  /* ---------- actions ---------- */
  const toggle = useCallback(() => {
    const v = video.current;
    if (!v) return;
    if (v.paused) v.play().catch(() => {});
    else v.pause();
  }, []);

  const skip = useCallback((d: number) => {
    const v = video.current;
    if (!v) return;
    v.currentTime = Math.max(0, Math.min(v.duration || 0, v.currentTime + d));
    flash(d > 0 ? `+${d}s` : `${d}s`);
  }, []);

  const toggleFs = useCallback(async () => {
    const el = wrap.current as (HTMLDivElement & { webkitRequestFullscreen?: () => void }) | null;
    const v = video.current as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null;
    if (!el) return;
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (el.requestFullscreen) {
        await el.requestFullscreen();
        // Go landscape on phones.
        await (screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> }).lock?.("landscape").catch(() => {});
      } else if (v?.webkitEnterFullscreen) v.webkitEnterFullscreen(); // iPhone
    } catch {
      /* ignore */
    }
  }, []);

  const togglePip = useCallback(async () => {
    const v = video.current;
    if (!v) return;
    try {
      if (document.pictureInPictureElement) await document.exitPictureInPicture();
      else await v.requestPictureInPicture();
    } catch {
      flash("Picture-in-picture not supported");
    }
  }, []);

  const setVolume = useCallback((n: number) => {
    const v = video.current;
    if (!v) return;
    v.volume = Math.max(0, Math.min(1, n));
    v.muted = v.volume === 0;
  }, []);

  /* ---------- video events ---------- */
  useEffect(() => {
    const v = video.current;
    if (!v) return;
    const saved = getProgress(progressId);
    const savedVol = Number(localStorage.getItem("fliq:volume"));
    if (savedVol >= 0 && savedVol <= 1 && localStorage.getItem("fliq:volume") !== null) v.volume = savedVol;

    const onMeta = () => {
      setDur(v.duration);
      if (saved && saved.position > 15 && saved.position < v.duration - 30) setResumeAt(saved.position);
    };
    const onTime = () => {
      setTime(v.currentTime);
      if (v.buffered.length) setBuf(v.buffered.end(v.buffered.length - 1));
    };
    const onPlay = () => { setPlaying(true); poke(); };
    const onPause = () => { setPlaying(false); setIdle(false); };
    const onVol = () => { setVol(v.volume); setMuted(v.muted); localStorage.setItem("fliq:volume", String(v.volume)); };
    const onWait = () => setWaiting(true);
    const onPlaying = () => setWaiting(false);
    const onErr = () => setError("This video can’t be played in this browser. MP4 (H.264) and WebM play everywhere; MKV and HEVC depend on your device.");
    const onRate = () => setSpeed(v.playbackRate);

    v.addEventListener("loadedmetadata", onMeta);
    v.addEventListener("timeupdate", onTime);
    v.addEventListener("progress", onTime);
    v.addEventListener("play", onPlay);
    v.addEventListener("pause", onPause);
    v.addEventListener("volumechange", onVol);
    v.addEventListener("waiting", onWait);
    v.addEventListener("playing", onPlaying);
    v.addEventListener("canplay", onPlaying);
    v.addEventListener("error", onErr);
    v.addEventListener("ratechange", onRate);
    v.play().catch(() => setWaiting(false));

    return () => {
      v.removeEventListener("loadedmetadata", onMeta);
      v.removeEventListener("timeupdate", onTime);
      v.removeEventListener("progress", onTime);
      v.removeEventListener("play", onPlay);
      v.removeEventListener("pause", onPause);
      v.removeEventListener("volumechange", onVol);
      v.removeEventListener("waiting", onWait);
      v.removeEventListener("playing", onPlaying);
      v.removeEventListener("canplay", onPlaying);
      v.removeEventListener("error", onErr);
      v.removeEventListener("ratechange", onRate);
    };
  }, [src, progressId, poke]);

  /* ---------- save progress ---------- */
  useEffect(() => {
    const save = () => {
      const v = video.current;
      if (v && v.duration && v.currentTime > 5) saveProgress({ id: progressId, position: v.currentTime, duration: v.duration, title, kind, thumb });
    };
    const t = setInterval(save, 5000);
    window.addEventListener("pagehide", save);
    return () => {
      save();
      clearInterval(t);
      window.removeEventListener("pagehide", save);
    };
  }, [progressId, title, kind, thumb]);

  /* ---------- fullscreen + wake lock + media session ---------- */
  useEffect(() => {
    const on = () => setFs(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", on);
    return () => document.removeEventListener("fullscreenchange", on);
  }, []);

  useEffect(() => {
    let lock: { release: () => Promise<void> } | null = null;
    const nav = navigator as Navigator & { wakeLock?: { request: (t: "screen") => Promise<{ release: () => Promise<void> }> } };
    if (playing && nav.wakeLock) nav.wakeLock.request("screen").then((l) => (lock = l)).catch(() => {});
    return () => {
      lock?.release().catch(() => {});
    };
  }, [playing]);

  useEffect(() => {
    if (!("mediaSession" in navigator)) return;
    navigator.mediaSession.metadata = new MediaMetadata({ title, artist: subtitle ?? "fliq", artwork: thumb || poster ? [{ src: (thumb || poster)!, sizes: "480x270" }] : [] });
    navigator.mediaSession.setActionHandler("play", () => video.current?.play());
    navigator.mediaSession.setActionHandler("pause", () => video.current?.pause());
    navigator.mediaSession.setActionHandler("seekbackward", () => skip(-10));
    navigator.mediaSession.setActionHandler("seekforward", () => skip(10));
    return () => {
      (["play", "pause", "seekbackward", "seekforward"] as MediaSessionAction[]).forEach((a) => navigator.mediaSession.setActionHandler(a, null));
    };
  }, [title, subtitle, thumb, poster, skip]);

  /* ---------- keyboard ---------- */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.metaKey || e.ctrlKey) return;
      const v = video.current;
      if (!v) return;
      poke();
      switch (e.key.toLowerCase()) {
        case " ": case "k": e.preventDefault(); toggle(); break;
        case "arrowleft": case "j": e.preventDefault(); skip(e.key === "j" ? -10 : -5); break;
        case "arrowright": case "l": e.preventDefault(); skip(e.key === "l" ? 10 : 5); break;
        case "arrowup": e.preventDefault(); setVolume(v.volume + 0.1); flash(`Volume ${Math.round(v.volume * 100)}%`); break;
        case "arrowdown": e.preventDefault(); setVolume(v.volume - 0.1); flash(`Volume ${Math.round(v.volume * 100)}%`); break;
        case "m": v.muted = !v.muted; flash(v.muted ? "Muted" : "Sound on"); break;
        case "f": toggleFs(); break;
        case "p": togglePip(); break;
        case "c": if (subs.length) setSubOn((s) => (s + 1 >= subs.length ? -1 : s + 1)); break;
        case ">": case ".": if (e.shiftKey || e.key === ">") { v.playbackRate = Math.min(2, v.playbackRate + 0.25); flash(`${v.playbackRate}×`); } break;
        case "<": case ",": if (e.shiftKey || e.key === "<") { v.playbackRate = Math.max(0.25, v.playbackRate - 0.25); flash(`${v.playbackRate}×`); } break;
        case "escape": if (!document.fullscreenElement) onBack(); break;
        default:
          if (/^[0-9]$/.test(e.key) && v.duration) v.currentTime = (Number(e.key) / 10) * v.duration;
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [toggle, skip, setVolume, toggleFs, togglePip, poke, onBack, subs.length]);

  /* ---------- subtitles ---------- */
  useEffect(() => {
    const v = video.current;
    if (!v) return;
    Array.from(v.textTracks).forEach((t, i) => (t.mode = i === subOn ? "showing" : "hidden"));
  }, [subOn, subs]);

  const loadSubs = async (f: File) => {
    const text = await f.text();
    const vtt = /\.srt$/i.test(f.name) || !text.trim().startsWith("WEBVTT") ? srtToVtt(text) : text;
    const url = URL.createObjectURL(new Blob([vtt], { type: "text/vtt" }));
    setSubs((s) => {
      setSubOn(s.length);
      return [...s, { label: f.name.replace(/\.(srt|vtt)$/i, ""), url }];
    });
    flash("Subtitles on");
  };

  /* ---------- seek bar ---------- */
  const timeAt = (clientX: number) => {
    const r = seekRef.current!.getBoundingClientRect();
    const x = Math.max(0, Math.min(r.width, clientX - r.left));
    return { x, t: (x / r.width) * (dur || 0) };
  };
  const onSeekDown = (e: React.PointerEvent) => {
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    setDragging(true);
    const { t } = timeAt(e.clientX);
    if (video.current) video.current.currentTime = t;
  };
  const onSeekMove = (e: React.PointerEvent) => {
    const h = timeAt(e.clientX);
    setHover(h);
    if (dragging && video.current) video.current.currentTime = h.t;
  };

  /* ---------- touch: double-tap to seek ---------- */
  const onStageClick = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest("button, .p-seek, .p-menu, input, .p-resume")) return;
    const now = Date.now();
    const r = wrap.current!.getBoundingClientRect();
    const x = e.clientX - r.left;
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    if (coarse) {
      if (now - lastTap.current.t < 300) {
        if (x < r.width * 0.35) skip(-10);
        else if (x > r.width * 0.65) skip(10);
        lastTap.current = { t: 0, x };
        return;
      }
      lastTap.current = { t: now, x };
      if (idle) poke();
      else setIdle(true);
      return;
    }
    setMenu(false);
    toggle();
  };

  const pct = (n: number) => `${dur ? (n / dur) * 100 : 0}%`;

  return (
    <div
      ref={wrap}
      className={`player${idle && playing && !menu ? " idle" : ""}${fill ? " fill" : ""}`}
      onMouseMove={poke}
      onClick={onStageClick}
      onDoubleClick={(e) => {
        if (!window.matchMedia("(pointer: coarse)").matches && !(e.target as HTMLElement).closest("button, .p-seek")) toggleFs();
      }}
    >
      <video ref={video} src={src} poster={poster ?? undefined} playsInline preload="auto">
        {subs.map((s, i) => <track key={s.url} kind="subtitles" src={s.url} label={s.label} default={i === subOn} />)}
      </video>

      {waiting && !error && <div className="p-spin" aria-label="Loading" />}
      {toast && <div key={toast.n} className="p-toast">{toast.text}</div>}
      {error && (
        <div className="notice" style={{ position: "absolute", maxWidth: 480, margin: 20 }}>
          <I.Info /> <span>{error}</span>
        </div>
      )}

      <div className="p-ui">
        <div className="p-top">
          <button className="icon-btn" onClick={onBack} aria-label="Back"><I.ArrowLeft /></button>
          <div style={{ minWidth: 0 }}>
            <strong style={{ display: "block" }}>{title}</strong>
            {subtitle && <span className="muted" style={{ fontSize: 13 }}>{subtitle}</span>}
          </div>
          {quality && <span className="badge">{quality}</span>}
        </div>

        <div className="p-center">
          <button onClick={() => skip(-10)} aria-label="Back 10 seconds"><I.Back10 /></button>
          <button className="big" onClick={toggle} aria-label={playing ? "Pause" : "Play"}>{playing ? <I.Pause /> : <I.Play />}</button>
          <button onClick={() => skip(10)} aria-label="Forward 10 seconds"><I.Fwd10 /></button>
        </div>

        <div className="p-bottom">
          <div
            ref={seekRef}
            className="p-seek"
            role="slider"
            aria-label="Seek"
            aria-valuemin={0}
            aria-valuemax={Math.round(dur)}
            aria-valuenow={Math.round(time)}
            aria-valuetext={`${fmt(time)} of ${fmt(dur)}`}
            tabIndex={0}
            onPointerDown={onSeekDown}
            onPointerMove={onSeekMove}
            onPointerUp={() => setDragging(false)}
            onPointerLeave={() => !dragging && setHover(null)}
          >
            <div className="p-track">
              <div className="p-buf" style={{ width: pct(buf) }} />
              <div className="p-played" style={{ width: pct(time) }} />
              <div className="p-thumb" style={{ left: pct(time) }} />
            </div>
            {hover && <div className="p-hover" style={{ left: hover.x }}>{fmt(hover.t)}</div>}
          </div>

          <div className="p-row">
            <button className="icon-btn" onClick={toggle} aria-label={playing ? "Pause" : "Play"}>{playing ? <I.Pause /> : <I.Play />}</button>
            <button className="icon-btn" onClick={() => video.current && (video.current.muted = !video.current.muted)} aria-label={muted ? "Unmute" : "Mute"}>
              {muted || vol === 0 ? <I.Mute /> : <I.Volume />}
            </button>
            <input className="p-vol" type="range" min={0} max={1} step={0.05} value={muted ? 0 : vol} onChange={(e) => setVolume(Number(e.target.value))} aria-label="Volume" />
            <span className="p-time">{fmt(time)} / {fmt(dur)}</span>
            <span className="p-spacer" />
            <button className="icon-btn" onClick={() => (subs.length ? setSubOn((s) => (s + 1 >= subs.length ? -1 : s + 1)) : subInput.current?.click())} aria-label="Subtitles" style={subOn >= 0 ? { color: "var(--accent)" } : undefined}>
              <I.Subtitles />
            </button>
            <button className="icon-btn" onClick={() => setMenu((m) => !m)} aria-label="Playback settings" aria-expanded={menu}><I.Gauge /></button>
            <button className="icon-btn" onClick={togglePip} aria-label="Picture in picture"><I.Pip /></button>
            <button className="icon-btn" onClick={toggleFs} aria-label={fs ? "Exit full screen" : "Full screen"}>{fs ? <I.Shrink /> : <I.Expand />}</button>
          </div>
        </div>
      </div>

      {menu && (
        <div className="p-menu" onClick={(e) => e.stopPropagation()}>
          <h5>Speed</h5>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)" }}>
            {SPEEDS.map((s) => (
              <button key={s} aria-pressed={speed === s} onClick={() => video.current && (video.current.playbackRate = s)} style={{ justifyContent: "center" }}>{s}×</button>
            ))}
          </div>
          <h5>Picture</h5>
          <button aria-pressed={!fill} onClick={() => setFill(false)}>Fit <span className="dim">whole frame</span></button>
          <button aria-pressed={fill} onClick={() => setFill(true)}>Fill <span className="dim">crop to screen</span></button>
          <h5>Subtitles</h5>
          <button aria-pressed={subOn === -1} onClick={() => setSubOn(-1)}>Off</button>
          {subs.map((s, i) => <button key={s.url} aria-pressed={subOn === i} onClick={() => setSubOn(i)}>{s.label}</button>)}
          <button onClick={() => subInput.current?.click()}>Load .srt / .vtt…</button>
        </div>
      )}

      {resumeAt !== null && (
        <div className="p-resume" onClick={(e) => e.stopPropagation()}>
          <span style={{ fontSize: 14 }}>Resume from {fmt(resumeAt)}?</span>
          <button className="btn btn-accent btn-sm" onClick={() => { if (video.current) video.current.currentTime = resumeAt; setResumeAt(null); }}>Resume</button>
          <button className="btn btn-ghost btn-sm" onClick={() => setResumeAt(null)}>Start over</button>
        </div>
      )}

      <input ref={subInput} type="file" accept=".srt,.vtt,text/vtt" hidden onChange={(e) => e.target.files?.[0] && loadSubs(e.target.files[0])} />
    </div>
  );
}

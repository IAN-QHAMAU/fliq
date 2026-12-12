"use client";

import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import type { Video } from "@/lib/types";
import * as I from "./Icons";

export function TrailerModal({ videos, title, onClose }: { videos: Video[]; title: string; onClose: () => void }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  const v = videos[i];
  // youtube-nocookie keeps the embed tracking-light; vq=hd2160 asks YouTube to start at its highest quality.
  const src = v ? `https://www.youtube-nocookie.com/embed/${v.key}?autoplay=1&rel=0&modestbranding=1&playsinline=1&vq=hd2160` : "";

  return createPortal(
    <div className="modal" role="dialog" aria-modal="true" aria-label={`${title} trailer`} onClick={onClose}>
      <div className="modal-inner" onClick={(e) => e.stopPropagation()}>
        <div className="modal-top">
          <strong>{title}</strong>
          <span className="dim" style={{ fontSize: 13 }}>{v?.name}</span>
          <button className="icon-btn" onClick={onClose} aria-label="Close"><I.X /></button>
        </div>
        <div className="video-frame">
          {v ? (
            <iframe key={v.key} src={src} title={v.name} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
          ) : (
            <div className="empty">No trailer available.</div>
          )}
        </div>
        {videos.length > 1 && (
          <div className="trailer-picks">
            {videos.map((x, idx) => (
              <button key={x.key} className="chip" aria-pressed={idx === i} onClick={() => setI(idx)}>
                {x.type}{videos.filter((y) => y.type === x.type).length > 1 ? ` ${videos.filter((y, j) => y.type === x.type && j <= idx).length}` : ""}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}

export function TrailerButton({
  videos,
  title,
  variant = "ghost",
  label = "Trailer",
  onOpenChange,
}: {
  videos: Video[];
  title: string;
  variant?: "ghost" | "primary" | "line";
  label?: string;
  onOpenChange?: (open: boolean) => void;
}) {
  const [open, setOpen] = useState(false);
  // Snapshot the list when opened so a parent re-render can never swap the playing video.
  const [playing, setPlaying] = useState<Video[]>([]);
  const close = useCallback(() => {
    setOpen(false);
    onOpenChange?.(false);
  }, [onOpenChange]);
  if (!videos.length) return null;
  return (
    <>
      <button
        type="button"
        className={`btn btn-${variant}`}
        onClick={() => {
          setPlaying(videos);
          setOpen(true);
          onOpenChange?.(true);
        }}
      >
        <I.Play /> {label}
      </button>
      {open && <TrailerModal videos={playing} title={title} onClose={close} />}
    </>
  );
}

import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "fliq — your pocket movie house",
    short_name: "fliq",
    description: "Discover films, watch your own movies offline in full quality, and find where to stream anything.",
    start_url: "/?source=pwa",
    scope: "/",
    display: "standalone",
    display_override: ["window-controls-overlay", "standalone"],
    orientation: "any",
    background_color: "#08080a",
    theme_color: "#08080a",
    categories: ["entertainment", "video"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "My Library", url: "/library", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Search", url: "/search", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Watchlist", url: "/watchlist", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    ],
    file_handlers: [{ action: "/library", accept: { "video/*": [".mp4", ".m4v", ".webm", ".mkv", ".mov"] } }],
    share_target: {
      action: "/library/share",
      method: "POST",
      enctype: "multipart/form-data",
      params: { files: [{ name: "video", accept: ["video/*"] }] },
    },
  } as MetadataRoute.Manifest;
}

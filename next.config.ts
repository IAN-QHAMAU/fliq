import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Artwork is served straight from TMDB's CDN at the right size,
    // so there is no lossy re-encode step (one cause of blurry posters).
    unoptimized: true,
  },
  async headers() {
    return [
      {
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Service-Worker-Allowed", value: "/" },
        ],
      },
    ];
  },
};

export default nextConfig;

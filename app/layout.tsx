import type { Metadata, Viewport } from "next";
import "@fontsource-variable/inter";
import "@fontsource-variable/bricolage-grotesque";
import "@fontsource-variable/jetbrains-mono";
import "./globals.css";
import { Nav } from "@/components/Nav";
import { PwaClient } from "@/components/PwaClient";
import Link from "next/link";

export const metadata: Metadata = {
  title: { default: "fliq — your pocket movie house", template: "%s · fliq" },
  description: "Discover films and series, watch your own movies in full quality offline, and find where to stream anything.",
  applicationName: "fliq",
  appleWebApp: { capable: true, title: "fliq", statusBarStyle: "black-translucent" },
  icons: {
    icon: [{ url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }, { url: "/icons/icon.svg", type: "image/svg+xml" }],
    apple: "/icons/apple-touch-icon.png",
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#08080a",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://image.tmdb.org" crossOrigin="" />
      </head>
      <body>
        <a href="#main" className="sr-only">Skip to content</a>
        <Nav />
        <main id="main">{children}</main>
        <footer className="footer">
          <img src="/brand/fliq-wordmark-light.svg" alt="fliq" height={22} style={{ height: 22, width: "auto", opacity: 0.8 }} />
          <Link href="/settings">Settings</Link>
          <a href="https://www.themoviedb.org" target="_blank" rel="noreferrer">Film &amp; TV data by TMDB</a>
          <a href="https://www.justwatch.com" target="_blank" rel="noreferrer">Streaming availability by JustWatch</a>
          <a href="https://archive.org/details/feature_films" target="_blank" rel="noreferrer">Classics from the Internet Archive</a>
          <span className="dim">This product uses the TMDB API but is not endorsed or certified by TMDB.</span>
        </footer>
        <PwaClient />
      </body>
    </html>
  );
}

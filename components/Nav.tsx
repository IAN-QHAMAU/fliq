"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import * as I from "./Icons";

const LINKS = [
  { href: "/", label: "Home", icon: I.Home },
  { href: "/discover", label: "Discover", icon: I.Compass },
  { href: "/free", label: "Free", icon: I.Play },
  { href: "/classics", label: "Classics", icon: I.Film, desktopOnly: true },
  { href: "/library", label: "My Library", short: "Library", icon: I.Library },
  { href: "/watchlist", label: "Watchlist", short: "Saved", icon: I.Bookmark },
];

const isActive = (path: string, href: string) => (href === "/" ? path === "/" : path.startsWith(href));

export function Nav() {
  const path = usePathname();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  if (path.startsWith("/play")) return null;

  return (
    <>
      <header className={`nav${scrolled ? " scrolled" : ""}`}>
        <Link href="/" className="logo" aria-label="fliq home">
          <img src="/brand/fliq-wordmark-light.svg" alt="fliq" width={70} height={47} />
        </Link>
        <nav className="nav-links" aria-label="Main">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} aria-current={isActive(path, l.href) ? "page" : undefined}>
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="nav-right">
          <Link href="/search" className="icon-btn" aria-label="Search"><I.Search /></Link>
          <Link href="/settings" className="icon-btn" aria-label="Settings"><I.Settings /></Link>
        </div>
      </header>
      <nav className="tabs" aria-label="Tabs">
        {LINKS.filter((l) => !("desktopOnly" in l)).map((l) => {
          const Icon = l.icon;
          return (
            <Link key={l.href} href={l.href} aria-current={isActive(path, l.href) ? "page" : undefined}>
              <Icon />
              {l.short ?? l.label}
            </Link>
          );
        })}
      </nav>
    </>
  );
}

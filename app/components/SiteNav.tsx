"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { site } from "../data/site";

const links = [
  { href: "/", label: "Home", match: ["/"] },
  { href: "/projects", label: "Work", match: ["/projects", "/soies"] },
  { href: "/blog", label: "Publication", match: ["/blog"] },
  { href: "/tools", label: "Tools", match: ["/tools", "/duct"] },
  { href: "/photos", label: "Photos", match: ["/photos"] },
  { href: "/about", label: "About", match: ["/about", "/journey"] },
  { href: "/learning", label: "Notes", match: ["/learning"] },
];

/** Hides as you scroll down, comes back as soon as you scroll up. */
export default function SiteNav() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let last = window.scrollY;
    const update = () => {
      const y = window.scrollY;
      setScrolled(y > 24);
      if (Math.abs(y - last) > 6) {
        setHidden(y > last && y > 240);
        last = y;
      }
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;

    const handleDocumentKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.__lenis?.stop();
    document.addEventListener("keydown", handleDocumentKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.__lenis?.start();
      document.removeEventListener("keydown", handleDocumentKeyDown);
    };
  }, [menuOpen]);

  // Close the sheet if the viewport grows past the mobile breakpoint.
  useEffect(() => {
    const query = window.matchMedia("(min-width: 64rem)");
    const close = () => query.matches && setMenuOpen(false);
    query.addEventListener("change", close);
    return () => query.removeEventListener("change", close);
  }, []);

  const isCurrent = (match: string[]) => match.includes(pathname);
  const state = [scrolled && "is-scrolled", hidden && !menuOpen && "is-hidden", menuOpen && "is-open"]
    .filter(Boolean)
    .join(" ");

  return (
    <header className={`site-nav ${state}`.trim()}>
      <nav className="site-nav__bar container" aria-label="Main">
        <Link href="/" className="site-nav__mark" onClick={() => setMenuOpen(false)}>
          Anish <em>Panthi</em>
        </Link>

        <ul className="site-nav__links">
          {links.slice(1).map((link) => (
            <li key={link.href}>
              <Link href={link.href} aria-current={isCurrent(link.match) ? "page" : undefined}>
                {link.label}
              </Link>
            </li>
          ))}
        </ul>

        <div className="site-nav__end">
          <Link className="site-nav__cta" href="/#contact">
            Let&apos;s talk
          </Link>
          <button
            ref={menuButtonRef}
            type="button"
            className="site-nav__toggle"
            aria-expanded={menuOpen}
            aria-controls="site-menu"
            onClick={() => setMenuOpen((open) => !open)}
          >
            <span className="sr-only">{menuOpen ? "Close menu" : "Open menu"}</span>
            <span className="site-nav__burger" aria-hidden="true">
              <span />
              <span />
            </span>
          </button>
        </div>
      </nav>

      <div id="site-menu" className="site-nav__sheet" hidden={!menuOpen} data-lenis-prevent="">
        <div className="container site-nav__sheet-inner">
          <ul className="site-nav__sheet-links">
            {links.map((link, index) => (
              <li key={link.href} style={{ "--i": index } as CSSProperties}>
                <Link
                  href={link.href}
                  aria-current={isCurrent(link.match) ? "page" : undefined}
                  onClick={() => setMenuOpen(false)}
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
          <div className="site-nav__sheet-foot">
            <a href={`mailto:${site.email}`}>{site.email}</a>
            <a href={site.cv.href} download>
              Download CV ↓
            </a>
          </div>
        </div>
      </div>
    </header>
  );
}

"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { useLens } from "./ui/useLens";

const PATHS: Record<string, string> = {
  home: "M4 11.5 12 5l8 6.5V20h-5.5v-5h-5v5H4z",
  work: "M4 8.5h16V19H4zM9 8.5V6h6v2.5M4 13h16",
  book: "M12 7c-2-1.5-4.5-2-8-2v13c3.5 0 6 .5 8 2 2-1.5 4.5-2 8-2V5c-3.5 0-6 .5-8 2zM12 7v13",
  tools: "M4 8h9M17 8h3M4 16h3M11 16h9M15 6v4M9 14v4",
  photos: "M4 6h16v12H4zM4 15l4.5-4 4 3.500L15 12l5 4",
  about: "M12 12.500a3.7 3.7 0 1 0 0-7.4 3.7 3.7 0 0 0 0 7.400zM5 19.500c.8-3.2 3.6-4.7 7-4.700s6.2 1.5 7 4.7",
  search: "M10.5 16.500a6 6 0 1 0 0-12 6 6 0 0 0 0 12zM15 15l5 5",
};
const DOCK = [
  ["/", "Home", "home"],
  ["/projects", "Work", "work"],
  ["/blog", "Publication", "book"],
  ["/tools", "Tools", "tools"],
  ["/photos", "Photos", "photos"],
  ["/about", "About", "about"],
] as const;

const PLACES: [href: string, name: string, words: string][] = [
  ["/", "Home", "start"],
  ["/projects", "Work", "projects portfolio"],
  ["/research", "O-Wind turbine", "research final year project cfd ansys solidworks"],
  ["/blog", "Publication", "industrial vision magazine articles"],
  ["/photos", "Photos", "gallery pictures"],
  ["/about", "About", "bio cv"],
  ["/journey", "Journey", "timeline certificates roles"],
  ["/learning", "Notes", "learning mep log"],
  ["/soies", "SOIES Nepal", "president events"],
  ["/tools", "HVAC tools", "calculators"],
  ["/duct", "Size a duct", "duct sizer equal friction 3d"],
  ["/line", "Run a duct workshop", "factory line simulation industrial engineering bottleneck 3d"],
  ["/tools#coil", "Supply air and coil", "cooling load psychrometric chart dew point condensate"],
  ["/tools#outdoor", "Outdoor air", "ventilation as 1668 people exhaust"],
  ["/tools#run", "Fan pressure", "static pressure esp fitting loss"],
  ["/tools#pipe", "Pipe size", "chilled water copper flow"],
  ["/tools#scale", "Drawing scale", "text height viewport sheet a1 autocad"],
  ["/tools#addin", "AutoCAD add-in", "lisp plugin download duct command"],
  ["/#contact", "Contact", "email message hire"],
];

const Icon = ({ name }: { name: string }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d={PATHS[name]} />
  </svg>
);

/**
 * A liquid glass dock that comes up from the bottom once you scroll, when the top bar slides away. It turns smoky over
 * dark sections, and steps aside at the end of the page. Ctrl+K, or the last icon, searches every page and tool.
 */
export default function GlassDock() {
  const path = usePathname();
  const router = useRouter();
  const dock = useRef<HTMLUListElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const drop = useRef<HTMLLIElement>(null);
  const [shown, setShown] = useState(false);
  const [query, setQuery] = useState("");
  const [at, setAt] = useState(0);
  useLens(dock, 15, "blur(2px) saturate(1.5)");
  useLens(dialog, 26, "blur(5px) saturate(1.6)");

  const found = useMemo(() => {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    return PLACES.filter(([, name, more]) => words.every((w) => `${name} ${more}`.toLowerCase().includes(w))).slice(0, 8);
  }, [query]);

  const search = () => {
    setQuery("");
    setAt(0);
    window.__lenis?.stop();
    dialog.current?.showModal();
  };

  useEffect(() => {
    let frame = 0;
    const look = () => {
      frame = 0;
      const y = window.scrollY;
      setShown(y > 420 && y < document.documentElement.scrollHeight - window.innerHeight - 110);
      const bar = dock.current;
      if (!bar) return;
      // What is behind the middle and both ends? Mostly dark wins.
      const box = bar.getBoundingClientRect();
      const dark = [0.1, 0.5, 0.9].filter((k) =>
        document
          .elementsFromPoint(box.left + box.width * k, window.innerHeight - 44)
          .find((el) => !el.closest(".dock"))
          ?.closest(".is-dark, .wall"),
      ).length;
      bar.dataset.over = dark > 1 ? "dark" : "light";
    };
    const scroll = () => {
      if (!frame) frame = requestAnimationFrame(look);
    };
    const key = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        if (!dialog.current?.open) search();
      }
    };
    scroll();
    window.addEventListener("scroll", scroll, { passive: true });
    window.addEventListener("keydown", key);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", scroll);
      window.removeEventListener("keydown", key);
    };
  }, []);

  // The icons lift under the pointer and the drop slides to the nearest one. Styles are set directly, so React stays out of it.
  const swell = (x: number | null) => {
    const bar = dock.current;
    if (!bar || !drop.current) return;
    const left = bar.getBoundingClientRect().left;
    let rest = bar.querySelector<HTMLElement>("[aria-current]");
    let close = 34;
    for (const item of bar.querySelectorAll<HTMLElement>("a, button")) {
      const box = item.getBoundingClientRect();
      const gap = x === null ? 999 : Math.abs(x - (box.left + box.width / 2));
      const near = Math.max(0, 1 - gap / 95);
      item.parentElement!.style.setProperty("--swell", (near * near * (3 - 2 * near)).toFixed(3));
      if (gap < close) [close, rest] = [gap, item];
    }
    if (rest) drop.current.style.transform = `translateX(${rest.getBoundingClientRect().left - left}px)`;
    drop.current.style.opacity = rest ? "1" : "0";
  };
  useEffect(() => swell(null), [path, shown]);

  const go = (href: string) => {
    dialog.current?.close();
    if (href.startsWith(`${path}#`)) window.location.hash = href.split("#")[1];
    else router.push(href);
  };

  return (
    <>
      <nav className={`dock${shown ? " is-up" : ""}`} aria-label="Quick links" inert={!shown}>
        <ul ref={dock} className="dock__bar glass" onPointerMove={(event) => event.pointerType === "mouse" && swell(event.clientX)} onPointerLeave={() => swell(null)}>
          <li ref={drop} className="dock__drop" aria-hidden="true" />
          {DOCK.map(([href, name, icon]) => (
            <li key={href}>
              <Link href={href} aria-current={path === href ? "page" : undefined}>
                <Icon name={icon} />
                <span className="dock__name">{name}</span>
              </Link>
            </li>
          ))}
          <li className="dock__search">
            <button type="button" onClick={search}>
              <Icon name="search" />
              <span className="dock__name">Search, Ctrl K</span>
            </button>
          </li>
        </ul>
      </nav>

      <dialog
        ref={dialog}
        className="finder glass"
        aria-label="Search this site"
        data-lenis-prevent=""
        onClose={() => window.__lenis?.start()}
        onClick={(event) => event.target === dialog.current && dialog.current.close()}
      >
        <input
          type="text"
          role="combobox"
          aria-expanded="true"
          aria-controls="finder-list"
          aria-activedescendant={found[at] ? `finder-${at}` : undefined}
          aria-label="Search pages and tools"
          placeholder="Go to a page or a tool"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setAt(0);
          }}
          onKeyDown={(event) => {
            const step = event.key === "ArrowDown" ? 1 : event.key === "ArrowUp" ? -1 : 0;
            if (step && found.length) {
              event.preventDefault();
              setAt((at + step + found.length) % found.length);
            }
            if (event.key === "Enter" && found[at]) go(found[at][0]);
          }}
        />
        <ul id="finder-list" role="listbox" aria-label="Results">
          {found.map(([href, name, more], i) => (
            <li key={href} id={`finder-${i}`} role="option" aria-selected={i === at} onPointerMove={() => setAt(i)} onClick={() => go(href)}>
              <span>{name}</span>
              <span>{more}</span>
            </li>
          ))}
          {!found.length && <li className="finder__none">Nothing matches that.</li>}
        </ul>
      </dialog>
    </>
  );
}

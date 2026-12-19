"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { GalleryPhoto } from "../../data/gallery";
import type { FeaturedMoment } from "../../data/moments";
import Lightbox from "../ui/Lightbox";

/**
 * Moments: a filmstrip of college photos. On wide screens the section pins and scrolling down slides the strip
 * sideways, with a progress rule under it. On phones, and under reduced motion, it is a plain sideways swipe.
 */
export default function Moments({ items, all }: { items: FeaturedMoment[]; all: GalleryPhoto[] }) {
  const sectionRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLOListElement>(null);
  const barRef = useRef<HTMLSpanElement>(null);
  const [open, setOpen] = useState<number | null>(null);

  useEffect(() => {
    const section = sectionRef.current;
    const track = trackRef.current;
    const bar = barRef.current;
    if (!section || !track || !bar) return;

    const wide = window.matchMedia("(min-width: 64rem)");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let distance = 0;
    let frame = 0;

    const pinned = () => wide.matches && !reduced.matches;

    const measure = () => {
      if (!pinned()) {
        section.style.removeProperty("--pin-h");
        track.style.transform = "";
        section.classList.remove("is-pinned");
        return;
      }
      section.classList.add("is-pinned");
      distance = Math.max(0, track.scrollWidth - track.clientWidth);
      section.style.setProperty("--pin-h", `${distance}px`);
      paint();
    };

    const paint = () => {
      frame = 0;
      if (!pinned()) return;
      const top = section.getBoundingClientRect().top;
      const progress = Math.max(0, Math.min(1, -top / Math.max(distance, 1)));
      track.style.transform = `translate3d(${(-progress * distance).toFixed(1)}px, 0, 0)`;
      bar.style.transform = `scaleX(${progress.toFixed(4)})`;
    };

    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(paint);
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(track);
    window.addEventListener("scroll", onScroll, { passive: true });
    wide.addEventListener("change", measure);
    reduced.addEventListener("change", measure);
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      window.removeEventListener("scroll", onScroll);
      wide.removeEventListener("change", measure);
      reduced.removeEventListener("change", measure);
    };
  }, []);

  return (
    <section ref={sectionRef} id="moments" className="moments is-dark" aria-labelledby="moments-title">
      <div className="moments__pin">
        <div className="container moments__head">
          <p className="label moments__label">
            <span className="moments__num">03</span> Moments
          </p>
          <h2 id="moments-title" className="moments__title">
            Four years, <em>in frames</em>
          </h2>
          <button type="button" className="moments__all arrow-link" onClick={() => setOpen(0)}>
            <span className="arrow-link__text">View all {all.length} photographs</span>
            <span className="arrow-link__glyph" aria-hidden="true">
              →
            </span>
          </button>
        </div>

        <ol ref={trackRef} className="moments__track">
          {items.map((item, index) => {
            const portrait = item.height > item.width;
            return (
              <li
                key={item.src}
                className={`moment${portrait ? " moment--tall" : ""}`}
                style={{ "--r": index % 2 ? 1 : -1 } as CSSProperties}
              >
                <button type="button" className="moment__frame" onClick={() => setOpen(Math.max(0, all.findIndex((photo) => photo.src === item.src)))}>
                  <span className="moment__photo">
                    <Image
                      src={item.src}
                      alt={item.alt}
                      fill
                      sizes={portrait ? "(min-width: 64rem) 24rem, 70vw" : "(min-width: 64rem) 40rem, 85vw"}
                      quality={85}
                      style={item.position ? { objectPosition: item.position } : undefined}
                    />
                  </span>
                </button>
                <p className="moment__caption">
                  <span className="moment__num">{String(index + 1).padStart(2, "0")}</span>
                  {item.caption}
                </p>
                <p className="moment__context mono">{item.context}</p>
              </li>
            );
          })}
        </ol>

        <div className="container moments__foot" aria-hidden="true">
          <span className="moments__rule">
            <span ref={barRef} className="moments__bar" />
          </span>
        </div>
      </div>

      {open !== null && all[open] && (
        <Lightbox
          compact
          title="Moments"
          photos={all}
          index={open}
          onIndexChange={setOpen}
          onClose={() => setOpen(null)}
        />
      )}
    </section>
  );
}

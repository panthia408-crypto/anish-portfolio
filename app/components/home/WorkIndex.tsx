"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

export type IndexItem = {
  id: string;
  title: string;
  meta: string;
  kind: string;
  href: string;
  external?: boolean;
  image: { src: string; width: number; height: number; position?: string };
};

function RowLink({ item, children, onEnter }: { item: IndexItem; children: ReactNode; onEnter: () => void }) {
  const props = { className: "windex__link", onPointerEnter: onEnter, onFocus: onEnter };
  if (item.external) {
    return (
      <a href={item.href} target="_blank" rel="noopener noreferrer" {...props}>
        {children}
        <span className="sr-only"> (opens in a new tab)</span>
      </a>
    );
  }
  return (
    <Link href={item.href} {...props}>
      {children}
    </Link>
  );
}

/**
 * The work, as a big numbered index. With a mouse, a preview of the row you point at floats beside the
 * pointer and swaps as you move down the list. On touch, each row carries its own thumbnail.
 */
export default function WorkIndex({ items }: { items: IndexItem[] }) {
  const listRef = useRef<HTMLOListElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<number | null>(null);

  useEffect(() => {
    const list = listRef.current;
    const preview = previewRef.current;
    if (!list || !preview) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

    let frame = 0;
    let x = 0;
    let y = 0;
    let cx = 0;
    let cy = 0;
    let last = 0;

    const tick = (now: number) => {
      const dt = last ? Math.min((now - last) / 1000, 0.05) : 0.016;
      last = now;
      const k = 1 - Math.exp(-dt * 8);
      cx += (x - cx) * k;
      cy += (y - cy) * k;
      preview.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0)`;
      frame = requestAnimationFrame(tick);
    };

    const onMove = (event: PointerEvent) => {
      x = event.clientX;
      y = event.clientY;
      if (!frame) {
        cx = x;
        cy = y;
        last = 0;
        frame = requestAnimationFrame(tick);
      }
    };

    const onLeave = () => {
      setActive(null);
      cancelAnimationFrame(frame);
      frame = 0;
    };

    list.addEventListener("pointermove", onMove);
    list.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(frame);
      list.removeEventListener("pointermove", onMove);
      list.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    <div className={`windex${active !== null ? " has-active" : ""}`}>
      <ol ref={listRef} className="windex__list">
        {items.map((item, index) => (
          <li
            key={item.id}
            className="windex__row"
            // A data attribute, not a class: React would overwrite the "is-in" class the scroll animator adds.
            data-active={active === index || undefined}
            data-animate=""
            style={{ "--i": index % 6 } as CSSProperties}
          >
            <RowLink item={item} onEnter={() => setActive(index)}>
              <span className="windex__num mono">{String(index + 1).padStart(2, "0")}</span>
              <span className="windex__thumb">
                <Image
                  src={item.image.src}
                  alt=""
                  width={item.image.width}
                  height={item.image.height}
                  sizes="6rem"
                  style={item.image.position ? { objectPosition: item.image.position } : undefined}
                />
              </span>
              <span className="windex__title">{item.title}</span>
              <span className="windex__kind mono">{item.kind}</span>
              <span className="windex__meta mono">{item.meta}</span>
              <span className="windex__arrow" aria-hidden="true">
                {item.external ? "↗" : "→"}
              </span>
            </RowLink>
          </li>
        ))}
      </ol>

      <div ref={previewRef} className="windex__preview" aria-hidden="true">
        {items.map((item, index) => (
          <span key={item.id} className={`windex__shot${active === index ? " is-on" : ""}`}>
            <Image
              src={item.image.src}
              alt=""
              width={item.image.width}
              height={item.image.height}
              sizes="22rem"
              style={item.image.position ? { objectPosition: item.image.position } : undefined}
            />
          </span>
        ))}
      </div>
    </div>
  );
}

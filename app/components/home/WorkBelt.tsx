"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import type { BeltItem, BeltShape } from "../../data/work";
import { useReducedMotion } from "../ui/useReducedMotion";

/** Drift speed in pixels per second. */
const SPEED = 30;
/** Cards start to bend once their centre is this far from the middle of the belt (0 = middle, 1 = edge). */
const BEND_FROM = 0.4;
/** The cards are rendered three times. The middle copy is the real, focusable one; the outer two let it loop. */
const COPIES = 3;
/** How far a pointer has to move sideways before a press turns into a drag. */
const DRAG_THRESHOLD = 6;
/** After a touch, drag or sideways scroll, the belt waits this long before it drifts again. */
const RESUME_AFTER = 2400;

const ratios: Record<BeltShape, number> = {
  a4: 210 / 297,
  landscape: 4 / 3,
  portrait: 3 / 4,
  screen: 16 / 10,
};

// Card widths follow --belt-h in home.css: 8rem tall on phones, up to 12rem on wide screens.
const sizes: Record<BeltShape, string> = {
  a4: "(min-width: 64rem) 9rem, 25vw",
  landscape: "(min-width: 64rem) 16rem, 45vw",
  portrait: "(min-width: 64rem) 9rem, 25vw",
  screen: "(min-width: 64rem) 20rem, 55vw",
};

type BeltProps = {
  items: BeltItem[];
  /** 1 drifts left, -1 drifts right. */
  direction?: 1 | -1;
  /** Which way the ends bend: the top row curls down at its ends and the bottom row up, so the two read as one loop. */
  row?: "top" | "bottom";
};

function CardLink({ item, hidden, children }: { item: BeltItem; hidden: boolean; children: ReactNode }) {
  const tabIndex = hidden ? -1 : undefined;
  if (item.external) {
    return (
      <a
        className="belt__card"
        href={item.href}
        target="_blank"
        rel="noopener noreferrer"
        tabIndex={tabIndex}
        draggable={false}
      >
        {children}
        <span className="sr-only"> (opens in a new tab)</span>
      </a>
    );
  }
  return (
    <Link className="belt__card" href={item.href} tabIndex={tabIndex} draggable={false}>
      {children}
    </Link>
  );
}

/**
 * One row of work cards on a conveyor belt. It drifts sideways on its own and loops forever, and near the
 * edges the cards bend toward the other row as if the belt wrapped round out of sight. Hovering or keyboard
 * focus holds it, and it can be dragged, flicked and scrolled sideways. A drag never counts as a click.
 */
export default function WorkBelt({ items, direction = 1, row = "top" }: BeltProps) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLUListElement>(null);
  const reducedMotion = useReducedMotion();
  const playingRef = useRef(!reducedMotion);

  useEffect(() => {
    playingRef.current = !reducedMotion;
  }, [reducedMotion]);

  useEffect(() => {
    const viewport = viewportRef.current;
    const track = trackRef.current;
    if (!viewport || !track) return;

    let start = 0; // where the track begins inside the belt (it lines up with the page column)
    let loop = 0; // width of one copy of the cards, gaps included
    let offset = 0; // how far the track is moved left; a card at x in the track shows at start + x - offset
    let speed = 0;
    let velocity = 0;
    let glideTo: number | null = null;
    let hovering = false;
    let pressed = false;
    let focusInside = false;
    let holdUntil = 0;
    let visible = false;
    let frame = 0;
    let last = 0;

    let pointerId: number | null = null;
    let startX = 0;
    let startY = 0;
    let startOffset = 0;
    let dragging = false;
    let suppressClick = false;
    let samples: { x: number; t: number }[] = [];
    let cards: HTMLElement[] = [];
    let centres: number[] = [];
    const bendSign = row === "top" ? 1 : -1;

    // With only a few cards, one copy can be narrower than the belt and the same card would show twice.
    // So the spare room is shared out between the cards: one copy then spans the belt plus one card,
    // and a card has always left one edge before its next copy appears at the other.
    const spread = () => {
      const own = [...track.children].slice(0, items.length) as HTMLElement[];
      const current = parseFloat(track.style.getPropertyValue("--belt-extra")) || 0;
      let content = 0;
      let widest = 0;
      own.forEach((card) => {
        const width = card.offsetWidth - current;
        content += width;
        widest = Math.max(widest, width);
      });
      const extra = Math.max(0, Math.ceil((viewport.clientWidth + widest - content) / items.length));
      if (extra !== current) track.style.setProperty("--belt-extra", `${extra}px`);
    };

    const measure = () => {
      spread();
      const first = track.children[0] as HTMLElement | undefined;
      const second = track.children[items.length] as HTMLElement | undefined;
      if (!first || !second) return;
      const nextLoop = second.offsetLeft - first.offsetLeft;
      const nextStart = track.offsetLeft;
      if (nextLoop <= 0) return;
      // The first time, offset becomes one loop, which shows the middle copy exactly where the server
      // put the first one. After a resize, the belt keeps its place in the loop.
      const phase = loop > 0 ? (offset - start) / loop : 1 - nextStart / nextLoop;
      start = nextStart;
      loop = nextLoop;
      offset = start + phase * loop;
      cards = [...track.children] as HTMLElement[];
      centres = cards.map((card) => card.offsetLeft + card.offsetWidth / 2);
    };

    // Keep the offset in [start, start + 2 * loop). One copy is wider than the belt (see spread),
    // so three copies always cover it.
    const wrap = () => {
      if (loop <= 0) return;
      let shift = 0;
      while (offset + shift >= start + 2 * loop) shift -= loop;
      while (offset + shift < start) shift += loop;
      if (shift !== 0) {
        offset += shift;
        startOffset += shift;
        if (glideTo !== null) glideTo += shift;
      }
    };

    const paint = () => {
      track.style.transform = `translate3d(${-offset}px, 0, 0)`;
      if (reducedMotion) return;
      // Bend each card by how near it is to an edge: it dips toward the other row, tilts and shrinks.
      const half = viewport.clientWidth / 2;
      if (half <= 0) return;
      cards.forEach((card, index) => {
        const u = (start + centres[index] - offset - half) / half;
        const reach = Math.min(Math.max((Math.abs(u) - BEND_FROM) / (1 - BEND_FROM), 0), 1.4);
        const e = Math.sign(u) * reach;
        card.style.transform =
          reach === 0
            ? ""
            : `translate3d(0, ${(bendSign * e * e * card.offsetHeight * 0.28).toFixed(1)}px, 0) rotate(${(bendSign * e * 11).toFixed(2)}deg) scale(${(1 - 0.16 * e * e).toFixed(3)})`;
      });
    };

    const tick = (now: number) => {
      const dt = last ? Math.min((now - last) / 1000, 0.05) : 0;
      last = now;

      if (!dragging) {
        if (glideTo !== null) {
          const remaining = glideTo - offset;
          offset += remaining * (1 - Math.exp(-dt * 9));
          if (Math.abs(remaining) < 0.5) {
            offset = glideTo;
            glideTo = null;
          }
          speed = 0;
        } else if (Math.abs(velocity) > 8) {
          offset += velocity * dt;
          velocity *= Math.exp(-dt * 3.2);
          speed = 0;
        } else {
          velocity = 0;
          const drift = playingRef.current && !hovering && !pressed && !focusInside && now >= holdUntil;
          // Ease in and out of the drift instead of starting or stopping dead.
          speed += ((drift ? SPEED * direction : 0) - speed) * (1 - Math.exp(-dt * 2.5));
          offset += speed * dt;
        }
      }

      wrap();
      paint();
      frame = requestAnimationFrame(tick);
    };

    const run = () => {
      if (frame || !visible || document.hidden) return;
      last = 0;
      frame = requestAnimationFrame(tick);
    };

    const halt = () => {
      cancelAnimationFrame(frame);
      frame = 0;
    };

    const onPointerDown = (event: PointerEvent) => {
      if (event.pointerType === "mouse" && event.button !== 0) return;
      pointerId = event.pointerId;
      startX = event.clientX;
      startY = event.clientY;
      startOffset = offset;
      dragging = false;
      pressed = true;
      velocity = 0;
      glideTo = null;
      samples = [{ x: event.clientX, t: event.timeStamp }];
    };

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerId !== pointerId) return;
      const dx = event.clientX - startX;
      if (!dragging) {
        const dy = event.clientY - startY;
        if (Math.abs(dx) < DRAG_THRESHOLD || Math.abs(dx) < Math.abs(dy)) return;
        dragging = true;
        viewport.setPointerCapture(event.pointerId);
        viewport.classList.add("is-dragging");
      }
      offset = startOffset - dx;
      samples.push({ x: event.clientX, t: event.timeStamp });
      if (samples.length > 5) samples.shift();
    };

    const onPointerEnd = (event: PointerEvent) => {
      if (event.pointerId !== pointerId) return;
      pointerId = null;
      pressed = false;
      if (event.pointerType !== "mouse") holdUntil = performance.now() + RESUME_AFTER;
      if (!dragging) return;

      dragging = false;
      viewport.classList.remove("is-dragging");
      if (viewport.hasPointerCapture(event.pointerId)) viewport.releasePointerCapture(event.pointerId);
      holdUntil = performance.now() + RESUME_AFTER;

      if (event.type === "pointerup") {
        // Fling: keep the speed of the last tenth of a second of the drag.
        const recent = samples.filter((sample) => event.timeStamp - sample.t < 120);
        if (recent.length > 1) {
          const first = recent[0];
          const latest = recent[recent.length - 1];
          const seconds = (latest.t - first.t) / 1000;
          if (seconds > 0) velocity = Math.max(-4000, Math.min(4000, -(latest.x - first.x) / seconds));
        }
        // The click that follows a drag must not open the card under the pointer.
        suppressClick = true;
        window.setTimeout(() => {
          suppressClick = false;
        }, 0);
      }
    };

    const onClickCapture = (event: MouseEvent) => {
      if (!suppressClick) return;
      suppressClick = false;
      event.preventDefault();
      event.stopPropagation();
    };

    const onWheel = (event: WheelEvent) => {
      const sideways = Math.abs(event.deltaX) > Math.abs(event.deltaY);
      if (!sideways && !event.shiftKey) return; // an ordinary wheel turn scrolls the page
      event.preventDefault();
      const unit = event.deltaMode === 1 ? 32 : event.deltaMode === 2 ? viewport.clientWidth : 1;
      offset += (sideways ? event.deltaX : event.deltaY) * unit;
      velocity = 0;
      glideTo = null;
      holdUntil = performance.now() + RESUME_AFTER;
    };

    const onPointerEnter = (event: PointerEvent) => {
      if (event.pointerType === "mouse") hovering = true;
    };

    const onPointerLeave = (event: PointerEvent) => {
      if (event.pointerType === "mouse") hovering = false;
    };

    // Keyboard focus holds the belt and glides the focused card to the middle. A mouse click also
    // focuses a link, but that shouldn't stop the belt, so only :focus-visible counts.
    const onFocusIn = (event: FocusEvent) => {
      const target = event.target;
      if (!(target instanceof HTMLElement) || !target.matches(":focus-visible")) return;
      const card = target.closest<HTMLElement>(".belt__item");
      if (!card) return;
      focusInside = true;
      velocity = 0;
      glideTo = start + card.offsetLeft - Math.max(0, (viewport.clientWidth - card.offsetWidth) / 2);
    };

    const onFocusOut = (event: FocusEvent) => {
      const next = event.relatedTarget;
      if (next instanceof Node && viewport.contains(next)) return;
      focusInside = false;
      holdUntil = performance.now() + RESUME_AFTER;
    };

    // The belt clips instead of scrolling, but if a browser scrolls it anyway, undo that.
    const onScroll = () => {
      if (viewport.scrollLeft !== 0) viewport.scrollLeft = 0;
    };

    const onVisibilityChange = () => (document.hidden ? halt() : run());

    viewport.dataset.live = "";
    viewport.scrollLeft = 0;
    measure();
    paint();

    const resizeObserver = new ResizeObserver(() => {
      measure();
      wrap();
      paint();
    });
    resizeObserver.observe(track);
    resizeObserver.observe(viewport);

    const intersectionObserver = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        if (visible) run();
        else halt();
      },
      { rootMargin: "120px 0px" },
    );
    intersectionObserver.observe(viewport);

    viewport.addEventListener("pointerdown", onPointerDown);
    viewport.addEventListener("pointermove", onPointerMove);
    viewport.addEventListener("pointerup", onPointerEnd);
    viewport.addEventListener("pointercancel", onPointerEnd);
    viewport.addEventListener("pointerenter", onPointerEnter);
    viewport.addEventListener("pointerleave", onPointerLeave);
    viewport.addEventListener("click", onClickCapture, true);
    viewport.addEventListener("wheel", onWheel, { passive: false });
    viewport.addEventListener("focusin", onFocusIn);
    viewport.addEventListener("focusout", onFocusOut);
    viewport.addEventListener("scroll", onScroll);
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      halt();
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      viewport.removeEventListener("pointerdown", onPointerDown);
      viewport.removeEventListener("pointermove", onPointerMove);
      viewport.removeEventListener("pointerup", onPointerEnd);
      viewport.removeEventListener("pointercancel", onPointerEnd);
      viewport.removeEventListener("pointerenter", onPointerEnter);
      viewport.removeEventListener("pointerleave", onPointerLeave);
      viewport.removeEventListener("click", onClickCapture, true);
      viewport.removeEventListener("wheel", onWheel);
      viewport.removeEventListener("focusin", onFocusIn);
      viewport.removeEventListener("focusout", onFocusOut);
      viewport.removeEventListener("scroll", onScroll);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [items.length, direction, row, reducedMotion]);

  return (
    <div
      className={`belt belt--${row}`}
      ref={viewportRef}
      role="region"
      aria-roledescription="carousel"
      aria-label={row === "top" ? "Work, first row" : "Work, second row"}
    >
      <ul className="belt__track" ref={trackRef}>
        {Array.from({ length: COPIES }, (_, copy) =>
          items.map((item) => {
            const hidden = copy !== 1;
            return (
              <li
                key={`${copy}-${item.id}`}
                className={`belt__item belt__item--${item.shape}`}
                aria-hidden={hidden || undefined}
                style={{ "--ratio": ratios[item.shape] } as CSSProperties}
              >
                <CardLink item={item} hidden={hidden}>
                  <span className="belt__media">
                    <Image
                      src={item.image.src}
                      alt=""
                      width={item.image.width}
                      height={item.image.height}
                      sizes={sizes[item.shape]}
                      draggable={false}
                      style={item.image.position ? { objectPosition: item.image.position } : undefined}
                    />
                  </span>
                  <span className="belt__caption">
                    <span className="belt__meta mono">{item.meta}</span>
                    <span className="belt__title">{item.title}</span>
                  </span>
                </CardLink>
              </li>
            );
          }),
        )}
      </ul>
    </div>
  );
}

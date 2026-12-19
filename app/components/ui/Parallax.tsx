"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * Moves its content a little slower than the page as it scrolls past, inside a clipped frame.
 * speed 0.1 means the content drifts by 10% of its distance from the middle of the screen.
 * Off under reduced motion.
 */
export default function Parallax({
  children,
  speed = 0.08,
  className = "",
}: {
  children: ReactNode;
  speed?: number;
  className?: string;
}) {
  const frameRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const frame = frameRef.current;
    const inner = innerRef.current;
    if (!frame || !inner || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let raf = 0;
    let visible = false;
    const paint = () => {
      raf = 0;
      const box = frame.getBoundingClientRect();
      const offset = box.top + box.height / 2 - window.innerHeight / 2;
      inner.style.transform = `translate3d(0, ${(offset * -speed).toFixed(1)}px, 0) scale(${1 + speed * 1.6})`;
    };
    const request = () => {
      if (visible && !raf) raf = requestAnimationFrame(paint);
    };
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      request();
    });
    io.observe(frame);
    paint();
    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", request);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener("scroll", request);
      window.removeEventListener("resize", request);
    };
  }, [speed]);

  return (
    <div ref={frameRef} className={`parallax ${className}`.trim()}>
      <div ref={innerRef} className="parallax__inner">
        {children}
      </div>
    </div>
  );
}

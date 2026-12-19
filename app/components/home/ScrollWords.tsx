"use client";

import { useEffect, useRef } from "react";

/**
 * A paragraph that lights up word by word as it is scrolled through, like a readout filling in.
 * Words wrapped in *asterisks* are set in the italic serif and light up in the accent.
 * Without JavaScript, or under reduced motion, every word is simply lit.
 */
export default function ScrollWords({ text, className = "" }: { text: string; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null);

  const tokens = text.split(/(\*[^*]+\*)/g).flatMap((part) => {
    if (!part) return [];
    const em = part.startsWith("*") && part.endsWith("*");
    const words = (em ? part.slice(1, -1) : part).split(/(\s+)/).filter(Boolean);
    return words.map((word) => ({ word, em, space: /^\s+$/.test(word) }));
  });

  useEffect(() => {
    const element = ref.current;
    if (!element || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const words = [...element.querySelectorAll<HTMLElement>("[data-w]")];
    element.classList.add("is-live");

    let frame = 0;
    const paint = () => {
      frame = 0;
      const box = element.getBoundingClientRect();
      const vh = window.innerHeight;
      // 0 when the top of the paragraph reaches 85% of the screen, 1 when its bottom reaches 45%.
      const start = vh * 0.85;
      const end = vh * 0.45;
      const progress = (start - box.top) / (start - end + box.height);
      const lit = Math.max(0, Math.min(1, progress)) * words.length;
      words.forEach((word, index) => {
        const amount = Math.max(0, Math.min(1, lit - index));
        word.style.setProperty("--lit", amount.toFixed(2));
      });
    };
    const request = () => {
      if (!frame) frame = requestAnimationFrame(paint);
    };
    paint();
    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", request);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", request);
      window.removeEventListener("resize", request);
    };
  }, []);

  return (
    <p ref={ref} className={`scroll-words ${className}`.trim()}>
      {tokens.map((token, index) =>
        token.space ? (
          " "
        ) : (
          <span key={index} data-w="" className={token.em ? "scroll-words__em" : undefined}>
            {token.word}
          </span>
        ),
      )}
    </p>
  );
}

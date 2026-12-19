"use client";

import { useEffect, type RefObject } from "react";

const SVG = "http://www.w3.org/2000/svg";
const made = new Map<string, SVGFilterElement>();
let shelf: SVGSVGElement | null = null;

/** A picture of how far light bends at each point: not at all in the middle, strongly towards the rounded rim. */
function map(w: number, h: number, r: number, band: number) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  const image = ctx.createImageData(w, h);
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const px = i + 0.5 - w / 2;
      const py = j + 0.5 - h / 2;
      const ax = Math.abs(px) - w / 2 + r;
      const ay = Math.abs(py) - h / 2 + r;
      const mx = Math.max(ax, 0);
      const my = Math.max(ay, 0);
      const out = Math.hypot(mx, my);
      const depth = Math.min(Math.max(ax, ay), 0) + out - r; // below zero inside the shape
      const nx = out > 0 ? mx / out : ax > ay ? 1 : 0;
      const ny = out > 0 ? my / out : ax > ay ? 0 : 1;
      const t = Math.max(0, Math.min(1, 1 + depth / band));
      const bend = 1 - Math.sqrt(1 - t * t); // the slope of a round glass edge
      const k = (j * w + i) * 4;
      image.data[k] = 128 - 127 * bend * nx * Math.sign(px);
      image.data[k + 1] = 128 - 127 * bend * ny * Math.sign(py);
      image.data[k + 2] = 128;
      image.data[k + 3] = 255;
    }
  ctx.putImageData(image, 0, 0);
  return canvas.toDataURL();
}

/** An SVG filter that bends what is behind a box of this size. Red bends a little more than blue, as in real glass. */
function filter(w: number, h: number, r: number, band: number) {
  const id = `lens-${w}-${h}-${r}-${band}`;
  if (made.has(id)) return id;
  if (!shelf) {
    shelf = document.createElementNS(SVG, "svg");
    shelf.setAttribute("aria-hidden", "true");
    shelf.style.cssText = "position:absolute;width:0;height:0";
    document.body.append(shelf);
  }
  const f = document.createElementNS(SVG, "filter");
  const box = { id, x: 0, y: 0, width: w, height: h, filterUnits: "userSpaceOnUse", primitiveUnits: "userSpaceOnUse", "color-interpolation-filters": "sRGB" };
  for (const [k, v] of Object.entries(box)) f.setAttribute(k, String(v));
  const pull = band * 2.7;
  const only = ["1 0 0 0 0 0 0 0 0 0 0 0 0 0 0", "0 0 0 0 0 0 1 0 0 0 0 0 0 0 0", "0 0 0 0 0 0 0 0 0 0 0 0 1 0 0"];
  f.innerHTML =
    `<feImage href="${map(w, h, r, band)}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none" result="m"/>` +
    [1, 0.93, 0.86].map((k, n) => `<feDisplacementMap in="SourceGraphic" in2="m" scale="${(pull * k).toFixed(1)}" xChannelSelector="R" yChannelSelector="G"/><feColorMatrix values="${only[n]} 0 0 0 1 0" result="c${n}"/>`).join("") +
    `<feBlend in="c0" in2="c1" mode="screen" result="rg"/><feBlend in="rg" in2="c2" mode="screen"/>`;
  shelf.append(f);
  made.set(id, f);
  if (made.size > 12) {
    const [old, node] = made.entries().next().value!;
    node.remove();
    made.delete(old);
  }
  return id;
}

/**
 * Liquid glass: bends the page behind an element near its rim. Only Chromium can run an SVG filter on a backdrop,
 * so Safari and Firefox keep the plain blur in glass.css. The map is made once for each size.
 */
export function useLens(ref: RefObject<HTMLElement | null>, band: number, after: string) {
  useEffect(() => {
    const el = ref.current;
    const brands = (navigator as { userAgentData?: { brands: { brand: string }[] } }).userAgentData?.brands;
    if (!el || !brands?.some((b) => b.brand === "Chromium")) return;
    const fit = new ResizeObserver(() => {
      const w = Math.round(el.offsetWidth);
      const h = Math.round(el.offsetHeight);
      if (!w || !h) return;
      const r = Math.round(Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0, w / 2, h / 2));
      const value = `url(#${filter(w, h, r, Math.round(Math.min(band, h * 0.42)))}) ${after}`;
      if (el.style.backdropFilter !== value) el.style.backdropFilter = value;
    });
    fit.observe(el);
    return () => fit.disconnect();
  }, [ref, band, after]);
}

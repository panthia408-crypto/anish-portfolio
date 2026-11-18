"use client";

import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { useReducedMotion } from "../ui/useReducedMotion";

// A section through one air channel: wide at the inlet, narrowing to the outlet vent.
const VB_W = 640;
const VB_H = 240;
const MID = 120;
const X0 = 24;
const X1 = 616;
const TAPER_START = 190;
const TAPER_END = 450;
const H_IN = 150;
const LANES = [-0.72, -0.36, 0, 0.36, 0.72];
const PER_LANE = 7;
const PATENT = 2;
/** Inlet speed in SVG units per second. */
const V_IN = 70;

function heightAt(x: number, ratio: number) {
  const t = Math.min(Math.max((x - TAPER_START) / (TAPER_END - TAPER_START), 0), 1);
  const s = t * t * (3 - 2 * t);
  return H_IN + (H_IN / ratio - H_IN) * s;
}

function wall(ratio: number, side: -1 | 1) {
  const points: string[] = [];
  for (let x = X0; x <= X1; x += 8) points.push(`${x} ${(MID + (side * heightAt(x, ratio)) / 2).toFixed(1)}`);
  return `M${points.join("L")}`;
}

/** The solid between the wall and the edge of the sheet, hatched like a section cut. */
function solid(ratio: number, side: -1 | 1) {
  const edge = side === -1 ? 0 : VB_H;
  return `${wall(ratio, side)}L${X1} ${edge}L${X0} ${edge}Z`;
}

/**
 * Fig. 02: drag the inlet-to-outlet vent ratio and watch the air speed up through the narrowing channel.
 * Continuity only (area x speed stays constant); what that does to torque is what the study measures.
 */
export default function VentRatio() {
  const [ratio, setRatio] = useState(PATENT);
  const ratioRef = useRef(ratio);
  const dotsRef = useRef<SVGGElement>(null);
  const reduced = useReducedMotion();
  const id = useId();

  useEffect(() => {
    ratioRef.current = ratio;
  }, [ratio]);

  useEffect(() => {
    const group = dotsRef.current;
    if (!group) return;
    const dots = [...group.querySelectorAll("circle")];
    const span = X1 - X0;
    // Start evenly spread, each lane offset a little so the dots don't line up in columns.
    const xs = dots.map((_, i) => X0 + ((i % PER_LANE) / PER_LANE) * span + (Math.floor(i / PER_LANE) * span) / 23);

    const draw = () => {
      dots.forEach((dot, i) => {
        const x = X0 + ((((xs[i] - X0) % span) + span) % span);
        const lane = LANES[Math.floor(i / PER_LANE)];
        dot.setAttribute("cx", x.toFixed(1));
        dot.setAttribute("cy", (MID + (lane * heightAt(x, ratioRef.current)) / 2).toFixed(1));
      });
    };

    draw();
    if (reduced) return;

    let frame = 0;
    let last = 0;
    let visible = false;

    const tick = (now: number) => {
      const dt = last ? Math.min((now - last) / 1000, 0.05) : 0;
      last = now;
      xs.forEach((x, i) => {
        const wrapped = X0 + ((((x - X0) % span) + span) % span);
        // Continuity: the narrower the channel, the faster the air.
        xs[i] = x + ((V_IN * H_IN) / heightAt(wrapped, ratioRef.current)) * dt;
      });
      draw();
      frame = requestAnimationFrame(tick);
    };

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      cancelAnimationFrame(frame);
      last = 0;
      if (visible) frame = requestAnimationFrame(tick);
    });
    observer.observe(group.ownerSVGElement ?? group);

    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [reduced]);

  // Redraw the still dots when the ratio changes under reduced motion.
  useEffect(() => {
    if (!reduced || !dotsRef.current) return;
    dotsRef.current.querySelectorAll("circle").forEach((dot) => {
      const x = Number(dot.getAttribute("cx"));
      const lane = Number(dot.dataset.lane);
      dot.setAttribute("cy", (MID + (lane * heightAt(x, ratio)) / 2).toFixed(1));
    });
  }, [ratio, reduced]);

  const outletShare = Math.round(100 / ratio);
  const hOut = H_IN / ratio;

  return (
    <figure className="vent figure">
      <div className="vent__plate">
        <span className="figure__marks" aria-hidden="true" />
        <svg className="vent__svg" viewBox={`0 0 ${VB_W} ${VB_H}`} role="img" aria-labelledby={`${id}-desc`}>
          <desc id={`${id}-desc`}>
            Section through an air channel narrowing from inlet to outlet at {ratio.toFixed(1)} to 1. Air leaves about{" "}
            {ratio.toFixed(1)} times faster than it enters.
          </desc>
          <defs>
            <pattern id={`${id}-hatch`} width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <line x1="0" y1="0" x2="0" y2="8" className="vent__hatch" />
            </pattern>
          </defs>
          <path d={solid(ratio, -1)} fill={`url(#${id}-hatch)`} className="vent__solid" />
          <path d={solid(ratio, 1)} fill={`url(#${id}-hatch)`} className="vent__solid" />
          <path d={wall(ratio, -1)} className="vent__wall" />
          <path d={wall(ratio, 1)} className="vent__wall" />
          <line x1={X0} y1={MID} x2={X1} y2={MID} className="vent__axis" />

          <g ref={dotsRef} className="vent__dots">
            {LANES.flatMap((lane, l) =>
              Array.from({ length: PER_LANE }, (_, i) => (
                <circle key={`${l}-${i}`} r={2.6} cx={X0} cy={MID} data-lane={lane} />
              )),
            )}
          </g>

          <g className="vent__dim">
            <line x1={X0 + 10} y1={MID - H_IN / 2} x2={X0 + 10} y2={MID + H_IN / 2} />
            <text x={X0 + 18} y={MID - H_IN / 2 + 16}>
              A in
            </text>
            <line x1={X1 - 10} y1={MID - hOut / 2} x2={X1 - 10} y2={MID + hOut / 2} />
            <text x={X1 - 18} y={MID - hOut / 2 - 8} textAnchor="end">
              A out
            </text>
          </g>
        </svg>
      </div>

      <div className="vent__controls">
        <label className="label" htmlFor={`${id}-ratio`}>
          Inlet : outlet vent area
        </label>
        <div className="vent__slider">
          <input
            id={`${id}-ratio`}
            type="range"
            min={1}
            max={3}
            step={0.1}
            value={ratio}
            onChange={(event) => setRatio(Number(event.target.value))}
            aria-valuetext={`${ratio.toFixed(1)} to 1`}
            style={{ "--fill": `${((ratio - 1) / 2) * 100}%` } as CSSProperties}
          />
          <button
            type="button"
            className={`vent__patent mono${ratio === PATENT ? " is-on" : ""}`}
            style={{ left: `${((PATENT - 1) / 2) * 100}%` }}
            onClick={() => setRatio(PATENT)}
          >
            Patent 2:1
          </button>
        </div>
        <dl className="vent__readout">
          <div>
            <dt className="label">Ratio</dt>
            <dd>
              {ratio.toFixed(1)} : 1
            </dd>
          </div>
          <div>
            <dt className="label">Outlet area</dt>
            <dd>{outletShare}% of inlet</dd>
          </div>
          <div>
            <dt className="label">Outlet speed</dt>
            <dd>≈ {ratio.toFixed(1)} × inlet</dd>
          </div>
        </dl>
      </div>

      <figcaption className="figure__caption mono">
        <span className="figure__num">Fig. 02</span>
        <span>
          One channel in section. Continuity alone (area × speed stays constant). Whether faster air means more torque
          is what the vent study tests.
        </span>
      </figcaption>
    </figure>
  );
}

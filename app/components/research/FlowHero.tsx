"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type ReactNode,
} from "react";
import { FLOW, streamlines, velocityAt } from "../../lib/potentialFlow";
import HeroBackdrop from "../home/HeroBackdrop";
import { useReducedMotion } from "../ui/useReducedMotion";

const { width: W, height: H, cx: CX, cy: CY, r: R, wind: WIND, metresPerUnit: MPU } = FLOW;

/** Each turn of the wind, in degrees. Mixed so the field never just spins round. */
const VEERS = [135, -90, 180, 45, -135, 90];
const VEER_EVERY = 6000;

const noop = () => () => {};
/** False during server render and hydration, true after: the streamlines are drawn in the browser only. */
function useIsClient() {
  return useSyncExternalStore(noop, () => true, () => false);
}

type Probe = { x: number; y: number; speed: number; vx: number; vy: number } | { x: number; y: number; inside: true };

const quad = (p0: number[], p1: number[], p2: number[], t: number) =>
  [0, 1].map((i) => (1 - t) * (1 - t) * p0[i] + 2 * (1 - t) * t * p1[i] + t * t * p2[i]);

// One blade: a crescent from the hub to the rim, with the fin ladder across it. The rotor repeats it four times.
const TIP = [0.47 * R, -0.82 * R];
const OUTER = [-0.24 * R, -0.665 * R];
const INNER = [0.2 * R, -0.45 * R];
const BLADE = `M0 0Q${OUTER.join(" ")} ${TIP.join(" ")}Q${INNER.join(" ")} 0 0Z`;
const RUNGS = [0.28, 0.4, 0.52, 0.64, 0.76, 0.88].map((t) => {
  const a = quad([0, 0], OUTER, TIP, t);
  const b = quad([0, 0], INNER, TIP, t);
  return `M${a.map(Math.round).join(" ")}L${b.map(Math.round).join(" ")}`;
});

function Turbine() {
  const dim = -R - 52;
  return (
    <g className="flow__turbine" transform={`translate(${CX} ${CY})`}>
      <g className="flow__dims">
        <line x1={-R - 70} y1={0} x2={R + 70} y2={0} className="flow__centre" />
        <line x1={0} y1={-R - 24} x2={0} y2={R + 70} className="flow__centre" />
        <line x1={-R} y1={-14} x2={-R} y2={dim - 12} />
        <line x1={R} y1={-14} x2={R} y2={dim - 12} />
        <line x1={-R} y1={dim} x2={R} y2={dim} />
        <line x1={-R - 6} y1={dim + 6} x2={-R + 6} y2={dim - 6} className="flow__tick" />
        <line x1={R - 6} y1={dim + 6} x2={R + 6} y2={dim - 6} className="flow__tick" />
        <text x={0} y={dim - 12} textAnchor="middle">
          Ø 334
        </text>
      </g>
      <circle className="flow__shell" r={R} />
      <g className="flow__rotor">
        {[0, 90, 180, 270].map((angle) => (
          <g key={angle} transform={`rotate(${angle})`}>
            <path className="flow__blade" d={BLADE} />
            {RUNGS.map((d) => (
              <path key={d} className="flow__rung" d={d} />
            ))}
          </g>
        ))}
        <circle className="flow__lens" r={R * 0.2} />
      </g>
      <circle className="flow__hub" r={5} />
    </g>
  );
}

/**
 * The /research hero: the blueprint grid, ideal flow parting around the turbine, and a probe that reads the
 * local wind speed under the cursor. The wind changes direction every few seconds and the rotor keeps turning
 * the same way, which is the point of an omnidirectional turbine.
 */
export default function FlowHero({ children }: { children: ReactNode }) {
  const isClient = useIsClient();
  const reduced = useReducedMotion();
  const svgRef = useRef<SVGSVGElement>(null);
  const [angle, setAngle] = useState(0);
  const [auto, setAuto] = useState(true);
  const [probe, setProbe] = useState<Probe | null>(null);
  const veerIndex = useRef(0);
  const angleRef = useRef(0);

  const paths = useMemo(
    () => (isClient ? streamlines({ r: R, extent: Math.hypot(CX, H - CY) + 40, spacing: 64 }) : []),
    [isClient],
  );

  const veer = useCallback(() => {
    const next = angleRef.current + VEERS[veerIndex.current % VEERS.length];
    veerIndex.current += 1;
    angleRef.current = next;
    setAngle(next);
  }, []);

  useEffect(() => {
    if (!auto || reduced) return;
    const id = window.setInterval(() => {
      if (!document.hidden) veer();
    }, VEER_EVERY);
    return () => window.clearInterval(id);
  }, [auto, reduced, veer]);

  useEffect(() => {
    const svg = svgRef.current;
    const hero = svg?.parentElement;
    if (!svg || !hero) return;

    let frame = 0;
    let last: PointerEvent | null = null;

    const read = () => {
      frame = 0;
      const ctm = svg.getScreenCTM();
      if (!last || !ctm) return;
      const p = new DOMPoint(last.clientX, last.clientY).matrixTransform(ctm.inverse());
      const dx = p.x - CX;
      const dy = p.y - CY;
      // Into the wind's own frame, where it blows along +x, then the velocity back out again.
      const a = (angleRef.current * Math.PI) / 180;
      const cos = Math.cos(a);
      const sin = Math.sin(a);
      const local = velocityAt(dx * cos + dy * sin, -dx * sin + dy * cos, R, WIND);
      const x = dx * MPU;
      const y = -dy * MPU;
      if (!local) {
        setProbe({ x, y, inside: true });
        return;
      }
      setProbe({
        x,
        y,
        speed: Math.hypot(local.u, local.v),
        vx: local.u * cos - local.v * sin,
        vy: local.u * sin + local.v * cos,
      });
    };

    const onMove = (event: PointerEvent) => {
      last = event;
      if (!frame) frame = requestAnimationFrame(read);
    };
    const onLeave = () => setProbe(null);

    hero.addEventListener("pointermove", onMove);
    hero.addEventListener("pointerdown", onMove);
    hero.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(frame);
      hero.removeEventListener("pointermove", onMove);
      hero.removeEventListener("pointerdown", onMove);
      hero.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  const arrow = probe && !("inside" in probe) ? probe : null;
  const pointLength = arrow ? arrow.speed * 9 : 0;

  return (
    <section className="rhero" aria-labelledby="research-title">
      <HeroBackdrop />
      <svg
        ref={svgRef}
        className={`flow${reduced ? "" : " flow--live"}`}
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="xMaxYMid slice"
        aria-hidden="true"
      >
        <g className="flow__field" style={{ transform: `translate(${CX}px, ${CY}px) rotate(${angle}deg)` }}>
          {paths.map((d, index) => (
            <path key={index} d={d} className="flow__line" style={{ "--n": index % 7 } as CSSProperties} />
          ))}
        </g>
        <Turbine />
        {arrow && (
          <g
            className="flow__probe"
            transform={`translate(${CX + arrow.x / MPU} ${CY - arrow.y / MPU}) rotate(${(Math.atan2(arrow.vy, arrow.vx) * 180) / Math.PI})`}
          >
            <circle r={4} />
            <line x1={0} y1={0} x2={pointLength} y2={0} />
            <path d={`M${pointLength} 0l-10 -5v10z`} />
          </g>
        )}
      </svg>

      <div className="container rhero__inner">
        <div className="rhero__text">{children}</div>

        <div className="rhero__panel mono">
          <p className="rhero__row">
            <span className="label">Wind</span>
            <span className="rhero__dial" aria-hidden="true">
              <span style={{ transform: `rotate(${angle}deg)` }}>→</span>
            </span>
            <span>
              {WIND} m/s{auto && !reduced ? ", turning" : ""}
            </span>
            <button
              type="button"
              className="rhero__veer"
              onClick={() => {
                setAuto(false);
                veer();
              }}
            >
              Turn the wind
            </button>
          </p>
          <p className="rhero__row" aria-live="off">
            <span className="label">Probe</span>
            {!probe ? (
              <span className="rhero__hint">Point anywhere to read the local wind speed</span>
            ) : "inside" in probe ? (
              <span>Inside the rotor</span>
            ) : (
              <span>
                x {probe.x.toFixed(2)} m · y {probe.y.toFixed(2)} m · <b>|V| {probe.speed.toFixed(1)} m/s</b>
              </span>
            )}
          </p>
          <p className="rhero__row">
            <span className="label">Rotor</span>
            <span>Same direction, whichever way the wind blows</span>
          </p>
          <p className="rhero__note">Ideal flow past a cylinder, drawn to explain the idea. Not CFD output.</p>
        </div>
      </div>
    </section>
  );
}

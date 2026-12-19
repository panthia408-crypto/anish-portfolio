import type { CSSProperties, ReactNode } from "react";
import { FLOW, streamlines } from "../../lib/potentialFlow";
import HeroBackdrop from "../home/HeroBackdrop";

const { width: W, height: H, cx: CX, cy: CY, r: R } = FLOW;

// Computed once when the page is built: 7 lines above the axis and 7 below.
const LINES = streamlines(7, 46);

const quad = (p0: number[], p1: number[], p2: number[], t: number) =>
  [0, 1].map((i) => (1 - t) * (1 - t) * p0[i] + 2 * (1 - t) * t * p1[i] + t * t * p2[i]);

// One blade: a crescent from the hub to the rim, with the fin ladder across it. The rotor repeats it four times.
const TIP = [0.47 * R, -0.82 * R];
const OUTER = [-0.24 * R, -0.665 * R];
const INNER = [0.2 * R, -0.45 * R];
const BLADE = `M0 0Q${OUTER.join(" ")} ${TIP.join(" ")}Q${INNER.join(" ")} 0 0Z`;
const RUNGS = [0.28, 0.4, 0.52, 0.64, 0.76, 0.88]
  .map((t) => {
    const a = quad([0, 0], OUTER, TIP, t);
    const b = quad([0, 0], INNER, TIP, t);
    return `M${a.map(Math.round).join(" ")}L${b.map(Math.round).join(" ")}`;
  })
  .join("");

/** Where the rotor sits on the sheet, as percentages, so its own element lines up with the drawing. */
const rotorBox = {
  left: `${((CX - R) / W) * 100}%`,
  top: `${((CY - R) / H) * 100}%`,
  width: `${((2 * R) / W) * 100}%`,
} as CSSProperties;

/**
 * The /research hero: the blueprint grid, wind parting round the turbine, and a short read-out.
 * Everything is drawn on the server. The streamlines are static paths whose dashes drift; the rotor is a
 * separate element that the browser spins on the GPU, so nothing has to be repainted while it turns.
 */
export default function FlowHero({ children }: { children: ReactNode }) {
  const dim = CY - R - 46;
  return (
    <section className="rhero" aria-labelledby="research-title">
      <HeroBackdrop />

      <div className="flow" aria-hidden="true">
        <svg className="flow__sheet" viewBox={`0 0 ${W} ${H}`}>
          <g className="flow__lines">
            {LINES.map((d, index) => (
              <path key={index} d={d} style={{ "--n": index % 5 } as CSSProperties} />
            ))}
          </g>
          <g className="flow__dims">
            <line x1={CX - R - 60} y1={CY} x2={CX + R + 60} y2={CY} className="flow__centre" />
            <line x1={CX} y1={CY - R - 20} x2={CX} y2={CY + R + 60} className="flow__centre" />
            <line x1={CX - R} y1={CY - 12} x2={CX - R} y2={dim - 10} />
            <line x1={CX + R} y1={CY - 12} x2={CX + R} y2={dim - 10} />
            <line x1={CX - R} y1={dim} x2={CX + R} y2={dim} />
            <line x1={CX - R - 5} y1={dim + 5} x2={CX - R + 5} y2={dim - 5} className="flow__tick" />
            <line x1={CX + R - 5} y1={dim + 5} x2={CX + R + 5} y2={dim - 5} className="flow__tick" />
            <text x={CX} y={dim - 12} textAnchor="middle">
              Ø 334
            </text>
          </g>
          <circle className="flow__shell" cx={CX} cy={CY} r={R} />
        </svg>

        <svg className="flow__rotor" viewBox={`${-R} ${-R} ${2 * R} ${2 * R}`} style={rotorBox}>
          {[0, 90, 180, 270].map((angle) => (
            <g key={angle} transform={`rotate(${angle})`}>
              <path className="flow__blade" d={BLADE} />
              <path className="flow__rung" d={RUNGS} />
            </g>
          ))}
          <circle className="flow__lens" r={R * 0.2} />
          <circle className="flow__hub" r={5} />
        </svg>
      </div>

      <div className="container rhero__inner">
        <div className="rhero__text">{children}</div>

        <div className="rhero__panel mono">
          <dl className="rhero__rows">
          <div className="rhero__row">
            <dt className="label">Wind</dt>
            <dd>7 m/s, from any direction</dd>
          </div>
          <div className="rhero__row">
            <dt className="label">Rotor</dt>
            <dd>Turns the same way, whichever way the wind blows</dd>
          </div>
          <div className="rhero__row">
            <dt className="label">Model</dt>
            <dd>Four blades, Ø 334 mm</dd>
          </div>
          </dl>
          <p className="rhero__note">Air parting round the turbine, drawn to explain the idea. Not CFD output.</p>
        </div>
      </div>
    </section>
  );
}

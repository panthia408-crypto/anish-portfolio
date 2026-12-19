/**
 * A supply-air layout in plan, drawn the way an MEP sheet is: walls, an air-handling unit, a main duct that
 * steps down as it branches, ceiling diffusers, and a return path. Orange dashes run through the ducts as the air.
 * An illustration of the kind of system MEP design is about, not a drawing from a real project.
 */
export default function DuctPlan() {
  // Diffusers: [x, y], each fed by a branch from the main.
  const upper = [160, 290, 420, 540];
  const lower = [220, 350, 480];

  return (
    <svg className="duct" viewBox="0 0 640 400" role="img" aria-labelledby="duct-title">
      <title id="duct-title">Illustration: a supply-air duct layout in plan, with air moving through it</title>

      {/* Sheet grid and walls */}
      <defs>
        <pattern id="duct-grid" width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M20 0H0V20" className="duct__grid" />
        </pattern>
      </defs>
      <rect width="640" height="400" fill="url(#duct-grid)" />
      <path className="duct__wall" d="M20 40H620V370H20Z" />
      <path className="duct__wall duct__wall--thin" d="M120 40V130M120 280V370M380 40V110M380 300V370M500 300V370" />

      {/* Return air: dashed, back to the unit */}
      <path className="duct__return" d="M600 330H90V245" />
      <path className="duct__flow duct__flow--return" d="M600 330H90V245" />
      <text className="duct__tag" x="470" y="322">RA</text>

      {/* AHU */}
      <rect className="duct__ahu" x="36" y="160" width="70" height="80" />
      <path className="duct__ahu-fan" d="M71 186a14 14 0 1 0 0.01 0" />
      <path className="duct__ahu-blade" d="M71 200l10 -8M71 200l-10 8M71 200l8 10M71 200l-8 -10" />
      <text className="duct__tag duct__tag--strong" x="44" y="256">AHU-01</text>

      {/* Supply main, stepping down after each pair of branches */}
      <path className="duct__main" d="M106 188H280V212H106Z" />
      <path className="duct__main" d="M280 191H440V209H280Z" />
      <path className="duct__main" d="M440 194H580V206H440Z" />
      <path className="duct__flow" d="M106 200H580" />
      <text className="duct__tag" x="124" y="228">SA</text>

      {/* Branches and diffusers */}
      {upper.map((x, index) => (
        <g key={`u${x}`} className="duct__branch" style={{ animationDelay: `${index * 0.25}s` }}>
          <rect className="duct__run" x={x - 6} y="96" width="12" height="92" />
          <path className="duct__flow" d={`M${x} 188V96`} />
          <rect className="duct__diff" x={x - 16} y="64" width="32" height="32" />
          <path className="duct__diff-x" d={`M${x - 16} 64l32 32M${x + 16} 64l-32 32`} />
        </g>
      ))}
      {lower.map((x, index) => (
        <g key={`l${x}`} className="duct__branch" style={{ animationDelay: `${0.12 + index * 0.25}s` }}>
          <rect className="duct__run" x={x - 6} y="212" width="12" height="66" />
          <path className="duct__flow" d={`M${x} 212V278`} />
          <rect className="duct__diff" x={x - 16} y="278" width="32" height="32" />
          <path className="duct__diff-x" d={`M${x - 16} 278l32 32M${x + 16} 278l-32 32`} />
        </g>
      ))}

      {/* Title block */}
      <g className="duct__block">
        <path d="M440 345H620V370H440Z" />
        <text x="448" y="361">LEVEL 1 · SUPPLY AIR · NTS</text>
      </g>
    </svg>
  );
}

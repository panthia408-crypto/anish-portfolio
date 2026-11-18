// Ideal (potential) flow past a cylinder, used to draw the wind around the turbine in the /research hero.
// Stream function: psi = U * y * (1 - R^2 / r^2). Velocity: u = U(1 - R^2(x^2 - y^2)/r^4), v = -2U R^2 x y / r^4.
// It's an illustration of how air parts around a body, not CFD output.

/** The hero drawing: a 1600 x 800 sheet with the turbine centred at (CX, CY), radius R, in SVG units. */
export const FLOW = {
  width: 1600,
  height: 800,
  cx: 1240,
  cy: 380,
  r: 150,
  /** Free-stream wind speed in m/s, as in the v1 baseline run. */
  wind: 7,
  /** Metres per SVG unit: the turbine is 334 mm across. */
  metresPerUnit: 0.334 / 300,
} as const;

/** Height above the axis (y >= 0) of the streamline psi = U*c at horizontal position x. */
function streamY(x: number, c: number, r: number) {
  const f = (y: number) => y * (1 - (r * r) / (x * x + y * y));
  let lo = Math.sqrt(Math.max(r * r - x * x, 0)) + 1e-6;
  let hi = c + r;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (f(mid) < c) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/**
 * SVG path data for streamlines around the cylinder, centred on (0, 0) with the wind along +x.
 * Lines reach `extent` units in every direction so the field still fills the sheet when it is rotated.
 */
export function streamlines({ r, extent, spacing }: { r: number; extent: number; spacing: number }) {
  const xs: number[] = [];
  // Fine steps near the body where lines bend, coarse ones far away where they are straight.
  for (let x = -extent; x <= extent; ) {
    xs.push(x);
    x += Math.abs(x) < r * 3 ? 24 : 120;
  }
  if (xs[xs.length - 1] !== extent) xs.push(extent);

  const paths: string[] = [];
  for (let c = spacing / 2; c <= extent; c += spacing) {
    for (const sign of [-1, 1]) {
      const points = xs.map((x) => `${Math.round(x)} ${Math.round(sign * streamY(x, c, r))}`);
      paths.push(`M${points.join("L")}`);
    }
  }
  return paths;
}

/** Wind velocity (m/s) at a point given in SVG units relative to the turbine centre, wind along +x. */
export function velocityAt(x: number, y: number, r: number, wind: number) {
  const r2 = x * x + y * y;
  if (r2 < r * r) return null;
  const k = (r * r) / (r2 * r2);
  return { u: wind * (1 - k * (x * x - y * y)), v: -2 * wind * k * x * y };
}

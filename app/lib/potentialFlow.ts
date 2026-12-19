// Streamlines for the /research hero: wind parting around the turbine, drawn once on the server.
// One closed-form result does the work: in ideal flow past a cylinder of radius R, the streamline that starts
// at height c far upstream passes over the top of the body at y = (c + sqrt(c^2 + 4R^2)) / 2.
// Each line is a smooth curve from c, up to that height above the turbine, and back down to c.
// It's an illustration of how air parts around a body, not CFD output.

/** The drawing: a 1200 x 600 sheet with the turbine centred at (CX, CY), radius R, in SVG units. */
export const FLOW = {
  width: 1200,
  height: 600,
  cx: 780,
  cy: 300,
  r: 130,
} as const;

/** Height over the body's centre of the streamline that starts at height c (both measured from the axis). */
function crest(c: number, r: number) {
  return (c + Math.sqrt(c * c + 4 * r * r)) / 2;
}

/** SVG path data for `count` streamlines above and below the axis, `spacing` apart, across the whole sheet. */
export function streamlines(count: number, spacing: number) {
  const { width, height, cx, cy, r } = FLOW;
  const paths: string[] = [];
  for (let k = 0; k < count; k++) {
    const c = spacing / 2 + k * spacing;
    if (c > height / 2 + spacing) break;
    const lift = crest(c, r) - c;
    // The bend spans about three radii either side of the turbine; further out the line is straight.
    const reach = r * 3;
    for (const sign of [-1, 1]) {
      const y = Math.round(cy + sign * c);
      const top = Math.round(cy + sign * (c + lift));
      paths.push(
        `M0 ${y}H${cx - reach}C${cx - reach / 2} ${y} ${cx - reach / 2} ${top} ${cx} ${top}` +
          `S${cx + reach / 2} ${y} ${cx + reach} ${y}H${width}`,
      );
    }
  }
  return paths;
}

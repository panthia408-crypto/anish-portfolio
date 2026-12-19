// Duct sizing by the equal-friction method, for the live drawing on /duct.
// Friction: Darcy-Weisbach with the Swamee-Jain friction factor. Rectangular equivalents: Huebscher (ASHRAE).

/** Air at about 20 °C, and galvanised steel duct. SI units. */
const RHO = 1.2;
const MU = 1.81e-5;
const ROUGHNESS = 0.00009;
/** Ducts are made in steps of this many millimetres, and no narrower than MIN. */
const STEP = 50;
const MIN = 100;

/** Pressure lost to friction, in Pa per metre of straight round duct. Flow in L/s, diameter in mm. */
export function friction(flow: number, diameter: number) {
  if (flow <= 0) return 0;
  const d = diameter / 1000;
  const v = flow / 1000 / ((Math.PI * d * d) / 4);
  const re = (RHO * v * d) / MU;
  const f = re < 2300 ? 64 / re : 0.25 / Math.log10(ROUGHNESS / (3.7 * d) + 5.74 / re ** 0.9) ** 2;
  return ((f / d) * RHO * v * v) / 2;
}

/** The round diameter (mm) that loses `target` Pa per metre. Friction always falls as the duct grows, so bisect. */
export function roundFor(flow: number, target: number) {
  let low = 20;
  let high = 4000;
  for (let i = 0; i < 50; i++) {
    const mid = (low + high) / 2;
    if (friction(flow, mid) > target) low = mid;
    else high = mid;
  }
  return high;
}

/** Round duct with the same friction at the same flow as a rectangular one (mm). */
export const equivalent = (w: number, h: number) => (1.3 * (w * h) ** 0.625) / (w + h) ** 0.25;

export type Size = { width: number; height: number; speed: number; friction: number; aspect: number };

/** The narrowest standard width that stays within the friction target at a fixed duct height. */
export function sizeDuct(flow: number, height: number, target: number): Size {
  const needed = roundFor(flow, target);
  let width = MIN;
  while (equivalent(width, height) < needed && width < 6000) width += STEP;
  return {
    width,
    height,
    speed: (flow / 1000 / (width * height)) * 1e6,
    friction: friction(flow, equivalent(width, height)),
    aspect: Math.max(width, height) / Math.min(width, height),
  };
}

export type Section = Size & { flow: number; from: number; to: number };

/** Sizes every length of a main duct. `outlets` are in order along it; each length carries all the air still to come. */
export function sizeMain(outlets: { at: number; flow: number }[], start: number, height: number, target: number) {
  const sections: Section[] = [];
  let from = start;
  outlets.forEach((outlet, i) => {
    const flow = outlets.slice(i).reduce((sum, o) => sum + o.flow, 0);
    if (flow > 0) sections.push({ ...sizeDuct(flow, height, target), flow, from, to: outlet.at });
    from = outlet.at;
  });
  return sections;
}

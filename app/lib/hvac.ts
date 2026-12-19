// Formulas behind /tools. SI units throughout. Nothing here is a rate from a standard: those are inputs on the page.

/** Saturation vapour pressure over water, in Pa (Hyland-Wexler, as used by ASHRAE). */
export function saturation(t: number) {
  const k = t + 273.15;
  return Math.exp(-5800.2206 / k + 1.3914993 - 0.048640239 * k + 4.1764768e-5 * k * k - 1.4452093e-8 * k ** 3 + 6.5459673 * Math.log(k));
}
const P = 101325;
/** Moisture content, kg of water per kg of dry air. */
export const moisture = (t: number, rh: number) => {
  const p = (saturation(t) * rh) / 100;
  return (0.621945 * p) / (P - p);
};
export const humidity = (t: number, w: number) => ((w * P) / (0.621945 + w) / saturation(t)) * 100;
/** kJ per kg of dry air. */
export const enthalpy = (t: number, w: number) => 1.006 * t + w * (2501 + 1.86 * t);
export function dewPoint(w: number) {
  let low = -20;
  let high = 60;
  for (let i = 0; i < 50; i++) {
    const mid = (low + high) / 2;
    if (moisture(mid, 100) < w) low = mid;
    else high = mid;
  }
  return low;
}
const RHO = 1.2;

export type Air = { t: number; w: number; rh: number; h: number };
const air = (t: number, w: number): Air => ({ t, w, rh: humidity(t, w), h: enthalpy(t, w) });

type CoilInput = { sensible: number; latent: number; roomT: number; roomRh: number; supplyT: number; outT: number; outRh: number; outdoor: number };
/** Supply air and cooling coil for one zone. kW, °C, % and L/s. No fan heat or duct gains. */
export function coil(c: CoilInput) {
  if (!Object.values(c).every(Number.isFinite)) return { error: "Fill in every number." };
  if (c.sensible <= 0 || c.latent < 0 || c.outdoor < 0) return { error: "The sensible load must be above zero, and the others can't be negative." };
  if (c.supplyT >= c.roomT) return { error: "For cooling, supply air must be colder than the room." };
  if ([c.roomRh, c.outRh].some((rh) => rh <= 0 || rh > 100)) return { error: "Humidity must be between 1 and 100%." };
  const room = air(c.roomT, moisture(c.roomT, c.roomRh));
  const out = air(c.outT, moisture(c.outT, c.outRh));
  const cp = 1.006 + 1.86 * room.w;
  const supplyFlow = (c.sensible / (RHO * cp * (c.roomT - c.supplyT))) * 1000;
  if (c.outdoor > supplyFlow) return { error: `Outdoor air is more than the ${Math.round(supplyFlow)} L/s the room needs in total. Raise the supply temperature or treat outdoor air separately.` };
  const mass = (RHO * supplyFlow) / 1000;
  const supply = air(c.supplyT, room.w - c.latent / (mass * (2501 + 1.86 * c.roomT)));
  if (supply.w <= 0 || supply.rh > 100) return { error: supply.w <= 0 ? "The latent load is too high for this much air." : "Supply air would be over 100% humidity. Lower the room humidity, or cool further and reheat." };
  const x = c.outdoor / supplyFlow;
  const mixed = air(c.outT * x + c.roomT * (1 - x), out.w * x + room.w * (1 - x));
  const total = mass * (mixed.h - supply.h);
  const sensible = mass * cp * (mixed.t - supply.t);
  return { supplyFlow, room, out, supply, mixed, total, sensible, shr: total > 0 ? Math.min(1, sensible / total) : 1, water: Math.max(0, mass * (mixed.w - supply.w) * 3600), dew: dewPoint(supply.w), share: x * 100 };
}

const swamee = (re: number, relative: number) => (re < 2300 ? 64 / re : 0.25 / Math.log10(relative / 3.7 + 5.74 / re ** 0.9) ** 2);

export type Water = { rho: number; mu: number; cp: number };
export const WATER: Record<"chilled" | "heating", Water> = {
  chilled: { rho: 999.7, mu: 0.001307, cp: 4.192 },
  heating: { rho: 983.2, mu: 0.000466, cp: 4.185 },
};
/** Bores of AS 1432 Type B copper tube: outside diameter less two walls, in mm. */
export const COPPER = [[15, 12.7, 0.91], [18, 15.88, 1.02], [20, 19.05, 1.02], [25, 25.4, 1.22], [32, 31.75, 1.22], [40, 38.1, 1.22], [50, 50.8, 1.22], [65, 63.5, 1.22], [80, 76.2, 1.63], [100, 101.6, 1.63]].map(([dn, od, wall]) => ({ dn, bore: od - 2 * wall }));

/** Water flow for a load, and what each pipe size does with it. */
export function pipes(kw: number, dt: number, water: Water, maxDrop: number, maxSpeed: number) {
  if (!(kw > 0 && dt > 0 && maxDrop > 0 && maxSpeed > 0)) return null;
  const flow = (kw / (water.cp * dt) / water.rho) * 1000;
  const list = COPPER.map(({ dn, bore }) => {
    const d = bore / 1000;
    const speed = flow / 1000 / ((Math.PI * d * d) / 4);
    const drop = (swamee((water.rho * speed * d) / water.mu, 0.0000015 / d) / d) * (water.rho * speed * speed) / 2;
    return { dn, bore, speed, drop, ok: drop <= maxDrop && speed <= maxSpeed };
  });
  return { flow, list, pick: list.find((p) => p.ok) ?? null };
}

export type RunItem = { name: string; flow: number; width: number; height: number; length: number; k: number; fixed: number };
/** Pressure along the index run: friction on the length, K times velocity pressure, plus any fixed loss. */
export function pressure(item: RunItem) {
  const { flow, width, height, length, k, fixed } = item;
  if (!(flow > 0 && width > 0 && height > 0)) return { speed: 0, loss: fixed || 0 };
  const speed = (flow / (width * height)) * 1000;
  const d = (1.3 * (width * height) ** 0.625) / (width + height) ** 0.25 / 1000;
  const v = flow / 1000 / ((Math.PI * d * d) / 4);
  const perMetre = (swamee((1.2 * v * d) / 1.81e-5, 0.00009 / d) / d) * 0.6 * v * v;
  return { speed, loss: perMetre * (length || 0) + (k || 0) * 0.6 * speed * speed + (fixed || 0) };
}

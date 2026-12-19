// The shapes in the 3D duct model: a cutaway floor of offices, and the ducts above it. Metres, main duct along x.

/** Everything in metres, with the main duct along x. */
export type DuctModel = {
  length: number;
  depth: number;
  main: { from: number; to: number; width: number; height: number; speed: number }[];
  rooms: { id: number; x: number; z: number; dia: number; flow: number }[];
};
export type V = [number, number, number];

export const CEILING = 2.7;
export const DUCT_Y = 3.25;
export const WALL = 3.75;
const CUT = 1.05;
const CORRIDOR = 1.3;
/** The air handler stands in a plant room at the left. Its duct rises from the top and bends into the main. */
export const PLANT = { left: -3.4, right: -0.45, riser: -1.65, top: 2.1, bend: 0.55 };
export const START = PLANT.riser + PLANT.bend;

/** Surfaces. Perimeter walls are 20 to 23 (back, left, front, right), room floors 30 + id, diffusers 40 + id. */
export const M = { floor: 0, wall: 1, steel: 3, spiral: 4, unit: 5, dark: 6, wood: 7, white: 8, slab: 9, ground: 10, perimeter: 20, room: 30, diffuser: 40 };

/** Writes triangles as position, normal, then surface, order of appearance and distance along. */
export class Shape {
  data: Float32Array;
  at = 0;
  line: number[] = [];
  order = 0;
  constructor(size = 1 << 18) {
    this.data = new Float32Array(size);
  }
  reset() {
    this.at = 0;
    this.line.length = 0;
  }
  get used() {
    return this.data.subarray(0, this.at);
  }
  private vertex(p: V, n: V, kind: number, along: number) {
    if (this.at + 9 > this.data.length) {
      const more = new Float32Array(this.data.length * 2);
      more.set(this.data);
      this.data = more;
    }
    this.data.set([p[0], p[1], p[2], n[0], n[1], n[2], kind, this.order, along], this.at);
    this.at += 9;
  }
  triangle(a: V, b: V, c: V, kind: number, n?: V, along = 0) {
    let m = n;
    if (!m) {
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
      const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      const x = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const l = Math.hypot(x[0], x[1], x[2]) || 1;
      m = [x[0] / l, x[1] / l, x[2] / l];
    }
    this.vertex(a, m, kind, along);
    this.vertex(b, m, kind, along);
    this.vertex(c, m, kind, along);
  }
  /** A triangle with its own normal and distance at each corner, for round duct. */
  smooth(p: V[], n: V[], along: number[], kind: number) {
    for (let i = 0; i < 3; i++) this.vertex(p[i], n[i], kind, along[i]);
  }
  /** Corners in order around the face, seen from outside. */
  quad(a: V, b: V, c: V, d: V, kind: number, along = 0) {
    this.triangle(a, b, c, kind, undefined, along);
    this.triangle(a, c, d, kind, undefined, along);
  }
  box(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, kind: number, outline = false, along = 0) {
    this.quad([x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], kind, along);
    this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], kind, along);
    this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], kind, along);
    this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], kind, along);
    this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], kind, along);
    this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], kind, along);
    if (!outline) return;
    for (const y of [y0, y1]) this.edge([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], [x0, y, z0]);
    for (const x of [x0, x1]) for (const z of [z0, z1]) this.edge([x, y0, z], [x, y1, z]);
  }
  edge(...p: V[]) {
    for (let i = 1; i < p.length; i++) this.line.push(...p[i - 1], this.order, ...p[i], this.order);
  }
}

/** Where one room ends and the next begins, on each side of the corridor. */
export function bounds(model: DuctModel) {
  return [-1, 1].flatMap((side) => {
    const own = model.rooms.filter((r) => Math.sign(r.z) === side);
    return own.map((r, i) => ({
      id: r.id,
      side,
      from: i ? (r.x + own[i - 1].x) / 2 : PLANT.right,
      to: i < own.length - 1 ? (r.x + own[i + 1].x) / 2 : model.length,
    }));
  });
}

/** The building. It never changes, so it is built once. */
export function building(model: DuctModel, s = new Shape()) {
  const D = model.depth / 2;
  const { left, right } = PLANT;
  const L = model.length;
  const t = 0.16;
  s.order = 0;
  s.box(left - t, L + t, -0.22, 0, -D - t, D + t, M.slab);
  // Outside walls, with windows on the two long sides. The scene lowers whichever walls face you.
  const pane = (from: number, to: number, side: number) => {
    const z: [number, number] = side < 0 ? [-D - t, -D] : [D, D + t];
    const kind = M.perimeter + (side < 0 ? 0 : 2);
    const w = Math.min(2.4, to - from - 1.2);
    const a = (from + to) / 2 - w / 2;
    s.box(from, a, 0, WALL, ...z, kind);
    s.box(a + w, to, 0, WALL, ...z, kind);
    s.box(a, a + w, 0, 0.8, ...z, kind);
    s.box(a, a + w, 2.45, WALL, ...z, kind, false, 2.45);
    for (const m of [a, a + w / 2, a + w]) s.box(m - 0.025, m + 0.025, 0.8, 2.45, (z[0] + z[1]) / 2 - 0.03, (z[0] + z[1]) / 2 + 0.03, kind, false, 0.8);
  };
  s.order = 0.08;
  const rooms = bounds(model);
  for (const r of rooms) pane(r.from, r.to, r.side);
  for (const side of [-1, 1]) s.box(left - t, right, 0, WALL, side < 0 ? -D - t : D, side < 0 ? -D : D + t, M.perimeter + (side < 0 ? 0 : 2));
  s.box(left - t, left, 0, WALL, -D, D, M.perimeter + 1);
  s.box(L, L + t, 0, WALL, -D, D, M.perimeter + 3);
  for (const side of [-1, 1]) s.box(L, L + t, 0, WALL, side < 0 ? -D - t : D, side < 0 ? -D : D + t, M.perimeter + (side < 0 ? 0 : 2));
  // Inside walls, cut at waist height like an architect's model, with a door to each room.
  s.order = 0.16;
  const wall = (x0: number, x1: number, z0: number, z1: number) => s.box(x0, x1, 0, CUT, z0, z1, M.wall);
  wall(right - 0.05, right + 0.05, -D, -CORRIDOR);
  wall(right - 0.05, right + 0.05, CORRIDOR, D);
  for (const r of rooms) {
    const z: [number, number] = r.side < 0 ? [-CORRIDOR - 0.05, -CORRIDOR + 0.05] : [CORRIDOR - 0.05, CORRIDOR + 0.05];
    const door = r.from + 0.45;
    wall(r.from, door, ...z);
    wall(door + 0.95, r.to, ...z);
    if (r.to < L) wall(r.to - 0.05, r.to + 0.05, r.side < 0 ? -D : CORRIDOR, r.side < 0 ? -CORRIDOR : D);
    s.quad([r.from, 0.004, r.side < 0 ? -D : CORRIDOR], [r.from, 0.004, r.side < 0 ? -CORRIDOR : D], [r.to, 0.004, r.side < 0 ? -CORRIDOR : D], [r.to, 0.004, r.side < 0 ? -D : CORRIDOR], M.room + r.id);
  }
  // Desks in facing pairs, as many as the room holds.
  s.order = 0.3;
  for (const r of rooms) {
    const many = Math.max(1, Math.floor((r.to - r.from - 1.3) / 1.9));
    const gap = (r.to - r.from - 0.4) / many;
    for (let i = 0; i < many; i++) {
      const x = r.from + 0.4 + gap * (i + 0.5);
      const z = r.side * 3.15;
      s.box(x - 0.75, x + 0.75, 0.7, 0.74, z - 0.72, z + 0.72, M.wood);
      for (const e of [-1, 1]) {
        s.box(x + e * 0.72 - 0.02, x + e * 0.72 + 0.02, 0, 0.7, z - 0.66, z + 0.66, M.white);
        s.box(x - 0.3, x + 0.3, 0.86, 1.2, z + e * 0.2 - 0.015, z + e * 0.2 + 0.015, M.dark);
        s.box(x - 0.03, x + 0.03, 0.74, 0.9, z + e * 0.17 - 0.02, z + e * 0.17 + 0.02, M.dark);
        const c = z + e * 1.02;
        s.box(x - 0.24, x + 0.24, 0.42, 0.48, c - 0.23, c + 0.23, M.white);
        s.box(x - 0.22, x + 0.22, 0.5, 0.95, c + e * 0.23 - 0.02, c + e * 0.23 + 0.02, M.white);
        s.box(x - 0.03, x + 0.03, 0.05, 0.42, c - 0.03, c + 0.03, M.dark);
        s.box(x - 0.2, x + 0.2, 0.02, 0.05, c - 0.2, c + 0.2, M.dark);
      }
    }
  }
  // The air handler: a frame, four access doors and a louvred inlet.
  s.order = 0.34;
  const [u0, u1, uz] = [left + 0.35, right - 0.4, 0.95];
  s.box(u0 + 0.04, u1 - 0.04, 0, 0.12, -uz + 0.05, uz - 0.05, M.dark);
  s.box(u0, u1, 0.12, PLANT.top, -uz, uz, M.unit, true);
  for (const side of [-1, 1])
    for (let i = 0; i < 3; i++) {
      const w = (u1 - u0) / 3;
      const a = u0 + i * w + 0.06;
      const z = side * uz;
      s.box(a, a + w - 0.12, 0.2, PLANT.top - 0.08, Math.min(z, z + side * 0.03), Math.max(z, z + side * 0.03), M.unit, true);
      s.box(a + w - 0.2, a + w - 0.17, 1, 1.25, Math.min(z, z + side * 0.07), Math.max(z, z + side * 0.07), M.dark);
    }
  for (let i = 0; i < 9; i++) s.box(u0 - 0.05, u0, 0.4 + i * 0.17, 0.47 + i * 0.17, -0.7, 0.7, M.dark);
  return s;
}

const SIDES = 28;

/** The ducts, rebuilt whenever a size changes. */
export function ducts(model: DuctModel, s: Shape) {
  s.reset();
  const span = model.length - START;
  const later = (x: number) => 0.36 + 0.5 * Math.max(0, Math.min(1, (x - START) / span));
  type Ring = { c: V; n: V; w: number; h: number };
  // Corners of a rectangular duct across its path. n points up out of the duct, and z is always across.
  const corners = ({ c, n, w, h }: Ring): V[] =>
    [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([a, b]) => [c[0] + (n[0] * a * h) / 2, c[1] + (n[1] * a * h) / 2, c[2] + (b * w) / 2]);
  const skin = (a: Ring, b: Ring, creased: boolean) => {
    const A = corners(a);
    const B = corners(b);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      const face: V[] = [A[i], B[i], B[j], A[j]];
      if (!creased) {
        s.quad(face[0], face[1], face[2], face[3], M.steel);
        continue;
      }
      // Flat panels are cross-broken: creased corner to corner so they don't drum.
      const m = face.reduce((sum, p) => [sum[0] + p[0] / 4, sum[1] + p[1] / 4, sum[2] + p[2] / 4] as V, [0, 0, 0] as V);
      const out: V = i === 0 ? a.n : i === 1 ? [0, 0, -1] : i === 2 ? [-a.n[0], -a.n[1], 0] : [0, 0, 1];
      const raised: V = [m[0] + out[0] * 0.022, m[1] + out[1] * 0.022, m[2] + out[2] * 0.022];
      for (let k = 0; k < 4; k++) s.triangle(face[k], face[(k + 1) % 4], raised, M.steel);
    }
  };
  const flange = (r: Ring, along: V) => {
    const big = { ...r, w: r.w + 0.06, h: r.h + 0.06 };
    const shift = (d: number): Ring => ({ ...big, c: [r.c[0] + along[0] * d, r.c[1] + along[1] * d, r.c[2]] });
    skin(shift(-0.018), shift(0.018), false);
    for (const d of [-0.018, 0.018]) {
      const k = corners(shift(d));
      if (d < 0) s.quad(k[3], k[2], k[1], k[0], M.steel);
      else s.quad(k[0], k[1], k[2], k[3], M.steel);
    }
    const k = corners(shift(0.018));
    s.edge(k[0], k[1], k[2], k[3], k[0]);
  };

  const first = model.main[0];
  if (first) {
    s.order = 0.36;
    const w = Math.min(first.width, 1.5);
    const h = first.height;
    const up: V = [-1, 0, 0];
    const foot: Ring = { c: [PLANT.riser, PLANT.top, 0], n: up, w, h };
    const knee: Ring = { c: [PLANT.riser, DUCT_Y - PLANT.bend, 0], n: up, w, h };
    flange({ ...foot, c: [PLANT.riser, PLANT.top + 0.02, 0] }, [0, 1, 0]);
    skin(foot, knee, true);
    flange(knee, [0, 1, 0]);
    let last = knee;
    const STEPS = 14;
    for (let i = 1; i <= STEPS; i++) {
      const a = (i / STEPS) * (Math.PI / 2);
      const n: V = [-Math.cos(a), Math.sin(a), 0];
      const ring: Ring = { c: [START + n[0] * PLANT.bend, DUCT_Y - PLANT.bend + n[1] * PLANT.bend, 0], n, w, h };
      skin(last, ring, false);
      last = ring;
    }
    const at = (x: number, part: { width: number; height: number }): Ring => ({ c: [x, DUCT_Y, 0], n: [0, 1, 0], w: part.width, h: part.height });
    let x = START;
    let from: Ring = last;
    model.main.forEach((part, i) => {
      s.order = later(x);
      // A short reducer wherever the duct steps down.
      const end = Math.min(x + 0.38, part.to);
      flange(from, [1, 0, 0]);
      if (Math.abs(from.w - part.width) + Math.abs(from.h - part.height) > 1e-4) {
        skin(from, at(end, part), false);
        x = end;
        flange(at(x, part), [1, 0, 0]);
      }
      const many = Math.max(1, Math.round((part.to - x) / 1.2));
      const step = (part.to - x) / many;
      for (let k = 0; k < many; k++) {
        s.order = later(x);
        skin(at(x, part), at(x + step, part), true);
        x += step;
        if (k < many - 1 || i === model.main.length - 1) flange(at(x, part), [1, 0, 0]);
      }
      from = at(part.to, part);
    });
    const cap = corners(from);
    s.quad(cap[0], cap[1], cap[2], cap[3], M.steel);
  }

  for (const r of model.rooms) {
    s.order = later(r.x) + 0.04;
    const side = Math.sign(r.z);
    const kind = M.diffuser + r.id;
    s.box(r.x - 0.31, r.x + 0.31, CEILING - 0.025, CEILING + 0.01, r.z - 0.31, r.z + 0.31, kind, true);
    s.box(r.x - 0.24, r.x + 0.24, CEILING + 0.01, CEILING + 0.24, r.z - 0.24, r.z + 0.24, kind, true);
    if (r.flow <= 0 || !first) continue;
    const half = (model.main.find((p) => r.x > p.from - 1 && r.x <= p.to + 1e-6)?.width ?? 0) / 2;
    const R = r.dia / 2;
    const bend = Math.max(0.28, r.dia * 0.9);
    const turn = Math.abs(r.z) - bend;
    // The centre line: out of the main, a quarter bend, then down into the diffuser box.
    const line: { y: number; z: number; ny: number; nz: number }[] = [];
    line.push({ y: DUCT_Y, z: Math.min(half - 0.01, turn - 0.05), ny: 1, nz: 0 }, { y: DUCT_Y, z: turn, ny: 1, nz: 0 });
    for (let i = 1; i <= 9; i++) {
      const a = (i / 9) * (Math.PI / 2);
      line.push({ y: DUCT_Y - bend + Math.cos(a) * bend, z: turn + Math.sin(a) * bend, ny: Math.cos(a), nz: Math.sin(a) });
    }
    line.push({ y: CEILING + 0.22, z: Math.abs(r.z), ny: 0, nz: 1 });
    const tube = (a: (typeof line)[0], b: (typeof line)[0], ra: number, rb: number, sa: number, sb: number) => {
      const rim = (q: (typeof line)[0], rad: number, k: number): [V, V] => {
        const ang = (k / SIDES) * Math.PI * 2;
        const [c, e] = [Math.cos(ang), Math.sin(ang)];
        return [
          [r.x + c * rad, q.y + q.ny * e * rad, side * (q.z + q.nz * e * rad)],
          [c, q.ny * e, side * q.nz * e],
        ];
      };
      for (let k = 0; k < SIDES; k++) {
        const [p0, n0] = rim(a, ra, k);
        const [p1, n1] = rim(a, ra, k + 1);
        const [p2, n2] = rim(b, rb, k + 1);
        const [p3, n3] = rim(b, rb, k);
        s.smooth([p0, p1, p2], [n0, n1, n2], [sa, sa, sb], M.spiral);
        s.smooth([p0, p2, p3], [n0, n2, n3], [sa, sb, sb], M.spiral);
      }
    };
    let gone = 0;
    for (let i = 1; i < line.length; i++) {
      const d = Math.hypot(line[i].y - line[i - 1].y, line[i].z - line[i - 1].z);
      tube(line[i - 1], line[i], R, R, gone, gone + d);
      gone += d;
    }
    // A collar where it leaves the main.
    const a = line[0];
    tube(a, { ...a, z: a.z + 0.07 }, R * 1.14, R * 1.14, 0, 0);
    tube({ ...a, z: a.z + 0.07 }, { ...a, z: a.z + 0.071 }, R * 1.14, R, 0, 0);
  }
  return s;
}

/** Where a bit of air is after travelling `s` metres from the unit towards a room. a and b are its place across the duct. */
export function airAt(model: DuctModel, room: DuctModel["rooms"][0], s: number, a: number, b: number, spin: number, out: number[]) {
  const { riser, top, bend } = PLANT;
  const first = model.main[0];
  const side = Math.sign(room.z);
  const rise = DUCT_Y - bend - top;
  const arc = (bend * Math.PI) / 2;
  const bendR = Math.max(0.28, room.dia * 0.9);
  const run = room.x + a * room.dia * 0.35 - START;
  const across = Math.abs(room.z) - bendR;
  const arcR = (bendR * Math.PI) / 2;
  const down = DUCT_Y - bendR - CEILING;
  const oy = b * room.dia * 0.35;
  let part = first;
  let alpha = 1;
  out[6] = -1; // metres past the diffuser, below zero while still in the duct
  let speed = room.flow / 1000 / ((Math.PI * room.dia ** 2) / 4);
  let t = s;
  if (t < rise) {
    out[0] = riser - a * first.height * 0.4;
    out[1] = top + t;
    out[2] = b * Math.min(first.width, 1.5) * 0.4;
    alpha = t / rise;
    speed = first.speed;
  } else if ((t -= rise) < arc) {
    const g = t / bend;
    const R = bend + a * first.height * 0.4;
    out[0] = START - Math.cos(g) * R;
    out[1] = DUCT_Y - bend + Math.sin(g) * R;
    out[2] = b * Math.min(first.width, 1.5) * 0.4;
    speed = first.speed;
  } else if ((t -= arc) < run) {
    const x = START + t;
    for (const p of model.main) {
      part = p;
      if (x <= p.to) break;
    }
    const near = Math.max(0, Math.min(1, (t - run + 0.8) / 0.8));
    const k = near * near * (3 - 2 * near);
    out[0] = x;
    out[1] = DUCT_Y + a * part.height * 0.4 * (1 - k) + oy * k;
    out[2] = b * part.width * 0.4 * (1 - k);
    speed = part.speed;
  } else if ((t -= run) < across) {
    out[0] = room.x + a * room.dia * 0.35;
    out[1] = DUCT_Y + oy;
    out[2] = side * t;
  } else if ((t -= across) < arcR) {
    const g = t / bendR;
    out[0] = room.x + a * room.dia * 0.35;
    out[1] = DUCT_Y - bendR + Math.cos(g) * (bendR + oy);
    out[2] = side * (across + Math.sin(g) * (bendR + oy));
  } else if ((t -= arcR) < down) {
    out[0] = room.x + a * room.dia * 0.35;
    out[1] = DUCT_Y - bendR - t;
    out[2] = side * (Math.abs(room.z) + oy);
  } else {
    // Out of the diffuser the air runs along the ceiling line, slows and falls.
    out[6] = t - down;
    const f = (t - down) / THROW;
    const spread = 0.28 + 1.35 * Math.sqrt(Math.max(0, f));
    out[0] = room.x + Math.cos(spin) * spread;
    out[1] = CEILING - 0.06 - 2.2 * f * f;
    out[2] = room.z + Math.sin(spin) * spread * 0.9;
    alpha = Math.max(0, 1 - f) * 0.9;
    speed = 1.2 - f * 0.75;
  }
  out[3] = alpha;
  out[4] = speed;
  out[5] = rise + arc + run + across + arcR + down + THROW;
}
const THROW = 3;

"use client";

import { type RefObject, useEffect, useRef } from "react";
import { advance, createLine, type Line, type Piece } from "../../lib/line";
import { useReducedMotion } from "../ui/useReducedMotion";
import { cssColor, lookAt, mesh, multiply, perspective, program, stage } from "./gl";

type V = [number, number, number];

// A U-shaped cell: out along the back, home along the front, so the last step stands near the first.
const AT: { x: number; z: number; dir: number }[] = [
  { x: -5.4, z: -2.7, dir: 1 }, { x: 0, z: -2.7, dir: 1 }, { x: 5.4, z: -2.7, dir: 1 },
  { x: 5.4, z: 2.7, dir: -1 }, { x: 0, z: 2.7, dir: -1 }, { x: -5.4, z: 2.7, dir: -1 },
];
const BENCH = 0.82;
const PALLET = { x: -9.1, z: 2.7 };

const VERTEX = `
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in float kind;
uniform mat4 m; uniform float flat_; out vec3 N, P; out float K;
void main(){ P=p; N=n; K=kind; vec3 q=p; if(flat_>.5) q=vec3(p.x+p.y*.34,.014,p.z+p.y*.22); gl_Position=m*vec4(q,1.); }`;
// Kinds: -1 floor, 0 steel, 1 bench, 2 insulation, 3 person working, 4 person waiting, 5 marked floor, 6 machine.
const FRAGMENT = `
in vec3 N, P; in float K; uniform vec3 paper, ink, accent; uniform float flat_; out vec4 o;
void main(){
  if(flat_>.5){ o=vec4(ink*.11,.11); return; }
  vec3 n=normalize(N); float l=.72+.24*max(0.,dot(n,normalize(vec3(-.45,.8,.5))))+.05*n.y;
  vec3 c=mix(paper,vec3(1.),.6);
  if(K<-.5){ vec2 g=abs(fract(P.xz)-.5); float w=fwidth(P.x)+fwidth(P.z); o=vec4(mix(paper*.985,ink,.06*smoothstep(.5-w,.5,max(g.x,g.y))),1.); return; }
  if(K>5.5) c=mix(paper,ink,.34); else if(K>4.5){ o=vec4(mix(paper,accent,.3),1.); return; }
  else if(K>3.5) c=mix(paper,ink,.2); else if(K>2.5) c=mix(ink,paper,.16); else if(K>1.5) c=mix(paper,accent,.82); else if(K>.5) c=paper*.94;
  else c=mix(c,vec3(.74,.79,.83),.4);
  o=vec4(c*l,1.);
}`;
const EDGE_V = `layout(location=0) in vec3 p; uniform mat4 m; void main(){ gl_Position=m*vec4(p,1.); gl_Position.z-=.0006*gl_Position.w; }`;
const EDGE_F = `uniform vec4 c; out vec4 o; void main(){ o=vec4(c.rgb*c.a,c.a); }`;

/** Collects triangles and outline edges. */
class Build {
  solid: number[] = [];
  edges: number[] = [];
  face(a: V, b: V, c: V, d: V, n: V, kind: number) {
    for (const p of [a, b, c, a, c, d]) this.solid.push(p[0], p[1], p[2], n[0], n[1], n[2], kind);
  }
  box(x: number, y: number, z: number, w: number, h: number, d: number, kind: number, outline = true) {
    const [x0, x1, y0, y1, z0, z1] = [x - w / 2, x + w / 2, y, y + h, z - d / 2, z + d / 2];
    this.face([x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [0, 1, 0], kind);
    this.face([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], kind);
    this.face([x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [x1, y0, z0], [0, 0, -1], kind);
    this.face([x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1], [1, 0, 0], kind);
    this.face([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], kind);
    if (!outline) return;
    for (const v of [y0, y1]) this.edges.push(x0, v, z0, x1, v, z0, x1, v, z0, x1, v, z1, x1, v, z1, x0, v, z1, x0, v, z1, x0, v, z0);
    for (const a of [x0, x1]) for (const b of [z0, z1]) this.edges.push(a, y0, b, a, y1, b);
  }
  /** A turned shape: rings of [height, radius], like a scale figure on an architect's model. */
  turned(x: number, z: number, rings: [number, number][], kind: number) {
    const SIDES = 12;
    for (let r = 0; r < rings.length - 1; r++) {
      const [y0, r0] = rings[r];
      const [y1, r1] = rings[r + 1];
      const slope = (r0 - r1) / Math.max(0.01, Math.hypot(y1 - y0, r0 - r1));
      for (let i = 0; i < SIDES; i++) {
        const t = [i, i + 1].map((k) => (k / SIDES) * Math.PI * 2);
        const at = (y: number, q: number, a: number): V => [x + Math.cos(a) * q, y, z + Math.sin(a) * q];
        const mid = (t[0] + t[1]) / 2;
        this.face(at(y0, r0, t[0]), at(y1, r1, t[0]), at(y1, r1, t[1]), at(y0, r0, t[1]), [Math.cos(mid), slope, Math.sin(mid)], kind);
      }
    }
  }
}

const FIGURE: [number, number][] = [[0, 0.17], [0.75, 0.15], [1.25, 0.23], [1.42, 0.16], [1.47, 0.07], [1.53, 0.12], [1.64, 0.145], [1.76, 0.1], [1.8, 0]];

/** The duct as it stands after `step` full steps plus `t` of the current one. L along x, W along z. */
function duct(b: Build, x: number, y: number, z: number, step: number, t: number) {
  const L = 1.15;
  const W = 0.56;
  const H = 0.36;
  const s = 0.022;
  if (step === 0) {
    // A full sheet, trimmed to size as it is cut.
    b.box(x, y, z, L + 0.3 * (1 - t), s, 0.95, 0);
    return;
  }
  const fold = step === 1 ? t : 1;
  const close = step < 2 ? 0 : step === 2 ? t : 1;
  if (fold < 1) {
    const lift = H * fold;
    const out = 0.2 * (1 - fold);
    b.box(x, y, z, L, s, W, 0);
    for (const side of [-1, 1]) b.box(x, y, z + side * (W / 2 + out / 2), L, Math.max(s, lift), Math.max(s, out), 0);
    return;
  }
  const wrap = step < 4 ? 0 : step === 4 ? t : 1;
  if (wrap < 1) {
    b.box(x, y, z, L, s, W, 0);
    for (const side of [-1, 1]) b.box(x, y, z + (side * W) / 2, L, H, s, 0);
    if (close > 0) b.box(x - (L * (1 - close)) / 2, y + H - s, z, L * close, s, W, 0);
  }
  const flange = step < 3 ? 0 : step === 3 ? t : 1;
  const ends = [flange > 0 ? Math.min(1, flange * 2) : 0, flange > 0.5 ? flange * 2 - 1 : 0];
  [-1, 1].forEach((side, i) => {
    if (ends[i] <= 0) return;
    const e = x + (side * L) / 2;
    const h = (H + 0.1) * ends[i];
    for (const q of [-1, 1]) b.box(e, y - 0.05, z + q * (W / 2 + 0.03), 0.035, h, 0.06, 0);
    b.box(e, y - 0.05, z, 0.035, 0.06, W + 0.1, 0);
    if (ends[i] === 1) b.box(e, y + H - 0.01, z, 0.035, 0.06, W + 0.1, 0);
  });
  if (wrap > 0) b.box(x - ((L - 0.08) * (1 - wrap)) / 2, y - 0.03, z, (L - 0.08) * wrap, H + 0.06, W + 0.06, 2);
}

function shop(b: Build) {
  b.face([-11, 0, -5.2], [-11, 0, 5.2], [9.2, 0, 5.2], [9.2, 0, -5.2], [0, 1, 0], -1);
  const floor = b.solid.length / 7;
  AT.forEach(({ x, z, dir }, s) => {
    const back = Math.sign(z);
    // The marked floor where ducts wait, and the bench or machine itself.
    if (s) b.face([x - dir * 2.7 - 0.95, 0.008, z - 0.75], [x - dir * 2.7 - 0.95, 0.008, z + 0.75], [x - dir * 2.7 + 0.95, 0.008, z + 0.75], [x - dir * 2.7 + 0.95, 0.008, z - 0.75], [0, 1, 0], 5);
    b.box(x, BENCH - 0.1, z, 2.5, 0.1, 1.15, 1);
    for (const a of [-1.12, 1.12]) for (const c of [-0.46, 0.46]) b.box(x + a, 0, z + c, 0.09, BENCH - 0.1, 0.09, 1, false);
    if (s === 0) { b.box(x, BENCH + 0.55, z, 0.22, 0.2, 1.5, 6); for (const c of [-0.7, 0.7]) b.box(x, BENCH, z + c, 0.16, 0.55, 0.12, 6); }
    if (s === 1) { b.box(x, BENCH + 0.75, z + back * 0.42, 2.3, 0.28, 0.24, 6); for (const a of [-1.1, 1.1]) b.box(x + a, BENCH, z + back * 0.42, 0.14, 0.75, 0.2, 6); }
    if (s === 2) { b.box(x - 0.9, BENCH, z + back * 0.45, 0.4, 0.7, 0.3, 6); b.box(x - 0.45, BENCH + 0.56, z + back * 0.45, 0.9, 0.14, 0.16, 6); }
    if (s === 3) b.box(x + 1, BENCH, z + back * 0.42, 0.34, 0.4, 0.3, 6);
    if (s === 4) b.turned(x + 1, z + back * 0.36, [[BENCH, 0.24], [BENCH + 0.75, 0.24], [BENCH + 0.75, 0]], 2);
    if (s === 5) { b.box(x + 0.95, BENCH, z + back * 0.42, 0.08, 0.95, 0.08, 6); b.box(x + 0.95, BENCH + 0.95, z + back * 0.3, 0.5, 0.06, 0.4, 6); }
  });
  for (const a of [-0.7, 0, 0.7]) b.box(PALLET.x, 0, PALLET.z + a, 1.5, 0.1, 0.16, 1, false);
  b.box(PALLET.x, 0.1, PALLET.z, 1.5, 0.05, 1.7, 1);
  return floor;
}

/** Where a waiting duct rests: two stacks of seven in front of the step. */
const waiting = (step: number, i: number): V => {
  const { x, z, dir } = AT[step];
  return [x - dir * 2.7, 0.07 + Math.floor(i / 2) * 0.43, z + (i % 2 ? 0.37 : -0.37)];
};
const working = (step: number, slot: number, crew: number): V => {
  const { x, z } = AT[step];
  // Several people share a bench, or work beside it when there are more of them.
  return [x + (crew > 1 ? ((slot % 2) - 0.5) * 1.22 : 0), BENCH + 0.05 + Math.floor(slot / 2) * 0.45, z];
};

type Props = { crew: number[]; limit: number; speed: number; label: string; tags: RefObject<HTMLDivElement | null>; onTick: (waiting: number[], finished: number, minutes: number) => void };

export default function FactoryScene({ crew, limit, speed, label, tags, onTick }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const live = useRef({ crew, limit, speed, onTick });
  const wake = useRef<(() => void) | undefined>(undefined);
  const reduced = useReducedMotion();

  useEffect(() => {
    live.current = { crew, limit, speed, onTick };
    wake.current?.();
  }, [crew, limit, speed, onTick]);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const view = { yaw: -0.32, pitch: 0.72, spin: 0, held: false, px: 0, py: 0, idle: 0 };
    const line: Line = createLine(live.current.crew, live.current.limit, 11);
    // Open on a shop that has already been running for a while, so the pile-up is there to see.
    for (let i = 0; i < 600; i++) advance(line, 0.25);
    const opened = { finished: line.finished, time: line.time };
    const places = new Map<number, V>();
    const stacked: V[] = [];
    const leaving: { at: V; slot: number }[] = [];
    let told = 0;

    const scene = stage(canvas, reduced, (gl) => {
      const body = program(gl, VERTEX, FRAGMENT);
      const edge = program(gl, EDGE_V, EDGE_F);
      const fixed = mesh(gl, [3, 3, 1]);
      const fixedLines = mesh(gl, [3]);
      const moving = mesh(gl, [3, 3, 1]);
      const movingLines = mesh(gl, [3]);
      const [paper, ink, accent] = ["--paper-raised", "--ink", "--accent"].map((n) => cssColor(canvas, n));
      const room = new Build();
      const floor = shop(room);
      fixed.set(room.solid);
      fixedLines.set(room.edges);

      return ({ width, height, time, dt }) => {
        const now = live.current;
        line.crew = now.crew;
        line.limit = now.limit;
        if (!reduced) {
          // One second on screen is two minutes in the shop, taken in small steps.
          let left = dt * 2 * now.speed;
          while (left > 0) {
            const step = Math.min(left, 0.25);
            for (const p of advance(line, step)) {
              if (stacked.length + leaving.length >= 12) stacked.length = 0;
              leaving.push({ at: places.get(p.id) ?? working(5, 0, 1), slot: stacked.length + leaving.length });
              places.delete(p.id);
            }
            left -= step;
          }
        }
        const b = new Build();
        const ease = reduced ? 1 : 1 - Math.exp(-dt * 5 * Math.max(1, now.speed * 0.6));
        const put = (p: Piece, goal: V) => {
          const at = places.get(p.id) ?? ([goal[0] - (p.step ? 0 : 1.6), goal[1], goal[2]] as V);
          const gap = Math.hypot(goal[0] - at[0], goal[2] - at[2]);
          for (const k of [0, 1, 2]) at[k] += (goal[k] - at[k]) * ease;
          places.set(p.id, at);
          // Carried, not slid: it lifts while it has far to go.
          duct(b, at[0], at[1] + Math.min(0.5, gap * 0.22), at[2], p.step, p.state === "waiting" ? 0 : p.done);
        };
        line.queues.forEach((q, s) => q.forEach((p, i) => put(p, waiting(s, i))));
        line.jobs.forEach((jobs, s) => {
          const { x, z } = AT[s];
          const side = -Math.sign(z);
          const n = Math.max(jobs.length, now.crew[s]);
          for (let i = 0; i < n; i++) {
            const job = jobs[i];
            if (job) put(job.piece, working(s, i, n));
            const busy = job?.piece.state === "working";
            const step = i % 4;
            const sway = busy && !reduced ? Math.sin(time * (3 + i * 0.4) + s) * 0.05 : 0;
            b.turned(x + (n > 1 ? (step - (Math.min(n, 4) - 1) / 2) * 0.62 : 0) + sway, z + side * (0.98 + Math.floor(i / 4) * 0.5), FIGURE, busy ? 3 : 4);
          }
        });
        for (let i = leaving.length - 1; i >= 0; i--) {
          const g = leaving[i];
          const goal: V = [PALLET.x, 0.2 + Math.floor(g.slot / 2) * 0.46, PALLET.z + (g.slot % 2 ? 0.4 : -0.4)];
          const gap = Math.hypot(goal[0] - g.at[0], goal[2] - g.at[2]);
          for (const k of [0, 1, 2]) g.at[k] += (goal[k] - g.at[k]) * ease;
          if (gap < 0.02) {
            stacked.push(goal);
            leaving.splice(i, 1);
          }
          duct(b, g.at[0], g.at[1] + Math.min(0.5, gap * 0.22), g.at[2], 5, 1);
        }
        for (const p of stacked) duct(b, p[0], p[1], p[2], 5, 1);
        moving.set(b.solid);
        movingLines.set(b.edges);

        if (!view.held) {
          view.yaw += view.spin * dt;
          view.spin *= Math.exp(-dt * 2.5);
          view.idle += dt;
        }
        const yaw = view.yaw + (reduced ? 0 : Math.sin(view.idle * 0.14) * 0.1);
        const aspect = width / height;
        const centre: V = [-0.9, 0.5, 0.1];
        const far = 19.5 * Math.max(1, 1.72 / aspect);
        const eye: V = [centre[0] + Math.sin(yaw) * Math.cos(view.pitch) * far, centre[1] + Math.sin(view.pitch) * far, centre[2] + Math.cos(yaw) * Math.cos(view.pitch) * far];
        const m = multiply(perspective(0.56, aspect, 1, 120), lookAt(eye, centre));

        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.enable(gl.DEPTH_TEST);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        body.use();
        gl.uniformMatrix4fv(body.u("m"), false, m);
        gl.uniform3fv(body.u("paper"), paper);
        gl.uniform3fv(body.u("ink"), ink);
        gl.uniform3fv(body.u("accent"), accent);
        for (const flat of [0, 1]) {
          gl.uniform1f(body.u("flat_"), flat);
          // Shadows lie in one thin layer, so they never darken each other.
          gl.depthFunc(flat ? gl.LESS : gl.LEQUAL);
          fixed.bind();
          gl.drawArrays(gl.TRIANGLES, flat ? floor : 0, fixed.count - (flat ? floor : 0));
          moving.bind();
          gl.drawArrays(gl.TRIANGLES, 0, moving.count);
        }
        gl.depthFunc(gl.LEQUAL);
        edge.use();
        gl.uniformMatrix4fv(edge.u("m"), false, m);
        for (const [set, a] of [[fixedLines, 0.4], [movingLines, 0.55]] as const) {
          gl.uniform4f(edge.u("c"), ink[0], ink[1], ink[2], a);
          set.bind();
          gl.drawArrays(gl.LINES, 0, set.count);
        }

        // The step names are ordinary text, carried along with the model.
        const labels = tags.current?.children;
        if (labels) AT.forEach(({ x, z }, s) => {
          const p = [x, z < 0 ? 2.75 : 0, z < 0 ? z - 0.5 : z + 1.45, 1];
          const c = [0, 1, 3].map((r) => p.reduce((sum, v, k) => sum + m[k * 4 + r] * v, 0));
          const el = labels[s] as HTMLElement;
          el.style.transform = `translate(-50%,-50%) translate(${(((c[0] / c[2] + 1) / 2) * canvas.clientWidth).toFixed(1)}px,${(((1 - c[1] / c[2]) / 2) * canvas.clientHeight).toFixed(1)}px)`;
        });
        if (time - told > 0.25 || reduced) {
          told = time;
          now.onTick(line.queues.map((q) => q.length), line.finished - opened.finished, line.time - opened.time);
        }
      };
    });
    if (!scene) {
      canvas.style.display = "none";
      return;
    }
    wake.current = scene.request;

    const down = (event: PointerEvent) => {
      Object.assign(view, { held: true, px: event.clientX, py: event.clientY, spin: 0 });
      canvas.setPointerCapture(event.pointerId);
    };
    const move = (event: PointerEvent) => {
      if (!view.held) return;
      const dx = event.clientX - view.px;
      view.yaw -= dx * 0.006;
      view.spin = -dx * 0.14;
      if (event.pointerType === "mouse") view.pitch = Math.max(0.3, Math.min(1.4, view.pitch + (event.clientY - view.py) * 0.005));
      view.px = event.clientX;
      view.py = event.clientY;
      scene.request();
    };
    const up = () => {
      view.held = false;
    };
    const keys = (event: KeyboardEvent) => {
      const turn = { ArrowLeft: [0.15, 0], ArrowRight: [-0.15, 0], ArrowUp: [0, 0.1], ArrowDown: [0, -0.1] }[event.key];
      if (!turn) return;
      event.preventDefault();
      view.yaw += turn[0];
      view.pitch = Math.max(0.3, Math.min(1.4, view.pitch + turn[1]));
      scene.request();
    };
    const gone = new AbortController();
    const own = { signal: gone.signal };
    canvas.addEventListener("pointerdown", down, own);
    canvas.addEventListener("pointermove", move, own);
    canvas.addEventListener("pointerup", up, own);
    canvas.addEventListener("pointercancel", up, own);
    canvas.addEventListener("keydown", keys, own);
    return () => {
      scene.stop();
      wake.current = undefined;
      gone.abort();
    };
  }, [reduced, tags]);

  return <canvas ref={ref} className="shop__canvas" role="img" aria-label={label} tabIndex={0} />;
}

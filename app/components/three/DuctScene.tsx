"use client";

import { useEffect, useRef } from "react";
import { useReducedMotion } from "../ui/useReducedMotion";
import { airAt, building, bounds, ducts, DUCT_Y, M, PLANT, Shape, WALL, type DuctModel, type V } from "./ductModel";
import { cssColor, lookAt, mesh, multiply, onStop, perspective, program, stage, type Mat4 } from "./gl";

export type { DuctModel } from "./ductModel";

/** Walls facing you drop to LOW. Everything appears in order as `grow` goes from 0 to 1. */
const LOW = 0.1;
const PLACE = `
uniform float grow; uniform vec4 cut;
vec3 place(vec3 p, vec3 k, out float e){
  e = clamp((grow*1.4 - k.y)/.4, 0., 1.); e = 1. - pow(1.-e, 3.);
  int kind = int(k.x + .5);
  if(kind >= 20 && kind < 24){
    float top = cut[kind-20];
    if(k.z >= top) return vec3(0.,-90.,0.);
    p.y = min(p.y, top);
  }
  if(kind == 3 || kind == 4 || kind >= 40) p.y += (1.-e)*1.5; else if(p.y > 0.) p.y *= e;
  return p;
}`;
const VERTEX = `
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec3 k;
uniform mat4 m; out vec3 P, N; out float fade, along; flat out int K;
${PLACE}
void main(){ float e; P = place(p, k, e); N = n; K = int(k.x+.5); along = k.z; fade = (K==3||K==4||K>=40) ? e : 1.; gl_Position = m*vec4(P,1.); }`;
const FRAGMENT = `
precision highp sampler2DArrayShadow; precision highp sampler2DShadow;
in vec3 P, N; in float fade, along; flat in int K;
uniform sampler2DArrayShadow skies; uniform sampler2DShadow sunmap; uniform mat4 lights[4]; uniform vec3 eye, sun, paper, ink, accent; uniform vec4 cut; uniform float lit[12];
out vec4 o;
float grain(vec2 p){ return fract(52.9829189*fract(dot(p, vec2(.06711056,.00583715)))); }
vec2 spiral(int t, float n, float spin){ float a = float(t)*2.39996 + spin; return sqrt((float(t)+.5)/n)*vec2(cos(a),sin(a)); }
float sunlit(vec3 p, float r, float spin){
  vec3 q = (lights[0]*vec4(p,1.)).xyz*.5+.5; float s = 0.;
  for(int t=0;t<12;t++) s += texture(sunmap, vec3(q.xy + r*spiral(t,12.,spin), q.z - .0012));
  return s/12.;
}
float skylit(int i, vec3 p, float spin){
  vec3 q = (lights[i]*vec4(p,1.)).xyz*.5+.5; float s = 0.;
  for(int t=0;t<9;t++) s += texture(skies, vec4(q.xy + .027*spiral(t,9.,spin), float(i-1), q.z - .004));
  return s/9.;
}
void main(){
  vec3 V = normalize(eye - P), n = normalize(N); if(dot(n,V) < 0.) n = -n;
  float spin = grain(gl_FragCoord.xy)*6.2832;
  float key = max(dot(n,sun),0.); if(key > 0.) key *= sunlit(P + n*.03, .0036, spin);
  vec3 q = P + n*.07;
  float sky = (skylit(1,q,spin) + skylit(2,q,spin+2.1) + skylit(3,q,spin+4.2))/3.;
  if(K == 10){ // The page the model stands on: only its shadow shows.
    float edge = smoothstep(1., .55, length((P.xz - vec2(7.3,0.))/vec2(13.6,8.2)));
    float a = ((1.-sky)*.3 + (1.-sunlit(q,.011,spin))*.17)*edge; o = vec4(ink*a, a); return; }
  float up = n.y*.5+.5;
  vec3 ambient = mix(vec3(.60,.57,.53), vec3(.74,.755,.78), up)*(.28 + .72*sky);
  vec3 light = ambient + vec3(1.,.95,.87)*.62*key;
  vec3 c;
  if(K == 3 || K == 4){
    // Galvanised steel: a room of soft boxes reflected, rougher on the spiral duct.
    if(K == 4){ float w = fwidth(along) + 1e-5; float s = abs(fract(along/.11)-.5)*2.; float ridge = smoothstep(.72,1.,s)*clamp(.05/w,0.,1.); n = normalize(n + vec3(0.,.35,0.)*ridge*(fract(along/.11)-.5)*2.); }
    vec3 R = reflect(-V,n);
    float box1 = smoothstep(.45,.95,dot(R,normalize(vec3(-.35,.75,.55)))), box2 = smoothstep(.6,1.,dot(R,normalize(vec3(.9,.25,.1))));
    vec3 env = mix(paper*.34, vec3(.50,.53,.58), smoothstep(-.6,.6,R.y)) + vec3(1.,.97,.92)*(box1*.6 + box2*.28);
    float rim = pow(1.-max(dot(n,V),0.),4.);
    c = vec3(.80,.81,.83)*env*(.42+.58*sky) + vec3(1.,.96,.9)*key*.2 + rim*.12*sky;
  } else {
    vec3 base = vec3(.93,.925,.91);
    if(K == 0 || K == 9) base = paper*.97;
    else if(K == 5) base = vec3(.86,.865,.86);
    else if(K == 6) base = vec3(.2,.2,.2);
    else if(K == 7) base = mix(paper, accent, .3);
    else if(K >= 30 && K < 40) base = mix(paper*.97, mix(paper, accent*1.5, .5), lit[K-30]);
    else if(K >= 40) base = mix(vec3(.9), accent*1.7, lit[K-40]);
    if(K == 9 || K >= 30 && K < 40){ vec2 g = abs(fract(P.xz/.6)-.5); vec2 w = fwidth(P.xz/.6); vec2 l = smoothstep(.5-w*1.2, vec2(.5), g)*clamp(.22/w,0.,1.); base *= 1.-.055*max(l.x,l.y); }
    bool wall = K == 1 || K >= 20 && K < 24;
    float top = K == 1 ? 1.049 : cut[max(K-20,0)] - .001;
    c = base*light;
    if(wall && n.y > .5 && P.y > top) c = mix(ink*1.6, c, .16); // cut walls are inked, as on a plan
  }
  c = c/(1.+max(c-.85,0.)*.55);
  o = vec4(pow(c, vec3(1./2.2))*fade, fade);
}`;
const DEPTH_V = `layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec3 k; uniform mat4 m;
${PLACE}
void main(){ float e; gl_Position = k.x > 9.5 && k.x < 10.5 ? vec4(0.,0.,9.,1.) : m*vec4(place(p,k,e),1.); }`;
const DEPTH_F = `void main(){}`;
const EDGE_V = `layout(location=0) in vec4 p; uniform mat4 m; uniform float grow; out float a;
void main(){ float e = clamp((grow*1.4-p.w)/.4,0.,1.); e = 1.-pow(1.-e,3.); a = e; gl_Position = m*vec4(p.x, p.y + (p.w > .35 ? (1.-e)*1.5 : 0.), p.z, 1.); gl_Position.z -= .0004*gl_Position.w; }`;
const EDGE_F = `in float a; uniform vec4 c; out vec4 o; void main(){ o = vec4(c.rgb, 1.)*c.a*a; }`;
// Air: each streak is a quad from where it is to where it was a moment ago, at least a pixel and a half wide.
const AIR_V = `
layout(location=0) in vec3 a; layout(location=1) in vec3 b; layout(location=2) in vec2 al; // strength, width in metres
uniform mat4 m; uniform vec2 view; out vec2 u; out float v, open;
const vec2 Q[6] = vec2[](vec2(0,-1),vec2(1,-1),vec2(1,1),vec2(0,-1),vec2(1,1),vec2(0,1));
void main(){
  vec4 A = m*vec4(a,1.), B = m*vec4(b,1.); vec2 q = Q[gl_VertexID];
  vec2 d = (A.xy/A.w - B.xy/B.w)*view; float l = length(d); d = l > .01 ? d/l : vec2(1.,0.);
  float w = max(1.1, al.y*view.y*2.2/A.w);
  vec4 p = mix(B, A, q.x); p.xy += (vec2(-d.y,d.x)*q.y + d*(q.x*2.-1.)*.6)*w/view*p.w;
  gl_Position = p; u = q; v = al.x; open = smoothstep(.02,.1,al.y);
}`;
const AIR_F = `in vec2 u; in float v, open; uniform vec3 air; uniform float dim; out vec4 o;
void main(){ float k = v*dim*mix((1.-u.y*u.y)*u.x*sqrt(u.x), pow(1.-u.y*u.y,2.)*pow(4.*u.x*(1.-u.x),1.5), open); o = vec4(air*k, k); }`;

const PARTICLES = 2200;
const SUN = unit([-0.42, 0.78, 0.5]);
const SKIES: V[] = [unit([0.12, 1, 0.1]), unit([0.75, 0.7, 0.35]), unit([-0.35, 0.65, 0.75])];
function unit(v: V): V {
  const l = Math.hypot(...v);
  return [v[0] / l, v[1] / l, v[2] / l];
}
const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const linear = (c: V) => c.map((v) => v ** 2.2) as V;

/** An orthographic light camera that just holds the building. */
function lamp(dir: V, model: DuctModel): Mat4 {
  const c: V = [model.length / 2 - 1.5, 1.5, 0];
  const view = lookAt([c[0] + dir[0] * 20, c[1] + dir[1] * 20, c[2] + dir[2] * 20], c);
  const lo = [1e9, 1e9, 1e9];
  const hi = [-1e9, -1e9, -1e9];
  for (const x of [PLANT.left - 0.6, model.length + 0.6])
    for (const y of [-0.3, 4.1])
      for (const z of [-model.depth / 2 - 0.6, model.depth / 2 + 0.6])
        for (let r = 0; r < 3; r++) {
          const v = view[r] * x + view[4 + r] * y + view[8 + r] * z + view[12 + r];
          lo[r] = Math.min(lo[r], v);
          hi[r] = Math.max(hi[r], v);
        }
  const o = new Float32Array(16);
  for (let r = 0; r < 3; r++) {
    const k = (r === 2 ? -2 : 2) / (hi[r] - lo[r]);
    o[r * 5] = k;
    o[12 + r] = (r === 2 ? 1 : -1) * ((hi[r] + lo[r]) / (hi[r] - lo[r]));
  }
  o[15] = 1;
  return multiply(o, view);
}

export type Tag = { key: string; at: V; text: string; strong?: boolean };
type Props = { model: DuctModel; picked?: number; label: string; tags?: Tag[]; onPick?: (id: number) => void; onFail?: () => void };

/**
 * The duct layout as a lit model you can turn. Walls facing you drop out of the way, air runs through the ducts
 * into each room, and sizes ease to their new values. Changing a size redraws only the ducts and the shadows.
 */
export default function DuctScene({ model, picked = -1, label, tags, onPick, onFail }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const names = useRef<HTMLDivElement>(null);
  const live = useRef({ model, picked, tags, onPick, onFail, dirty: true });
  const wake = useRef<(() => void) | undefined>(undefined);
  const reduced = useReducedMotion();

  useEffect(() => {
    live.current = { model, picked, tags, onPick, onFail, dirty: true };
    wake.current?.();
  }, [model, picked, tags, onPick, onFail]);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const view = { yaw: 0, pitch: 0.56, spin: 0, held: false, px: 0, py: 0, moved: 0, idle: 0 };
    let matrix: Mat4 | null = null;
    let grow = reduced ? 1.1 : 0;

    const scene = stage(canvas, reduced, (gl) => {
      const body = program(gl, VERTEX, FRAGMENT);
      const depth = program(gl, DEPTH_V, DEPTH_F);
      const edge = program(gl, EDGE_V, EDGE_F);
      const air = program(gl, AIR_V, AIR_F);
      const still = mesh(gl, [3, 3, 3]);
      const moving = mesh(gl, [3, 3, 3]);
      const lines = mesh(gl, [4]);
      const steelLines = mesh(gl, [4]);
      const streaks = mesh(gl, [3, 3, 2], 1);
      const [paper, ink, accent] = ["--paper-raised", "--ink", "--accent"].map((n) => linear(cssColor(canvas, n)));
      const blue = cssColor(canvas, "--air");
      const flatInk = cssColor(canvas, "--ink");

      // A sharp shadow map for the sun, and three coarse ones that stand in for soft light from the whole sky.
      const SUN_SIZE = window.matchMedia("(max-width: 48rem)").matches ? 1024 : 2048;
      const SKY_SIZE = 512;
      const sunMap = gl.createTexture();
      const skyMaps = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, sunMap);
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT16, SUN_SIZE, SUN_SIZE);
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, skyMaps);
      gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.DEPTH_COMPONENT16, SKY_SIZE, SKY_SIZE, 3);
      for (const kind of [gl.TEXTURE_2D, gl.TEXTURE_2D_ARRAY])
        for (const [k, v] of [[gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]])
          gl.texParameteri(kind, k, v);
      const target = gl.createFramebuffer();
      onStop(gl, () => {
        gl.deleteTexture(sunMap);
        gl.deleteTexture(skyMaps);
        gl.deleteFramebuffer(target);
      });
      const lamps = [SUN, ...SKIES].map((d) => lamp(d, live.current.model));
      const allLamps = new Float32Array(64);
      lamps.forEach((l, i) => allLamps.set(l, i * 16));

      const fixed = building(live.current.model);
      const L = live.current.model.length;
      const D = live.current.model.depth / 2;
      fixed.order = 0;
      fixed.quad([-14, -0.23, -15], [-14, -0.23, 15], [L + 11, -0.23, 15], [L + 11, -0.23, -15], M.ground);
      still.set(fixed.used);
      lines.set(fixed.line);
      const shape = new Shape();
      const shown: DuctModel = structuredClone(live.current.model);
      const cut = [WALL, WALL, LOW, LOW];
      const lit = new Float32Array(12);
      let first = true;
      let stale = true;
      let placed = false;

      const dust = Array.from({ length: PARTICLES }, () => ({ room: Math.random(), s: Math.random() * 26, a: Math.random() * 2 - 1, b: Math.random() * 2 - 1, spin: Math.random() * 6.2832 }));
      const buffer = new Float32Array(PARTICLES * 8);
      const now: number[] = [0, 0, 0, 0, 0, 0, 0];
      const ago: number[] = [0, 0, 0, 0, 0, 0, 0];
      const blow = (dt: number) => {
        const total = shown.rooms.reduce((sum, r) => sum + r.flow, 0);
        const strength = Math.max(0, Math.min(1, (grow - 0.85) * 6));
        dust.forEach((d, i) => {
          // Rooms get streaks in proportion to their air.
          let pick = d.room * total;
          const room = total > 0 && shown.main.length ? shown.rooms.find((r) => (pick -= r.flow) <= 0 && r.flow > 0) : undefined;
          if (!room) {
            buffer.fill(0, i * 8, i * 8 + 8);
            return;
          }
          airAt(shown, room, d.s, d.a, d.b, d.spin, now);
          if (d.s > now[5]) {
            d.s %= now[5];
            airAt(shown, room, d.s, d.a, d.b, d.spin, now);
          }
          const speed = now[4];
          airAt(shown, room, Math.max(0, d.s - 0.1 - speed * 0.12 - Math.max(0, now[6]) * 0.15), d.a, d.b, d.spin, ago);
          d.s += speed * dt * 0.5;
          // Fine streaks inside the duct, a soft wide breath of air once it leaves the diffuser.
          const open = Math.max(0, Math.min(1, (now[6] + 0.25) * 2));
          buffer.set([now[0], now[1], now[2], ago[0], ago[1], ago[2], now[3] * strength * (0.9 - 0.73 * open), 0.013 + 0.2 * open], i * 8);
        });
        streaks.set(buffer);
      };

      /** Eases the drawn sizes towards the real ones. True while something is still changing. */
      const ease = (dt: number) => {
        const want = live.current.model;
        const same = want.main.length === shown.main.length && want.main.every((p, i) => p.to === shown.main[i].to);
        const k = reduced || !same ? 1 : 1 - Math.exp(-dt * 11);
        if (!same) shown.main = structuredClone(want.main);
        let gap = 0;
        const go = (from: number, to: number) => {
          const next = Math.abs(to - from) < 0.002 ? to : from + (to - from) * k;
          gap += Math.abs(to - next);
          return next;
        };
        want.main.forEach((p, i) => Object.assign(shown.main[i], { width: go(shown.main[i].width, p.width), height: go(shown.main[i].height, p.height), speed: p.speed }));
        want.rooms.forEach((r, i) => Object.assign(shown.rooms[i], { dia: go(shown.rooms[i].dia, r.dia), flow: r.flow }));
        return gap > 0;
      };

      const shadows = () => {
        gl.bindFramebuffer(gl.FRAMEBUFFER, target);
        gl.enable(gl.DEPTH_TEST);
        gl.depthMask(true);
        gl.disable(gl.BLEND);
        depth.use();
        gl.uniform1f(depth.u("grow"), grow);
        gl.uniform4fv(depth.u("cut"), cut);
        lamps.forEach((l, i) => {
          const size = i ? SKY_SIZE : SUN_SIZE;
          if (i) gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, skyMaps, 0, i - 1);
          else gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, sunMap, 0);
          gl.viewport(0, 0, size, size);
          gl.clear(gl.DEPTH_BUFFER_BIT);
          gl.uniformMatrix4fv(depth.u("m"), false, l);
          for (const part of [still, moving]) {
            part.bind();
            gl.drawArrays(gl.TRIANGLES, 0, part.count);
          }
        });
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      };

      return ({ width, height, dt }) => {
        if (grow < 1.1) {
          grow = Math.min(1.1, grow + dt / 2.6);
          stale = true;
        }
        if (live.current.dirty || first) {
          live.current.dirty = ease(dt);
          ducts(shown, shape);
          moving.set(shape.used);
          steelLines.set(shape.line);
          stale = true;
        }
        blow(reduced ? 0 : dt);
        if (!view.held) {
          view.yaw += view.spin * dt;
          view.spin *= Math.exp(-dt * 2.5);
          view.idle += dt;
        }
        // A wide canvas looks across the building, a narrow one looks along it, so either way it fills the frame.
        const aspect = width / height;
        if (!placed) {
          view.yaw = Math.max(0.36, Math.min(0.98, 1.6 - 0.66 * aspect));
          placed = true;
        }
        // Left alone, the model sways slowly rather than spinning past its good side.
        const yaw = view.yaw + (reduced ? 0 : Math.sin(view.idle * 0.17) * 0.2);
        const pitch = view.pitch;

        // Walls that would block the view go down, the ones behind come up.
        const face = [-Math.cos(yaw), -Math.sin(yaw), Math.cos(yaw), Math.sin(yaw)];
        face.forEach((f, i) => {
          const goal = f > -0.18 || pitch > 1.15 ? LOW : WALL;
          if (cut[i] === goal) return;
          cut[i] = first || reduced ? goal : Math.abs(goal - cut[i]) < 0.01 ? goal : cut[i] + (goal - cut[i]) * (1 - Math.exp(-dt * 5));
          stale = true;
        });
        for (let i = 0; i < 12; i++) {
          const goal = i === live.current.picked ? 1 : 0;
          lit[i] += (goal - lit[i]) * (reduced || first ? 1 : 1 - Math.exp(-dt * 10));
        }
        first = false;
        if (stale) {
          shadows();
          stale = false;
        }

        // Frame the model exactly at any angle and any canvas shape.
        const toward: V = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
        const X: V = [Math.cos(yaw), 0, -Math.sin(yaw)];
        const Y: V = [-Math.sin(yaw) * Math.sin(pitch), Math.cos(pitch), -Math.cos(yaw) * Math.sin(pitch)];
        const FOV = 0.46;
        const ty = Math.tan(FOV / 2);
        const tx = ty * aspect;
        const reach = [-1e9, -1e9, -1e9, -1e9];
        const hold = (p: V) => {
          const [x, y, z] = [dot(p, X), dot(p, Y), dot(p, toward)];
          reach[0] = Math.max(reach[0], x + z * tx);
          reach[1] = Math.max(reach[1], -x + z * tx);
          reach[2] = Math.max(reach[2], y + z * ty);
          reach[3] = Math.max(reach[3], -y + z * ty);
        };
        for (const [x, side] of [[PLANT.left - 0.16, 1], [L + 0.16, 3]]) for (const [z, long] of [[-D - 0.16, 0], [D + 0.16, 2]]) {
          hold([x, -0.22, z]);
          hold([x, Math.max(cut[side], cut[long]), z]);
        }
        for (const x of [PLANT.riser, L - 3]) for (const z of [-1, 1]) hold([x, DUCT_Y + 0.4, z]);
        const far = Math.max((reach[0] + reach[1]) / (2 * tx), (reach[2] + reach[3]) / (2 * ty)) * 1.035;
        const cx = (reach[0] - reach[1]) / 2;
        const cy = (reach[2] - reach[3]) / 2;
        const aim: V = [X[0] * cx + Y[0] * cy, X[1] * cx + Y[1] * cy, X[2] * cx + Y[2] * cy];
        const eye: V = [aim[0] + toward[0] * far, aim[1] + toward[1] * far, aim[2] + toward[2] * far];
        const m = (matrix = multiply(perspective(FOV, aspect, Math.max(1, far - 24), far + 30), lookAt(eye, aim)));

        gl.viewport(0, 0, width, height);
        gl.depthMask(true);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.enable(gl.DEPTH_TEST);
        gl.depthFunc(gl.LEQUAL);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        body.use();
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D_ARRAY, skyMaps);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, sunMap);
        gl.uniform1i(body.u("sunmap"), 0);
        gl.uniform1i(body.u("skies"), 1);
        gl.uniformMatrix4fv(body.u("m"), false, m);
        gl.uniformMatrix4fv(body.u("lights"), false, allLamps);
        gl.uniform1f(body.u("grow"), grow);
        gl.uniform4fv(body.u("cut"), cut);
        gl.uniform1fv(body.u("lit"), lit);
        gl.uniform3fv(body.u("eye"), eye);
        gl.uniform3fv(body.u("sun"), SUN);
        gl.uniform3fv(body.u("paper"), paper);
        gl.uniform3fv(body.u("ink"), ink);
        gl.uniform3fv(body.u("accent"), accent);
        for (const part of [still, moving]) {
          part.bind();
          gl.drawArrays(gl.TRIANGLES, 0, part.count);
        }
        edge.use();
        gl.depthMask(false);
        gl.uniformMatrix4fv(edge.u("m"), false, m);
        gl.uniform1f(edge.u("grow"), grow);
        gl.uniform4f(edge.u("c"), flatInk[0] * 1.5, flatInk[1] * 1.5, flatInk[2] * 1.5, 0.42);
        for (const part of [lines, steelLines]) {
          part.bind();
          gl.drawArrays(gl.LINES, 0, part.count);
        }
        // Air shows faintly through the steel and fully in the open.
        air.use();
        gl.uniformMatrix4fv(air.u("m"), false, m);
        gl.uniform3fv(air.u("air"), blue);
        gl.uniform2f(air.u("view"), width / 2, height / 2);
        streaks.bind();
        for (const [test, dim] of [[gl.LEQUAL, 0.95], [gl.GREATER, 0.5]]) {
          gl.depthFunc(test);
          gl.uniform1f(air.u("dim"), dim);
          gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, streaks.count);
        }
        gl.depthFunc(gl.LEQUAL);
        gl.depthMask(true);

        // Size tags are real text laid over the picture.
        const layer = names.current;
        if (layer) {
          layer.style.opacity = grow > 1 ? "1" : "0";
          live.current.tags?.forEach((tag, i) => {
            const el = layer.children[i] as HTMLElement | undefined;
            if (!el) return;
            const [sx, sy] = screen(m, tag.at);
            el.style.transform = `translate(${(sx * canvas.clientWidth).toFixed(1)}px, ${(sy * canvas.clientHeight).toFixed(1)}px) translate(-50%, calc(-100% - 13px))`;
          });
        }
        canvas.classList.add("is-ready");
      };
    });
    if (!scene) {
      canvas.style.display = "none";
      live.current.onFail?.();
      return;
    }
    wake.current = scene.request;

    /** Where a point lands on the canvas, 0 to 1 from the top left. */
    function screen(m: Mat4, p: V) {
      const c = [0, 1, 3].map((r) => m[r] * p[0] + m[4 + r] * p[1] + m[8 + r] * p[2] + m[12 + r]);
      return [(c[0] / c[2] + 1) / 2, (1 - c[1] / c[2]) / 2];
    }
    /** The room under the pointer: its diffuser if one is close, otherwise the floor it points at. */
    const under = (event: PointerEvent) => {
      if (!matrix) return -1;
      const box = canvas.getBoundingClientRect();
      const x = (event.clientX - box.left) / box.width;
      const y = (event.clientY - box.top) / box.height;
      let best = 34;
      let id = -1;
      for (const r of live.current.model.rooms) {
        const [sx, sy] = screen(matrix, [r.x, 2.8, r.z]);
        const gap = Math.hypot((sx - x) * box.width, (sy - y) * box.height);
        if (gap < best) [best, id] = [gap, r.id];
      }
      if (id > 0) return id;
      const inside = (corners: number[][]) => {
        let sign = 0;
        return corners.every((a, i) => {
          const b = corners[(i + 1) % corners.length];
          const c = (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]);
          if (!sign) sign = Math.sign(c);
          return Math.sign(c) === sign;
        });
      };
      const D = live.current.model.depth / 2;
      const room = bounds(live.current.model).find((b) => inside([[b.from, 1.3], [b.to, 1.3], [b.to, D], [b.from, D]].map(([px, pz]) => screen(matrix!, [px, 0, pz * b.side]))));
      return room?.id ?? -1;
    };
    const down = (event: PointerEvent) => {
      Object.assign(view, { held: true, px: event.clientX, py: event.clientY, moved: 0, spin: 0 });
      canvas.setPointerCapture(event.pointerId);
    };
    const move = (event: PointerEvent) => {
      if (!view.held) {
        if (event.pointerType === "mouse" && live.current.onPick) canvas.style.cursor = under(event) > 0 ? "pointer" : "";
        return;
      }
      const dx = event.clientX - view.px;
      const dy = event.clientY - view.py;
      view.px = event.clientX;
      view.py = event.clientY;
      view.moved += Math.abs(dx) + Math.abs(dy);
      view.yaw -= dx * 0.006;
      view.spin = -dx * 0.14;
      if (event.pointerType === "mouse") view.pitch = Math.max(0.2, Math.min(1.45, view.pitch + dy * 0.005));
      scene.request();
    };
    const up = (event: PointerEvent) => {
      if (view.held && view.moved < 6 && event.type === "pointerup") {
        const id = under(event);
        if (id > 0) live.current.onPick?.(id);
      }
      view.held = false;
    };
    const keys = (event: KeyboardEvent) => {
      const turn = { ArrowLeft: [0.15, 0], ArrowRight: [-0.15, 0], ArrowUp: [0, 0.1], ArrowDown: [0, -0.1] }[event.key];
      if (!turn) return;
      event.preventDefault();
      view.yaw += turn[0];
      view.pitch = Math.max(0.2, Math.min(1.45, view.pitch + turn[1]));
      scene.request();
    };
    canvas.addEventListener("pointerdown", down);
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerup", up);
    canvas.addEventListener("pointercancel", up);
    canvas.addEventListener("keydown", keys);
    return () => {
      scene.stop();
      wake.current = undefined;
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", up);
      canvas.removeEventListener("keydown", keys);
    };
  }, [reduced]);

  return (
    <>
      <canvas ref={ref} className="duct3d" role="img" aria-label={label} tabIndex={0} />
      {tags && (
        <div ref={names} className="duct3d-tags" aria-hidden="true">
          {tags.map((tag) => (
            <span key={tag.key} className={tag.strong ? "is-strong" : undefined}>
              {tag.text}
            </span>
          ))}
        </div>
      )}
    </>
  );
}

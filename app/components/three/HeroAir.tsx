"use client";

import { useEffect, useRef } from "react";
import { useReducedMotion } from "../ui/useReducedMotion";
import { cssColor, mesh, program, stage } from "./gl";

const LINES = 520;
const POINTS = 26;

// Each vertex knows its line and its place along it. The shader walks the line through a slow wind field.
const VERTEX = `
layout(location=0) in vec4 a; // along 0..1, seed x, seed y, seed z
uniform float t, aspect; uniform vec2 mouse; out float alpha; out float warm;
vec2 wind(vec2 p, float z){
  float a = sin(p.x*1.7 + t*.16 + z*4.) + cos(p.y*2.3 - t*.12 + z*2.) + .6*sin((p.x+p.y)*3.1 + t*.09);
  return vec2(1., .42*a);
}
void main(){
  float life = fract(a.w*7.31 + t*(.035 + .03*a.w));
  vec2 p = vec2(mix(-1.5, 1.2, fract(a.y + life*.35)), a.z*2.2 - 1.1);
  float reach = .02 + .035*a.w;
  int n = int(a.x*${POINTS - 1}.+.5);
  for(int i=0;i<n;i++){
    vec2 v = wind(p, a.w);
    vec2 d = (p - mouse)*vec2(aspect,1.); float r = dot(d,d);
    v += normalize(d + 1e-4)*vec2(1./aspect,1.)*.9*exp(-r*9.); // the air parts round the pointer
    p += v*reach/float(${POINTS})*6.;
  }
  alpha = sin(a.x*3.14159)*sin(life*3.14159)*(.18 + .5*a.w); warm = a.w;
  gl_Position = vec4(p, 0., 1.);
}`;
const FRAGMENT = `
in float alpha; in float warm; uniform vec3 ink, accent; out vec4 o;
void main(){ vec3 c = mix(ink, accent, smoothstep(.35,.75,warm)); float k = alpha*.42; o = vec4(c*k, k); }`;

/** Fine lines of moving air behind the hero. They part round the pointer. Decoration only. */
export default function HeroAir() {
  const ref = useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const goal = [3, 3];
    const mouse = [3, 3];
    const scene = stage(canvas, reduced, (gl) => {
      const p = program(gl, VERTEX, FRAGMENT);
      const lines = mesh(gl, [4]);
      const data: number[] = [];
      for (let i = 0; i < LINES; i++) {
        const seed = [Math.random(), Math.random(), Math.random()];
        for (let k = 0; k < POINTS - 1; k++) data.push(k / (POINTS - 1), ...seed, (k + 1) / (POINTS - 1), ...seed);
      }
      lines.set(data);
      const ink = cssColor(canvas, "--ink");
      const accent = cssColor(canvas, "--accent");
      return ({ width, height, time, dt }) => {
        for (const i of [0, 1]) mouse[i] += (goal[i] - mouse[i]) * Math.min(1, dt * 5);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        p.use();
        gl.uniform1f(p.u("t"), time + 20);
        gl.uniform1f(p.u("aspect"), width / height);
        gl.uniform2f(p.u("mouse"), mouse[0], mouse[1]);
        gl.uniform3fv(p.u("ink"), ink);
        gl.uniform3fv(p.u("accent"), accent);
        lines.bind();
        gl.drawArrays(gl.LINES, 0, lines.count);
      };
    });
    const move = (event: PointerEvent) => {
      const box = canvas.getBoundingClientRect();
      const next = [((event.clientX - box.left) / box.width) * 2 - 1, 1 - ((event.clientY - box.top) / box.height) * 2];
      if (goal[0] === 3) mouse.splice(0, 2, ...next);
      goal.splice(0, 2, ...next);
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => {
      scene?.stop();
      window.removeEventListener("pointermove", move);
    };
  }, [reduced]);

  return <canvas ref={ref} className="hero__air" aria-hidden="true" />;
}

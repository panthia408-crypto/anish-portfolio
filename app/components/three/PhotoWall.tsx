"use client";

import { useEffect, useRef, useState } from "react";
import type { PhonePhoto } from "../../data/photos";
import Lightbox from "../ui/Lightbox";
import { useReducedMotion } from "../ui/useReducedMotion";
import { lookAt, mesh, multiply, perspective, program, stage } from "./gl";

const ROWS = 4;
const TILE = [1.28, 0.96];
const GAP = 0.1;

const VERTEX = `
layout(location=0) in vec4 tile; // angle, height, index, random
uniform mat4 m; uniform float radius, turn, open, time, hover; uniform vec2 size; out vec2 uv; out float shade; out float lit;
const vec2 Q[6] = vec2[](vec2(0,0),vec2(1,0),vec2(1,1),vec2(0,0),vec2(1,1),vec2(0,1));
void main(){
  vec2 q = Q[gl_VertexID]; vec2 c = (q-.5)*size;
  float on = abs(hover-tile.z)<.5 ? 1. : 0.;
  float e = clamp(open*1.8 - tile.w*.8, 0., 1.); e = 1.-pow(1.-e,3.);
  float a = tile.x + turn + (1.-e)*(2.2 + tile.w*2.);
  float r = radius - on*.35 + (1.-e)*(4.+5.*tile.w);
  float y = tile.y + (1.-e)*(tile.w-.5)*9. + .035*sin(time*.7 + tile.w*20.);
  c *= 1. + on*.1;
  // Tiles bend with the wall: each corner sits on the cylinder.
  float b = a + c.x/radius;
  vec3 p = vec3(sin(b)*r, y + c.y, -cos(b)*r);
  gl_Position = m*vec4(p,1.);
  float col = mod(tile.z,16.), row = floor(tile.z/16.);
  uv = (vec2(col,row) + vec2(.004,.005) + vec2(q.x,1.-q.y)*vec2(.992,.99))/vec2(16.,10.);
  shade = e*smoothstep(-.25,.75,cos(a)); lit = on;
}`;
const FRAGMENT = `
in vec2 uv; in float shade, lit; uniform sampler2D atlas; uniform float any; out vec4 o;
void main(){ vec3 c = texture(atlas,uv).rgb; float g = dot(c,vec3(.3,.6,.1));
 c = mix(mix(vec3(g),c,.55), c, max(lit, 1.-any)); c *= mix(.16,1.,shade)*(1. - .35*any*(1.-lit)); o = vec4(c,1.); }`;

/** Every photo on the inside of a slowly turning drum. Drag it, point at a photo, click to open it. */
export default function PhotoWall({ photos }: { photos: PhonePhoto[] }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const tag = useRef<HTMLParagraphElement>(null);
  const [open, setOpen] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);
  const reduced = useReducedMotion();

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const columns = Math.ceil(photos.length / ROWS);
    const radius = (columns * (TILE[0] + GAP)) / (Math.PI * 2);
    const at = photos.map((_, i) => [((Math.floor(i / ROWS) + 0.5) / columns) * Math.PI * 2, ((ROWS - 1) / 2 - (i % ROWS)) * (TILE[1] + GAP)]);
    const state = { turn: -0.2, spin: reduced ? 0 : 0.6, held: false, x: 0, moved: 0, hover: -1, open: reduced ? 1 : 0, mx: -1, my: -1, tilt: 0 };
    const fov = 0.64;
    let aspect = 1;

    /** Which photo is under a point on the canvas, by walking the view ray to the drum. */
    const hit = (x: number, y: number) => {
      const t = Math.tan(fov / 2);
      const dx = x * t * aspect;
      const dy = y * t;
      const back = radius * 0.42; // the camera sits this far behind the axis
      const A = dx * dx + 1;
      const s = (back + Math.sqrt(back * back + A * (radius * radius - back * back))) / A;
      const angle = Math.atan2(dx * s, s - back);
      const height = dy * s + state.tilt * 0;
      const turn = Math.PI * 2;
      return at.findIndex(([a, h]) => {
        const gap = ((((a + state.turn - angle) % turn) + turn * 1.5) % turn) - turn / 2;
        return Math.abs(gap * radius) < TILE[0] / 2 && Math.abs(h - height) < TILE[1] / 2;
      });
    };

    let ready = false;
    const scene = stage(canvas, reduced, (gl) => {
      const p = program(gl, VERTEX, FRAGMENT);
      const tiles = mesh(gl, [4], 1);
      tiles.set(photos.flatMap((_, i) => [...at[i], i, ((i * 7919) % 997) / 997]));
      const texture = gl.createTexture();
      const image = new window.Image();
      image.onload = () => {
        if (gl.isContextLost()) return;
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        const sharp = gl.getExtension("EXT_texture_filter_anisotropic");
        if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 8);
        ready = true;
        canvas.classList.add("is-ready");
        scene?.request();
      };
      image.src = "/photos/atlas.webp";
      return ({ width, height, time, dt }) => {
        aspect = width / height;
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        if (!ready) return;
        state.open = Math.min(1, state.open + dt / 2.6);
        if (!state.held) {
          const rest = reduced || state.hover >= 0 ? 0 : 0.045;
          state.spin += (rest - state.spin) * Math.min(1, dt * 1.6);
          state.turn += state.spin * dt;
        }
        const hover = state.held || state.open < 1 || state.mx < -1 || state.mx === -1 ? -1 : hit(state.mx, state.my);
        if (hover !== state.hover) {
          state.hover = hover;
          canvas.style.cursor = hover >= 0 ? "pointer" : "grab";
          if (tag.current) tag.current.textContent = hover >= 0 ? photos[hover].caption : "";
        }
        gl.enable(gl.DEPTH_TEST);
        p.use();
        gl.uniformMatrix4fv(p.u("m"), false, multiply(perspective(fov, aspect, 0.1, 80), lookAt([0, 0, radius * 0.42], [0, 0, 0])));
        gl.uniform1f(p.u("radius"), radius);
        gl.uniform1f(p.u("turn"), state.turn);
        gl.uniform1f(p.u("open"), state.open);
        gl.uniform1f(p.u("time"), reduced ? 0 : time);
        gl.uniform1f(p.u("hover"), state.hover);
        gl.uniform1f(p.u("any"), state.hover >= 0 ? 1 : 0);
        gl.uniform2f(p.u("size"), TILE[0], TILE[1]);
        gl.bindTexture(gl.TEXTURE_2D, texture);
        tiles.bind();
        gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, photos.length);
      };
    });
    if (!scene) {
      queueMicrotask(() => setFailed(true));
      return;
    }
    const point = (event: PointerEvent) => {
      const box = canvas.getBoundingClientRect();
      return [((event.clientX - box.left) / box.width) * 2 - 1, 1 - ((event.clientY - box.top) / box.height) * 2];
    };
    const down = (event: PointerEvent) => {
      Object.assign(state, { held: true, x: event.clientX, moved: 0, spin: 0 });
      canvas.setPointerCapture(event.pointerId);
    };
    const move = (event: PointerEvent) => {
      if (event.pointerType === "mouse") [state.mx, state.my] = point(event);
      if (state.held) {
        const dx = event.clientX - state.x;
        state.x = event.clientX;
        state.moved += Math.abs(dx);
        state.turn += dx * 0.0028;
        state.spin = dx * 0.09;
      }
      scene.request();
    };
    const up = (event: PointerEvent) => {
      if (state.held && state.moved < 6 && event.type === "pointerup") {
        const [x, y] = point(event);
        const index = hit(x, y);
        if (index >= 0) setOpen(index);
      }
      state.held = false;
    };
    const leave = () => {
      state.mx = -1;
    };
    canvas.addEventListener("pointerdown", down);
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerup", up);
    canvas.addEventListener("pointercancel", up);
    canvas.addEventListener("pointerleave", leave);
    return () => {
      scene.stop();
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", up);
      canvas.removeEventListener("pointerleave", leave);
    };
  }, [photos, reduced]);

  if (failed) return null;
  return (
    <div className="wall">
      <canvas ref={ref} className="wall__canvas" aria-hidden="true" />
      <p className="wall__tag" ref={tag} aria-hidden="true" />
      <p className="wall__hint">Drag to turn. Click a photo to open it.</p>
      {open !== null && <Lightbox compact title="Photos" photos={photos} index={open} onIndexChange={setOpen} onClose={() => setOpen(null)} />}
    </div>
  );
}

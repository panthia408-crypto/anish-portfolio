// A very small WebGL2 toolkit, so the 3D on this site needs no library.

export type Mat4 = Float32Array;

export function perspective(fov: number, aspect: number, near: number, far: number): Mat4 {
  const f = 1 / Math.tan(fov / 2);
  const m = new Float32Array(16);
  m[0] = f / aspect;
  m[5] = f;
  m[10] = (far + near) / (near - far);
  m[11] = -1;
  m[14] = (2 * far * near) / (near - far);
  return m;
}

type Vec3 = [number, number, number];
const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a: Vec3): Vec3 => {
  const l = Math.hypot(...a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

export function lookAt(eye: Vec3, at: Vec3): Mat4 {
  const z = unit(sub(eye, at));
  const x = unit(cross([0, 1, 0], z));
  const y = cross(z, x);
  return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1]);
}

export function multiply(a: Mat4, b: Mat4): Mat4 {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
  return o;
}

/** What to delete when a scene stops. Pages stay mounted but hidden, so nothing is freed unless we do it. */
const bins = new WeakMap<WebGL2RenderingContext, (() => void)[]>();
export const onStop = (gl: WebGL2RenderingContext, free: () => void) => {
  if (!bins.has(gl)) bins.set(gl, []);
  bins.get(gl)!.push(free);
};

export function program(gl: WebGL2RenderingContext, vertex: string, fragment: string) {
  const p = gl.createProgram()!;
  onStop(gl, () => gl.deleteProgram(p));
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, `#version 300 es\nprecision highp float;\n${source}`);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s) ?? "shader");
    gl.attachShader(p, s);
    gl.deleteShader(s);
  }
  gl.linkProgram(p);
  const at = new Map<string, WebGLUniformLocation | null>();
  return {
    use: () => gl.useProgram(p),
    u: (name: string) => {
      if (!at.has(name)) at.set(name, gl.getUniformLocation(p, name));
      return at.get(name)!;
    },
  };
}

/** A vertex array of float attributes at locations 0, 1, 2... packed one after the other. */
export function mesh(gl: WebGL2RenderingContext, sizes: number[], divisor = 0) {
  const vao = gl.createVertexArray();
  const buffer = gl.createBuffer();
  onStop(gl, () => {
    gl.deleteVertexArray(vao);
    gl.deleteBuffer(buffer);
  });
  const stride = sizes.reduce((a, b) => a + b, 0);
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  let offset = 0;
  sizes.forEach((size, i) => {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, size, gl.FLOAT, false, stride * 4, offset * 4);
    gl.vertexAttribDivisor(i, divisor);
    offset += size;
  });
  return {
    count: 0,
    set(data: number[] | Float32Array) {
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, data instanceof Float32Array ? data : new Float32Array(data), gl.DYNAMIC_DRAW);
      this.count = data.length / stride;
    },
    bind: () => gl.bindVertexArray(vao),
  };
}

/** "#rrggbb" from a CSS custom property, as 0 to 1 numbers. */
export function cssColor(el: Element, name: string): Vec3 {
  const hex = getComputedStyle(el).getPropertyValue(name).trim();
  const n = parseInt(hex.slice(1), 16);
  return /^#[0-9a-f]{6}$/i.test(hex) ? [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255] : [0, 0, 0];
}

type Stage = { gl: WebGL2RenderingContext; width: number; height: number; time: number; dt: number };

/**
 * Runs a scene on a canvas: sizes it, pauses it off screen and in hidden tabs, and draws single frames on demand
 * when `still` is set (reduced motion). Draws at up to twice the CSS size, and steps down if the machine can't keep
 * up. If the browser takes the graphics context away, the scene hides, then sets itself up again when it returns.
 * Returns null when WebGL2 is missing, so the caller keeps its fallback.
 */
export function stage(canvas: HTMLCanvasElement, still: boolean, setup: (gl: WebGL2RenderingContext) => (s: Stage) => void) {
  const gl = canvas.getContext("webgl2", { antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: "high-performance" });
  if (!gl) return null;
  const free = () => {
    bins.get(gl)?.forEach((f) => f());
    bins.delete(gl);
  };
  let draw: (s: Stage) => void;
  try {
    draw = setup(gl);
  } catch (error) {
    console.error(error);
    free();
    return null;
  }
  let frame = 0;
  let last = 0;
  let time = 0;
  let visible = false;
  let sharp = 2;
  let pace = 1 / 60;
  let settle = 0;
  const paint = (now: number) => {
    frame = 0;
    if (gl.isContextLost()) return;
    const gap = last ? (now - last) / 1000 : 0;
    const dt = last ? Math.min(gap, 0.05) : 0.016;
    last = now;
    time += dt;
    if (!still && gap > 0 && gap < 0.25) {
      // A slow machine gets fewer pixels instead of fewer frames.
      pace += (gap - pace) * 0.04;
      if (++settle > 90 && pace > 1 / 38 && sharp > 1.25) {
        sharp = Math.max(1.25, sharp - 0.5);
        settle = 0;
        pace = 1 / 60;
      }
    }
    const ratio = Math.min(window.devicePixelRatio || 1, sharp);
    const w = Math.round(canvas.clientWidth * ratio);
    const h = Math.round(canvas.clientHeight * ratio);
    if (!w || !h) return;
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    gl.viewport(0, 0, w, h);
    draw({ gl, width: w, height: h, time, dt });
    if (!still && visible) frame = requestAnimationFrame(paint);
  };
  const request = () => {
    if (!frame && visible) frame = requestAnimationFrame(paint);
  };
  const seen = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    last = 0;
    if (visible) request();
    else {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  });
  seen.observe(canvas);
  const sized = new ResizeObserver(request);
  sized.observe(canvas);
  // Browsers stop drawing in a hidden tab. Forget the clock, so the first frame back isn't a jump.
  const tab = () => {
    last = 0;
    if (!document.hidden) request();
  };
  document.addEventListener("visibilitychange", tab);
  // A lost graphics context leaves a blank canvas, so hide it and let what is underneath show.
  const lost = (event: Event) => {
    event.preventDefault();
    canvas.style.visibility = "hidden";
    bins.delete(gl);
  };
  const restored = () => {
    try {
      draw = setup(gl);
    } catch (error) {
      console.error(error);
      return;
    }
    canvas.style.visibility = "";
    last = 0;
    request();
  };
  canvas.addEventListener("webglcontextlost", lost);
  canvas.addEventListener("webglcontextrestored", restored);
  return {
    request,
    stop() {
      cancelAnimationFrame(frame);
      frame = 0;
      visible = false;
      seen.disconnect();
      sized.disconnect();
      document.removeEventListener("visibilitychange", tab);
      canvas.removeEventListener("webglcontextlost", lost);
      canvas.removeEventListener("webglcontextrestored", restored);
      free();
    },
  };
}

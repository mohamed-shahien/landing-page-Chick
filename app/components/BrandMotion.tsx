"use client";

import { useEffect, useRef } from "react";

// The Draco GLB is decoded at build preparation: vertex count, interleaved XYZ/normals, triangle indices.
function renderer(canvas: HTMLCanvasElement, bytes: ArrayBuffer) {
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: true });
  if (!gl) return;
  const program = gl.createProgram()!;
  const compile = (type: number, source: string) => {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  };
  compile(
    gl.VERTEX_SHADER,
    `#version 300 es
 layout(location=0) in vec3 pos;
 layout(location=1) in vec3 normal;
 uniform float angle, tilt;
 out vec3 n;
 out vec3 point;
 void main(){
 float c=cos(angle),s=sin(angle),x=.15*sin(angle*2.)+tilt,a=cos(x),b=sin(x);
 mat3 rot=mat3(c,0.,-s,0.,1.,0.,s,0.,c)*mat3(1.,0.,0.,0.,a,b,0.,-b,a);
 point=rot*pos; n=rot*normal;
 gl_Position=vec4(point.x*1.08,point.y*2.05,-point.z*.6,1.-point.z*.22);
 }`,
  );
  compile(
    gl.FRAGMENT_SHADER,
    `#version 300 es
 precision highp float;
 in vec3 n;
 in vec3 point;
 out vec4 color;
 void main(){
 vec3 r=reflect(normalize(point-vec3(0.,0.,4.)),normalize(n));
 float t=r.y+.38*r.x+.24*point.y;
 float light=.36+.49*smoothstep(-.12,.04,t)+.38*exp(-95.*pow(abs(t+.32),2.))+.22*cos(13.*t);
 color=vec4(vec3(clamp(light,.18,1.)),1.);
 }`,
  );
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
  gl.useProgram(program);
  const count = new Uint32Array(bytes, 0, 1)[0];
  const faces = new Uint16Array(bytes, 4 + count * 24);
  const verts = gl.createBuffer(),
    indices = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, verts);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array(bytes, 4, count * 6),
    gl.STATIC_DRAW,
  );
  for (const attr of [0, 1]) {
    gl.enableVertexAttribArray(attr);
    gl.vertexAttribPointer(attr, 3, gl.FLOAT, false, 24, attr * 12);
  }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indices);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, faces, gl.STATIC_DRAW);
  gl.enable(gl.DEPTH_TEST);
  const angle = gl.getUniformLocation(program, "angle");
  const tilt = gl.getUniformLocation(program, "tilt");
  return {
    draw(value: number, pitch: number) {
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform1f(angle, value);
      gl.uniform1f(tilt, pitch);
      gl.drawElements(gl.TRIANGLES, faces.length, gl.UNSIGNED_SHORT, 0);
    },
    dispose() {
      gl.deleteBuffer(verts);
      gl.deleteBuffer(indices);
      gl.deleteProgram(program);
    },
  };
}

// Both canvases share one immutable mesh, including during Strict Mode remounts.
let mesh: Promise<ArrayBuffer> | undefined;
function loadMesh() {
  return (mesh ??= fetch("/chic-logo.bin")
    .then((response) => {
      if (!response.ok) throw new Error("Logo unavailable");
      return response.arrayBuffer();
    })
    .catch((error) => {
      mesh = undefined;
      throw error;
    }));
}

export function HeaderLogo() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    let disposed = false;
    let model: ReturnType<typeof renderer>;
    loadMesh()
      .then((bytes) => {
        if (disposed) return;
        model = renderer(canvas, bytes);
        if (!model) return;
        model.draw(-0.22, 0.08);
        canvas.dataset.ready = "true";
      })
      .catch(() => {});
    return () => {
      disposed = true;
      model?.dispose();
    };
  }, []);
  return (
    <>
      <canvas ref={ref} width={280} height={140} aria-hidden="true" />
      <span>CHIC</span>
    </>
  );
}

export default function BrandMotion({ inline = false }: { inline?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current!,
      canvas = el.querySelector("canvas")!;
    const anchors = Array.from(
      document.querySelectorAll<HTMLElement>("[data-dock]"),
    );
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const abort = new AbortController();
    let model: ReturnType<typeof renderer>,
      frame = 0,
      position = window.scrollY;
    let stops: { y: number; x: number; top: number; width: number }[] = [];

    let drag: { id: number; x: number; y: number; angle: number } | undefined;
    let spin = 0,
      tilt = 0,
      targetSpin = 0,
      targetTilt = 0,
      last = 0;
    const down = (e: PointerEvent) => {
      if (!e.isPrimary || e.button !== 0) return;
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, angle: spin };
      targetSpin = spin;
    };
    const move = (e: PointerEvent) => {
      if (!drag || drag.id !== e.pointerId) return;
      const width = el.getBoundingClientRect().width;
      targetSpin = drag.angle + ((e.clientX - drag.x) * Math.PI * 2) / width;
      targetTilt = Math.max(
        -0.65,
        Math.min(0.65, ((e.clientY - drag.y) * 2) / width),
      );
      request();
    };
    const release = (e: PointerEvent) => {
      if (drag?.id !== e.pointerId) return;
      if (
        Math.abs(targetSpin - drag.angle) < 0.04 &&
        Math.abs(targetTilt) < 0.04 &&
        !motion.matches
      )
        spin += 0.72;
      drag = undefined;
      targetTilt = 0;
      targetSpin = inline
        ? spin
        : Math.round(spin / (2 * Math.PI)) * 2 * Math.PI;
      request();
    };
    const key = (e: KeyboardEvent) => {
      if (!["ArrowLeft", "ArrowRight", "Home"].includes(e.key)) return;
      e.preventDefault();
      targetSpin =
        e.key === "Home"
          ? 0
          : targetSpin + ((e.key === "ArrowRight" ? 1 : -1) * Math.PI) / 6;
      request();
    };
    el.addEventListener("pointerdown", down, { signal: abort.signal });
    el.addEventListener("pointermove", move, { signal: abort.signal });
    el.addEventListener("lostpointercapture", release, {
      signal: abort.signal,
    });
    el.addEventListener("keydown", key, { signal: abort.signal });
    let visible = true;
    const observer = inline
      ? new IntersectionObserver(([entry]) => {
          visible = entry.isIntersecting;
          if (visible) request();
        })
      : undefined;
    observer?.observe(el);
    motion.addEventListener("change", request, { signal: abort.signal });
    function paint(now: number) {
      frame = 0;
      if (!visible) return;
      const dt = Math.min(48, now - last);
      last = now;
      const rotate = inline && model && !drag && !motion.matches;
      if (rotate) targetSpin += (dt * Math.PI) / 5000;
      const ease = (rate: number) =>
        motion.matches ? 1 : 1 - Math.exp(-dt / rate);
      spin += (targetSpin - spin) * ease(drag ? 26 : 105);
      tilt += (targetTilt - tilt) * ease(52);

      const delta = window.scrollY - position;
      const smooth =
        document.documentElement.classList.contains("lenis-smooth");
      position +=
        smooth || motion.matches || Math.abs(delta) < 0.45
          ? delta
          : delta * ease(60);
      if (inline) {
        model?.draw(spin + 0.18, tilt);
      } else if (stops.length) {
        const next = stops.findIndex((s) => s.y > position);
        const i = next < 0 ? stops.length - 1 : Math.max(0, next - 1);
        const a = stops[i],
          b = stops[i + 1] || a;
        const p = Math.min(
          1,
          Math.max(0, (position - a.y) / Math.max(1, b.y - a.y)),
        );

        // Keep the logo still for the first and last part of each stop.
        const u = Math.min(1, Math.max(0, (p - 0.16) / 0.68));
        const t = u * u * (3 - 2 * u);
        const arc = Math.sin(t * Math.PI);
        const mix = (v: number, w: number) => v + (w - v) * t;
        const width = mix(a.width, b.width);
        const x = mix(a.x, b.x),
          y = mix(a.top, b.top) - arc * Math.min(14, width * 0.07);
        el.dataset.surface = position < (stops[3]?.y ?? 0) ? "dark" : "light";
        el.style.transform =
          "translate3d(" +
          (x - width / 2) +
          "px," +
          (y - width / 4) +
          "px,0) scale(" +
          width / 320 +
          ")";
        model?.draw(
          spin +
            mix(i % 2 ? 0.19 : -0.18, i % 2 ? -0.18 : 0.19) +
            arc * (b.x > a.x ? 0.79 : -0.79),
          tilt + arc * 0.18,
        );
      }
      if (
        rotate ||
        Math.abs(position - window.scrollY) > 0.4 ||
        Math.abs(targetSpin - spin) > 0.001 ||
        Math.abs(targetTilt - tilt) > 0.001
      )
        request();
    }
    function request() {
      if (!frame) frame = requestAnimationFrame(paint);
    }
    function measure() {
      const w = document.documentElement.clientWidth,
        h = innerHeight;
      const bar = document.querySelector("header")?.offsetHeight ?? 64;
      const small = w <= 810;
      const lane = document.querySelector(".brandLane");
      const laneStart = lane?.previousElementSibling
        ? lane.previousElementSibling.getBoundingClientRect().bottom +
          scrollY -
          bar
        : Infinity;
      const maxY = Math.max(0, document.documentElement.scrollHeight - h);
      stops = [];
      function add(y: number, side: number, width: number, top: number) {
        const inset = width * 0.56 + 12;
        const x = inset + side * (w - inset * 2);
        stops.push({ y, x, top, width });
      }
      anchors.forEach((anchor, index) => {
        const rect = anchor.getBoundingClientRect();
        const start = Math.max(0, rect.top + scrollY - bar);
        const end = start + Math.max(0, rect.height - h + bar);
        const side = index % 2;
        if (anchor.dataset.dock === "metrics") {
          add(start - 110, 1, small ? 88 : 130, bar + 34);
          return;
        }
        if (index < 4) {
          const size = small ? 110 : Math.min(190, w * 0.15);
          const top = bar + (small ? 44 : 63);
          add(start, side, size, top);
          add((start + end) * 0.5, 0.5, small ? 146 : 238, top + 9);
          add(end, 1 - side, size * 0.86, top);
        } else {
          const y = Math.min(maxY, Math.max(laneStart, start - 72));
          add(y, side, small ? 98 : 115, bar + 31);
          if (end - y > 430)
            add(Math.min(maxY, (end + y) * 0.5), 0.5, 134, bar + 31);
        }
      });
      stops.sort((a, b) => a.y - b.y);
      request();
    }
    const resize = new ResizeObserver(measure);
    resize.observe(document.body);
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", request, { passive: true });
    measure();
    loadMesh()
      .then((bytes) => {
        if (abort.signal.aborted) return;
        model = renderer(canvas, bytes);
        if (model) {
          el.dataset.ready = "true";
          el.tabIndex = 0;
          request();
        }
      })
      .catch(() => {});
    return () => {
      abort.abort();
      resize.disconnect();
      observer?.disconnect();
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", request);
      cancelAnimationFrame(frame);
      model?.dispose();
    };
  }, [inline]);
  return (
    <div
      className={inline ? "brandModel inlineModel" : "brandModel flyingModel"}
      role="group"
      aria-label="شعار شيك ثلاثي الأبعاد، اسحب لتدويره أو استخدم سهمي اليمين واليسار واضغط Home لإعادته"
      ref={ref}
    >
      <img src="/CHIC.svg" alt="" />
      <canvas width={640} height={320} />
    </div>
  );
}

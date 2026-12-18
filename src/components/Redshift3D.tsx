import { useEffect, useRef } from "react";
import type { RefObject } from "react";
import type { SkillItem } from "../schema/portfolio";
import { useTheme } from "../lib/theme";

/*
 * Redshift's two pieces of real 3D, drawn on a 2D canvas (no WebGL, no extra library):
 *   Sphere3D — a subdivided icosahedron (42 points, 120 edges) turning behind the portrait,
 *              lit by depth, with a dashed orbit ring and a cyan satellite.
 *   OrbitMap — the skills as points on tilted rings, one ring per category, sized by level.
 * Both follow the pointer a little, pause when off-screen, and hold still with reduced motion.
 */

type RGB = [number, number, number];
interface Palette {
  near: RGB;
  far: RGB;
  dot: RGB;
  text: string;
  cyan: string;
  ring: RGB;
}

const DARK: Palette = { near: [255, 43, 58], far: [142, 15, 28], dot: [243, 233, 228], text: "rgba(243,233,228,.85)", cyan: "#4FF0D8", ring: [255, 122, 107] };
const LIGHT: Palette = { near: [211, 23, 42], far: [233, 183, 188], dot: [26, 11, 14], text: "rgba(26,11,14,.85)", cyan: "#0F8F80", ring: [180, 56, 43] };

const TAU = Math.PI * 2;
const rgb = (c: RGB, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const mix = (a: RGB, b: RGB, k: number): RGB => [0, 1, 2].map((i) => Math.round(a[i] + (b[i] - a[i]) * k)) as RGB;

type Draw = (ctx: CanvasRenderingContext2D, w: number, h: number, t: number, mx: number, my: number, pal: Palette) => void;

/** Runs `draw` every frame while the canvas is on screen; one still frame with reduced motion. */
function useCanvasLoop(ref: RefObject<HTMLCanvasElement | null>, draw: Draw, deps: unknown[]) {
  const { theme } = useTheme();
  const drawRef = useRef(draw);
  drawRef.current = draw;

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const pal = theme === "light" ? LIGHT : DARK;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    let raf = 0;
    let visible = true;
    let t = 0;
    let mx = 0;
    let my = 0;
    let tx = 0;
    let ty = 0;

    const paint = () => {
      const r = canvas.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = Math.max(1, Math.round(r.width * dpr));
      const h = Math.max(1, Math.round(r.height * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, r.width, r.height);
      drawRef.current(ctx, r.width, r.height, t, mx, my, pal);
    };

    const tick = () => {
      raf = 0;
      if (!reduce.matches) t += 0.0032;
      mx += (tx - mx) * 0.06;
      my += (ty - my) * 0.06;
      paint();
      if (visible && !reduce.matches && !document.hidden) raf = requestAnimationFrame(tick);
    };
    const start = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };

    const onMove = (e: PointerEvent) => {
      tx = (e.clientX / window.innerWidth - 0.5) * 2;
      ty = (e.clientY / window.innerHeight - 0.5) * 2;
      if (reduce.matches) paint();
      else if (visible) start();
    };
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
    });
    io.observe(canvas);
    const ro = new ResizeObserver(() => paint());
    ro.observe(canvas);
    const onChange = () => start();
    reduce.addEventListener("change", onChange);
    document.addEventListener("visibilitychange", onChange);
    window.addEventListener("pointermove", onMove, { passive: true });
    document.fonts?.ready.then(() => paint());
    paint();
    start();

    return () => {
      if (raf) cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      reduce.removeEventListener("change", onChange);
      document.removeEventListener("visibilitychange", onChange);
      window.removeEventListener("pointermove", onMove);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [theme, ...deps]);
}

/* ---------------------------------------------------------------- sphere */

function buildMesh() {
  const g = (1 + Math.sqrt(5)) / 2;
  const norm = (v: number[]) => {
    const l = Math.hypot(v[0], v[1], v[2]);
    return [v[0] / l, v[1] / l, v[2] / l];
  };
  const V = [[-1, g, 0], [1, g, 0], [-1, -g, 0], [1, -g, 0], [0, -1, g], [0, 1, g], [0, -1, -g], [0, 1, -g], [g, 0, -1], [g, 0, 1], [-g, 0, -1], [-g, 0, 1]].map(norm);
  const F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  const cache = new Map<string, number>();
  const mid = (a: number, b: number) => {
    const k = a < b ? `${a}_${b}` : `${b}_${a}`;
    const hit = cache.get(k);
    if (hit != null) return hit;
    V.push(norm([(V[a][0] + V[b][0]) / 2, (V[a][1] + V[b][1]) / 2, (V[a][2] + V[b][2]) / 2]));
    cache.set(k, V.length - 1);
    return V.length - 1;
  };
  const E = new Set<string>();
  for (const [a, b, c] of F) {
    const ab = mid(a, b);
    const bc = mid(b, c);
    const ca = mid(c, a);
    for (const [p, q] of [[a, ab], [ab, b], [b, bc], [bc, c], [c, ca], [ca, a], [ab, bc], [bc, ca], [ca, ab]]) E.add(p < q ? `${p}-${q}` : `${q}-${p}`);
  }
  return { V, E: [...E].map((s) => s.split("-").map(Number) as [number, number]) };
}

const MESH = buildMesh();

/** Wireframe sphere with an orbit ring. Decorative: hidden from screen readers. */
export function Sphere3D({ className }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useCanvasLoop(
    ref,
    (ctx, w, h, t, mx, my, pal) => {
      const R = Math.min(w, h) * 0.36;
      const cx = w / 2;
      const cy = h / 2;
      const d = 3.4;
      const ry = t * 0.9 + mx * 0.5;
      const rx = 0.38 + my * 0.3;
      const P = MESH.V.map(([x, y, z]) => {
        const x1 = x * Math.cos(ry) + z * Math.sin(ry);
        const z1 = -x * Math.sin(ry) + z * Math.cos(ry);
        const y2 = y * Math.cos(rx) - z1 * Math.sin(rx);
        const z2 = y * Math.sin(rx) + z1 * Math.cos(rx);
        const s = d / (d - z2);
        return { x: cx + x1 * R * s, y: cy - y2 * R * s, z: z2 };
      });
      const edges = MESH.E.map(([a, b]) => ({ a: P[a], b: P[b], z: (P[a].z + P[b].z) / 2 })).sort((p, q) => p.z - q.z);
      for (const e of edges) {
        const k = (e.z + 1) / 2;
        ctx.strokeStyle = rgb(mix(pal.far, pal.near, k), 0.18 + 0.82 * k);
        ctx.lineWidth = 0.7 + 1.1 * k;
        ctx.beginPath();
        ctx.moveTo(e.a.x, e.a.y);
        ctx.lineTo(e.b.x, e.b.y);
        ctx.stroke();
      }
      for (const p of P) {
        if (p.z <= 0.3) continue;
        ctx.fillStyle = rgb(p.z > 0.75 ? pal.dot : pal.near);
        ctx.beginPath();
        ctx.arc(p.x, p.y, 1.5 + p.z * 2.4, 0, TAU);
        ctx.fill();
      }
      // Orbit ring and satellite: a tilted circle in 3D.
      const tilt = 1.2 + my * 0.15;
      const spin = 0.35 + mx * 0.2;
      const OR = 1.42;
      const satAngle = (t * 2.2) % TAU;
      let sat: { x: number; y: number } | null = null;
      const point = (a: number) => {
        const x = Math.cos(a) * OR;
        const z = Math.sin(a) * OR;
        const y1 = -z * Math.sin(tilt);
        const z1 = z * Math.cos(tilt);
        const x2 = x * Math.cos(spin) - y1 * Math.sin(spin);
        const y2 = x * Math.sin(spin) + y1 * Math.cos(spin);
        const s = d / (d - z1);
        return { x: cx + x2 * R * s, y: cy - y2 * R * s };
      };
      ctx.setLineDash([2, 7]);
      ctx.lineWidth = 1.1;
      ctx.strokeStyle = rgb(pal.ring, 0.6);
      ctx.beginPath();
      for (let i = 0; i <= 120; i++) {
        const p = point((i / 120) * TAU);
        if (i === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.stroke();
      ctx.setLineDash([]);
      sat = point(satAngle);
      ctx.shadowColor = pal.cyan;
      ctx.shadowBlur = 16;
      ctx.fillStyle = pal.cyan;
      ctx.beginPath();
      ctx.arc(sat.x, sat.y, 5, 0, TAU);
      ctx.fill();
      ctx.shadowBlur = 0;
    },
    [],
  );
  return <canvas ref={ref} aria-hidden="true" className={className} />;
}

/* ---------------------------------------------------------------- orbit map */

const LEVEL: Record<string, number> = { Beginner: 1, Intermediate: 2, Advanced: 3, Expert: 4 };

export interface OrbitGroup {
  name: string;
  items: SkillItem[];
}

/** Skills orbit map: each category is a ring, each skill a point sized by level. */
export function OrbitMap({ groups, className }: { groups: OrbitGroup[]; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const key = groups.map((g) => `${g.name}:${g.items.map((s) => `${s.name}/${s.proficiency}`).join(",")}`).join("|");
  useCanvasLoop(
    ref,
    (ctx, w, h, t, mx, my, pal) => {
      const cx = w / 2;
      const cy = h / 2;
      const R = Math.min(w, h) * 0.46;
      const d = 3.2;
      const tilt = 1.08 + my * 0.12;
      const proj = (x: number, z: number) => {
        const y1 = -z * Math.sin(tilt);
        const z1 = z * Math.cos(tilt);
        const s = d / (d - z1);
        return { x: cx + x * R * s, y: cy - y1 * R * s, z: z1, s };
      };
      const step = groups.length > 1 ? Math.min(0.165, 0.66 / (groups.length - 1)) : 0;
      const nodes: Array<{ x: number; y: number; z: number; s: number; label: string; lvl: number }> = [];
      groups.forEach((g, gi) => {
        const r = 0.3 + gi * step;
        const phase = t * (0.9 - gi * 0.13) + gi * 1.3 + mx * 0.3;
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let i = 0; i <= 96; i++) {
          const a = (i / 96) * TAU;
          const p = proj(Math.cos(a) * r, Math.sin(a) * r);
          if (i === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        }
        ctx.strokeStyle = rgb(pal.ring, Math.min(0.6, 0.22 + gi * 0.06));
        ctx.stroke();
        g.items.forEach((s, j) => {
          const a = phase + (j / Math.max(1, g.items.length)) * TAU;
          const p = proj(Math.cos(a) * r, Math.sin(a) * r);
          nodes.push({ ...p, label: s.name.trim(), lvl: LEVEL[s.proficiency] ?? 2 });
        });
      });
      // Glowing core.
      ctx.shadowColor = rgb(pal.near);
      ctx.shadowBlur = 40;
      ctx.fillStyle = rgb(pal.near);
      ctx.beginPath();
      ctx.arc(cx, cy, Math.max(10, R * 0.07), 0, TAU);
      ctx.fill();
      ctx.shadowBlur = 0;

      nodes.sort((p, q) => p.z - q.z);
      ctx.font = '500 10px "Martian Mono", monospace';
      ctx.textBaseline = "middle";
      for (const n of nodes) {
        const k = (n.z + 1) / 2;
        const rad = (n.lvl >= 3 ? 5.5 : n.lvl === 2 ? 4 : 3) * n.s;
        ctx.globalAlpha = 0.35 + 0.65 * k;
        if (n.lvl === 1) {
          ctx.strokeStyle = pal.text;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(n.x, n.y, rad, 0, TAU);
          ctx.stroke();
        } else {
          ctx.fillStyle = rgb(n.lvl >= 3 ? pal.dot : pal.near);
          ctx.beginPath();
          ctx.arc(n.x, n.y, rad, 0, TAU);
          ctx.fill();
        }
        if (n.z > 0.05 && n.label) {
          ctx.fillStyle = pal.text;
          ctx.fillText(n.label, n.x + rad + 6, n.y);
        }
      }
      ctx.globalAlpha = 1;
    },
    [key],
  );
  return <canvas ref={ref} aria-hidden="true" className={className} />;
}

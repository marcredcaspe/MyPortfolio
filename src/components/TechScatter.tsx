import type { IconType } from "react-icons";
import {
  LuBinary,
  LuBot,
  LuBraces,
  LuBrackets,
  LuBug,
  LuCircuitBoard,
  LuCloud,
  LuCodeXml,
  LuCpu,
  LuDatabase,
  LuGitBranch,
  LuGitMerge,
  LuHardDrive,
  LuHash,
  LuKeyboard,
  LuLock,
  LuMemoryStick,
  LuMonitor,
  LuNetwork,
  LuRouter,
  LuServer,
  LuSquareTerminal,
  LuWebhook,
  LuWifi,
  LuWorkflow,
} from "react-icons/lu";

/*
 * Decorative background: bits, bytes, code glyphs, hardware/network icons and outline
 * geometric shapes scattered down the whole page. Placed mostly in the side gutters so text
 * stays clean, very low opacity, slow float (off under reduced motion), hidden from
 * screen readers, and it never catches clicks.
 */

const ICONS: IconType[] = [
  LuCpu,
  LuDatabase,
  LuSquareTerminal,
  LuGitBranch,
  LuBinary,
  LuCodeXml,
  LuBraces,
  LuHash,
  LuWifi,
  LuCloud,
  LuServer,
  LuBug,
  LuMemoryStick,
  LuHardDrive,
  LuNetwork,
  LuCircuitBoard,
  LuKeyboard,
  LuMonitor,
  LuRouter,
  LuGitMerge,
  LuWorkflow,
  LuBot,
  LuLock,
  LuWebhook,
  LuBrackets,
];

const GLYPHS = ["0", "1", "01", "10", "0101", "1010", "1101", "0x1F", "0xFF", "</>", "{ }", "[ ]", "&&", "||", "=>", "!=", "λ", "∑", "f(x)", "++", "$_", "~/", "<<", ">>", "%", "sudo", "git", "SQL", "AND", "XOR", "NOT", "true", "null", "1 byte"];

type Shape = "triangle" | "circle" | "square" | "hexagon" | "diamond" | "plus" | "cross" | "dots";
const SHAPES: Shape[] = ["triangle", "circle", "square", "hexagon", "diamond", "plus", "cross", "dots"];

/** Small seeded PRNG so the layout is the same on every visit (no layout jumps). */
function prng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface Piece {
  kind: "icon" | "glyph" | "shape";
  index: number;
  top: number; // % of page height
  left: number; // % of page width
  size: number; // px
  rotate: number;
  opacity: number;
  accent: boolean;
  duration: number;
  delay: number;
}

const COUNT = 58;

const PIECES: Piece[] = (() => {
  const rand = prng(20261128);
  const out: Piece[] = [];
  for (let i = 0; i < COUNT; i++) {
    const r = rand();
    const kind: Piece["kind"] = r < 0.42 ? "icon" : r < 0.75 ? "glyph" : "shape";
    // Mostly in the gutters; a few faint ones drift behind the content.
    const band = rand();
    const behind = band > 0.82;
    const left = behind ? 22 + rand() * 60 : band < 0.41 ? 1 + rand() * 9 : 88 + rand() * 10;
    out.push({
      kind,
      index: Math.floor(rand() * 1000),
      top: ((i + rand() * 0.9) / COUNT) * 100,
      left,
      size: kind === "glyph" ? 11 + Math.floor(rand() * 8) : 16 + Math.floor(rand() * 16),
      rotate: Math.round((rand() - 0.5) * 50),
      opacity: behind ? 0.06 + rand() * 0.03 : 0.15 + rand() * 0.15,
      accent: rand() < 0.3,
      duration: 7 + rand() * 9,
      delay: -rand() * 12,
    });
  }
  return out;
})();

function ShapeSvg({ shape, size }: { shape: Shape; size: number }) {
  const common = { fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinejoin: "round" as const };
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      {shape === "triangle" && <path d="M12 3 21 20H3z" {...common} />}
      {shape === "circle" && <circle cx="12" cy="12" r="9" {...common} />}
      {shape === "square" && <rect x="4" y="4" width="16" height="16" rx="2" {...common} />}
      {shape === "hexagon" && <path d="M12 2.5 20.5 7.5v9L12 21.5 3.5 16.5v-9z" {...common} />}
      {shape === "diamond" && <path d="M12 2 22 12 12 22 2 12z" {...common} />}
      {shape === "plus" && <path d="M12 4v16M4 12h16" {...common} />}
      {shape === "cross" && <path d="m6 6 12 12M18 6 6 18" {...common} />}
      {shape === "dots" && (
        <g fill="currentColor">
          {[5, 12, 19].flatMap((x) => [5, 12, 19].map((y) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.4" />))}
        </g>
      )}
    </svg>
  );
}

export function TechScatter() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-[5] overflow-hidden select-none">
      {PIECES.map((p, i) => {
        const Icon = ICONS[p.index % ICONS.length];
        return (
          <span
            key={i}
            className={p.accent ? "tech-float absolute text-accent-text" : "tech-float absolute text-fg"}
            style={{
              top: `${p.top}%`,
              left: `${p.left}%`,
              opacity: p.opacity,
              rotate: `${p.rotate}deg`,
              animationDuration: `${p.duration}s`,
              animationDelay: `${p.delay}s`,
            }}
          >
            {p.kind === "icon" && <Icon style={{ width: p.size, height: p.size }} strokeWidth={1.5} />}
            {p.kind === "glyph" && (
              <span className="font-mono font-medium whitespace-nowrap" style={{ fontSize: p.size }}>
                {GLYPHS[p.index % GLYPHS.length]}
              </span>
            )}
            {p.kind === "shape" && <ShapeSvg shape={SHAPES[p.index % SHAPES.length]} size={p.size} />}
          </span>
        );
      })}
    </div>
  );
}

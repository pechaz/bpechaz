import type { ReactNode } from "react";

type Palette = { a: string; b: string; line: string };
type BasePalette = Omit<Palette, "line">;

const PALETTES: Record<string, BasePalette> = {
  telescope: { a: "#22d3ee", b: "#7c5cff" },
  seeplayshow: { a: "#f472b6", b: "#fb923c" },
  faradars: { a: "#34d399", b: "#22d3ee" },
  "cip-univoip": { a: "#60a5fa", b: "#a78bfa" },
  "bitpin-exchange": { a: "#fbbf24", b: "#f97316" },
  applytracker: { a: "#38bdf8", b: "#34d399" },
  herdi: { a: "#a3e635", b: "#22d3ee" },
  campaigns: { a: "#f472b6", b: "#a78bfa" },
};

const FALLBACKS: BasePalette[] = [
  { a: "#22d3ee", b: "#818cf8" },
  { a: "#f472b6", b: "#fbbf24" },
  { a: "#34d399", b: "#60a5fa" },
  { a: "#c084fc", b: "#f472b6" },
  { a: "#fb923c", b: "#f43f5e" },
];

function hash(id: string) {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return h;
}

function paletteFor(id: string): BasePalette {
  return PALETTES[id] ?? FALLBACKS[hash(id) % FALLBACKS.length];
}

function Node({
  x,
  y,
  label,
  p,
  delay = 0,
}: {
  x: number;
  y: number;
  label: string;
  p: Palette;
  delay?: number;
}) {
  return (
    <g>
      <rect
        x={x - 32}
        y={y - 24}
        width="64"
        height="48"
        rx="12"
        fill="rgba(255,255,255,0.05)"
        stroke={p.line}
        strokeWidth="1.2"
      />
      <circle
        cx={x - 19}
        cy={y - 10}
        r="3.5"
        fill={p.a}
        className="pulse-node"
        style={{ animationDelay: `${delay}ms` }}
      />
      <text
        x={x}
        y={y + 8}
        textAnchor="middle"
        fontSize="12"
        fontWeight="600"
        fill="#e8eaff"
        fontFamily="ui-monospace, monospace"
      >
        {label}
      </text>
    </g>
  );
}

function Telescope({ p }: { p: Palette }) {
  const xs = [94, 180, 266, 352];
  const labels = ["ingest", "kafka", "elastic", "panel"];
  return (
    <g>
      {xs.slice(0, -1).map((x, i) => (
        <line
          key={i}
          x1={x + 32}
          y1="120"
          x2={xs[i + 1] - 32}
          y2="120"
          stroke={i % 2 ? p.b : p.a}
          strokeWidth="2"
          className="flow"
          style={{ animationDelay: `${i * 180}ms` }}
        />
      ))}
      {xs.map((x, i) => (
        <Node key={x} x={x} y={120} label={labels[i]} p={p} delay={i * 350} />
      ))}
      {/* fan-in sources */}
      {[62, 92, 148, 178].map((y, i) => (
        <g key={y}>
          <path
            d={`M24 ${y} C 46 ${y}, 42 120, 62 120`}
            fill="none"
            stroke={p.a}
            strokeOpacity="0.55"
            strokeWidth="1.4"
            className="flow"
            style={{ animationDelay: `${i * 140}ms` }}
          />
          <circle cx="24" cy={y} r="3" fill={p.a} />
        </g>
      ))}
      <text
        x="200"
        y="214"
        textAnchor="middle"
        fontSize="10"
        letterSpacing="2"
        fill="rgba(232,234,255,0.5)"
        fontFamily="ui-monospace, monospace"
      >
        K8S · POSTGRES · LARAVEL
      </text>
    </g>
  );
}

function SeePlayShow({ p }: { p: Palette }) {
  const bars = Array.from({ length: 28 });
  return (
    <g>
      <rect
        x="30"
        y="36"
        width="62"
        height="22"
        rx="11"
        fill="rgba(244,114,182,0.16)"
        stroke={p.a}
        strokeOpacity="0.7"
      />
      <circle cx="46" cy="47" r="4" fill={p.a} className="pulse-node" />
      <text
        x="58"
        y="51"
        fontSize="11"
        fontWeight="700"
        fill="#ffe4f1"
        fontFamily="ui-monospace, monospace"
      >
        LIVE
      </text>
      {bars.map((_, i) => {
        const h = 26 + ((i * 37) % 70);
        return (
          <rect
            key={i}
            x={30 + i * 12.6}
            y={168 - h}
            width="7"
            height={h}
            rx="3.5"
            fill={i % 2 ? p.a : p.b}
            fillOpacity={0.55 + ((i * 13) % 40) / 100}
            className="eq-bar"
            style={{ "--d": `${(i * 90) % 1400}ms` } as React.CSSProperties}
          />
        );
      })}
      <text
        x="30"
        y="200"
        fontSize="10"
        letterSpacing="2"
        fill="rgba(255,236,246,0.55)"
        fontFamily="ui-monospace, monospace"
      >
        WEBSOCKET · DJANGO · AWS
      </text>
    </g>
  );
}

function Phone({
  x,
  y,
  scale = 1,
  p,
  children,
}: {
  x: number;
  y: number;
  scale?: number;
  p: Palette;
  children?: ReactNode;
}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <rect
        width="86"
        height="170"
        rx="16"
        fill="rgba(8,12,28,0.85)"
        stroke={p.line}
        strokeWidth="1.6"
      />
      <rect x="31" y="7" width="24" height="4" rx="2" fill="rgba(255,255,255,0.2)" />
      {children}
      <rect x="10" y="150" width="66" height="4" rx="2" fill={p.a} fillOpacity="0.5" />
    </g>
  );
}

function FaraDars({ p }: { p: Palette }) {
  return (
    <g>
      <g className="float-y">
        <Phone x={96} y={34} p={p}>
          <rect x="10" y="22" width="66" height="40" rx="8" fill={p.b} fillOpacity="0.3" />
          <path d="M38 32 L38 52 L54 42 Z" fill="#fff" fillOpacity="0.9" />
          {[72, 92, 112, 132].map((y, i) => (
            <g key={y}>
              <rect x="10" y={y} width="16" height="14" rx="4" fill={p.a} fillOpacity={0.35 + i * 0.1} />
              <rect x="32" y={y + 2} width={44 - i * 6} height="4" rx="2" fill="rgba(255,255,255,0.45)" />
              <rect x="32" y={y + 9} width={28 - i * 3} height="3" rx="1.5" fill="rgba(255,255,255,0.22)" />
            </g>
          ))}
        </Phone>
      </g>
      <g className="float-y" style={{ "--d": "-2s" } as React.CSSProperties}>
        <Phone x={222} y={52} p={p} scale={0.92}>
          {[24, 52, 80, 108].map((y, i) => (
            <rect key={y} x="10" y={y} width="66" height="22" rx="7" fill={i % 2 ? p.b : p.a} fillOpacity="0.22" />
          ))}
        </Phone>
      </g>
      <text
        x="200"
        y="224"
        textAnchor="middle"
        fontSize="10"
        letterSpacing="2"
        fill="rgba(232,255,246,0.55)"
        fontFamily="ui-monospace, monospace"
      >
        REACT NATIVE · CODEPUSH · MMKV
      </text>
    </g>
  );
}

function Hub({ p }: { p: Palette }) {
  const spokes = Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
    return { x: 200 + Math.cos(a) * 88, y: 112 + Math.sin(a) * 76, i };
  });
  return (
    <g>
      <circle cx="200" cy="112" r="64" fill="none" stroke={p.a} strokeOpacity="0.25" strokeDasharray="2 6" className="spin-slow" />
      {spokes.map((s) => (
        <g key={s.i}>
          <line x1="200" y1="112" x2={s.x} y2={s.y} stroke={s.i % 2 ? p.b : p.a} strokeWidth="1.4" className="flow" style={{ animationDelay: `${s.i * 120}ms` }} />
          <circle cx={s.x} cy={s.y} r="6" fill="rgba(255,255,255,0.08)" stroke={s.i % 2 ? p.b : p.a} />
        </g>
      ))}
      <circle cx="200" cy="112" r="26" fill="rgba(255,255,255,0.07)" stroke={p.line} strokeWidth="1.5" className="pulse-node" />
      <text x="200" y="117" textAnchor="middle" fontSize="13" fontWeight="700" fill="#eef0ff" fontFamily="ui-monospace, monospace">
        SSO
      </text>
      <text x="200" y="218" textAnchor="middle" fontSize="10" letterSpacing="2" fill="rgba(232,236,255,0.55)" fontFamily="ui-monospace, monospace">
        KEYCLOAK · KAFKA · CUBE.JS
      </text>
    </g>
  );
}

function Candles({ p }: { p: Palette }) {
  const data = [
    [150, 120, 110, 140], [128, 100, 96, 134], [112, 132, 92, 138], [130, 90, 84, 136],
    [96, 70, 62, 104], [78, 98, 66, 106], [92, 60, 54, 100], [64, 48, 40, 72],
    [56, 82, 44, 88], [74, 40, 34, 82], [46, 66, 30, 72], [58, 30, 24, 66],
  ];
  return (
    <g>
      {[60, 100, 140, 180].map((y) => (
        <line key={y} x1="24" x2="376" y1={y} y2={y} stroke="rgba(255,255,255,0.07)" />
      ))}
      {data.map(([o, c, hi, lo], i) => {
        const x = 40 + i * 28;
        const up = c < o;
        const col = up ? p.a : "#fb7185";
        return (
          <g key={i} className="eq-bar" style={{ "--d": `${i * 110}ms` } as React.CSSProperties}>
            <line x1={x} x2={x} y1={hi} y2={lo} stroke={col} strokeWidth="1.5" />
            <rect x={x - 7} y={Math.min(o, c)} width="14" height={Math.max(6, Math.abs(o - c))} rx="3" fill={col} fillOpacity="0.85" />
          </g>
        );
      })}
      <polyline
        points={data.map(([, c], i) => `${40 + i * 28},${c - 8}`).join(" ")}
        fill="none"
        stroke={p.b}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="flow"
      />
    </g>
  );
}

function Generic({ p, name }: { p: Palette; name: string }) {
  const initials = name
    .split(/[\s/]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
  return (
    <g>
      <circle cx="200" cy="112" r="78" fill="none" stroke={p.a} strokeOpacity="0.3" strokeDasharray="3 8" className="spin-slow" />
      <circle cx="200" cy="112" r="54" fill="none" stroke={p.b} strokeOpacity="0.4" />
      <circle cx="200" cy="112" r="30" fill="rgba(255,255,255,0.06)" stroke={p.line} strokeWidth="1.5" className="pulse-node" />
      <text x="200" y="120" textAnchor="middle" fontSize="22" fontWeight="700" fill="#eef0ff" fontFamily="ui-monospace, monospace">
        {initials}
      </text>
    </g>
  );
}

interface ProjectVisualProps {
  id: string;
  name: string;
  className?: string;
}

/** Code-drawn artwork per project: no screenshots, nothing sensitive, always on-brand. */
export function ProjectVisual({ id, name, className = "" }: ProjectVisualProps) {
  const gid = `pv-${id}`;
  const p: Palette = { ...paletteFor(id), line: `url(#${gid})` };

  return (
    <div
      className={`relative isolate overflow-hidden rounded-xl ${className}`}
      style={{
        background: `radial-gradient(120% 90% at 0% 0%, ${p.a}33, transparent 55%), radial-gradient(120% 90% at 100% 100%, ${p.b}3d, transparent 55%), #080a1b`,
      }}
      aria-hidden
    >
      <div
        className="absolute inset-0 opacity-60"
        style={{
          backgroundImage:
            "radial-gradient(rgba(255,255,255,0.16) 1px, transparent 1px)",
          backgroundSize: "18px 18px",
          maskImage:
            "radial-gradient(ellipse 80% 80% at 50% 50%, #000 30%, transparent 80%)",
          WebkitMaskImage:
            "radial-gradient(ellipse 80% 80% at 50% 50%, #000 30%, transparent 80%)",
        }}
      />
      <svg
        viewBox="0 0 400 240"
        className="relative h-full w-full"
        preserveAspectRatio="xMidYMid meet"
      >
        <defs>
          <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={p.a} />
            <stop offset="1" stopColor={p.b} />
          </linearGradient>
        </defs>
        <g>
          {id === "telescope" && <Telescope p={p} />}
          {id === "seeplayshow" && <SeePlayShow p={p} />}
          {id === "faradars" && <FaraDars p={p} />}
          {id === "cip-univoip" && <Hub p={p} />}
          {id === "bitpin-exchange" && <Candles p={p} />}
          {!["telescope", "seeplayshow", "faradars", "cip-univoip", "bitpin-exchange"].includes(id) && (
            <Generic p={p} name={name} />
          )}
        </g>
      </svg>
      <div className="pointer-events-none absolute inset-0 rounded-xl ring-1 ring-inset ring-white/10" />
    </div>
  );
}

export { paletteFor };

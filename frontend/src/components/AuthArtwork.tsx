const polygons = [
  { x: -40, y: 260, size: 220, rot: 18, op: 0.28 },
  { x: 60, y: 180, size: 240, rot: -14, op: 0.18 },
  { x: 140, y: 310, size: 260, rot: 32, op: 0.22 },
  { x: -20, y: 420, size: 280, rot: -22, op: 0.34 },
  { x: 180, y: 470, size: 230, rot: 12, op: 0.2 },
  { x: 90, y: 540, size: 300, rot: -8, op: 0.32 },
  { x: 260, y: 560, size: 220, rot: 28, op: 0.15 },
  { x: -60, y: 610, size: 290, rot: 15, op: 0.42 },
  { x: 150, y: 660, size: 260, rot: -25, op: 0.28 },
  { x: 310, y: 420, size: 190, rot: 40, op: 0.12 },
  { x: 20, y: 70, size: 180, rot: 24, op: 0.1 },
  { x: 220, y: 220, size: 190, rot: -19, op: 0.11 },
];

export function AuthArtwork() {
  return (
    <div className="pointer-events-none select-none fixed inset-0 overflow-hidden z-0">
      {/* Gradiente radial contínuo sem corte vertical (Azul-marinho) */}
      <div className="hidden md:block absolute inset-0 bg-[radial-gradient(circle_at_0%_100%,rgba(30,58,138,0.28)_0%,rgba(37,99,235,0.08)_40%,transparent_72%)] dark:bg-[radial-gradient(circle_at_0%_100%,rgba(30,58,138,0.38)_0%,rgba(23,37,84,0.16)_42%,transparent_72%)]" />

      {/* Mosaico geométrico translúcido com dissolução suave */}
      <svg
        viewBox="0 0 800 800"
        preserveAspectRatio="xMinYMax slice"
        className="hidden md:block absolute bottom-0 left-0 w-[68vw] max-w-[820px] h-full [mask-image:radial-gradient(ellipse_at_bottom_left,black_38%,transparent_78%)]"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="polyGradLight" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#172554" />
            <stop offset="55%" stopColor="#1e3a8a" />
            <stop offset="100%" stopColor="#93c5fd" />
          </linearGradient>
        </defs>
        {polygons.map((p, idx) => (
          <rect
            key={idx}
            x={p.x}
            y={p.y}
            width={p.size}
            height={p.size}
            rx={12}
            fill="url(#polyGradLight)"
            fillOpacity={p.op}
            transform={`rotate(${p.rot} ${p.x + p.size / 2} ${p.y + p.size / 2})`}
          />
        ))}
      </svg>
    </div>
  );
}

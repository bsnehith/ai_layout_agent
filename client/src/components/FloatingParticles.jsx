const PARTICLES = Array.from({ length: 28 }, (_, i) => ({
  id: i,
  left: `${(i * 17 + 7) % 100}%`,
  top: `${(i * 23 + 11) % 100}%`,
  size: 2 + (i % 3),
  delay: `${(i % 8) * 0.7}s`,
  dur: `${5 + (i % 6)}s`,
}));

export default function FloatingParticles() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {PARTICLES.map((p) => (
        <span
          key={p.id}
          className="animate-float-particle absolute rounded-full bg-indigo-400/40"
          style={{
            left: p.left,
            top: p.top,
            width: p.size,
            height: p.size,
            '--delay': p.delay,
            '--dur': p.dur,
          }}
        />
      ))}
    </div>
  );
}

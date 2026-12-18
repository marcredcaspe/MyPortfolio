/**
 * Redshift background: a slow red glow top right, a deeper one bottom left, and faint
 * vertical rulers like a spectrograph's scale. Pure CSS, still under reduced motion.
 */
export function Background() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div
        className="mesh-blob"
        style={{
          width: "58vmax",
          height: "58vmax",
          top: "-26vmax",
          right: "-20vmax",
          background: "radial-gradient(circle at center, var(--mesh-1) 0%, transparent 60%)",
          animationDuration: "34s",
        }}
      />
      <div
        className="mesh-blob"
        style={{
          width: "50vmax",
          height: "50vmax",
          bottom: "-28vmax",
          left: "-18vmax",
          background: "radial-gradient(circle at center, var(--mesh-2) 0%, transparent 62%)",
          animationDelay: "-12s",
          animationDuration: "40s",
        }}
      />
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: "linear-gradient(90deg, var(--line) 1px, transparent 1px)",
          backgroundSize: "calc(100% / 12) 100%",
          opacity: 0.45,
          maskImage: "linear-gradient(180deg, black, transparent 55%, transparent 80%, black)",
          WebkitMaskImage: "linear-gradient(180deg, black, transparent 55%, transparent 80%, black)",
        }}
      />
    </div>
  );
}

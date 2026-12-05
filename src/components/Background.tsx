/** Soft animated red mesh + a faint technical grid. Pure CSS, transform-only, paused under reduced motion. */
export function Background() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div
        className="mesh-blob"
        style={{
          width: "62vmax",
          height: "62vmax",
          top: "-24vmax",
          left: "-18vmax",
          background: "radial-gradient(circle at center, var(--mesh-1) 0%, transparent 62%)",
        }}
      />
      <div
        className="mesh-blob"
        style={{
          width: "52vmax",
          height: "52vmax",
          top: "28vh",
          right: "-22vmax",
          background: "radial-gradient(circle at center, var(--mesh-2) 0%, transparent 62%)",
          animationDelay: "-9s",
          animationDuration: "32s",
        }}
      />
      <div
        className="mesh-blob"
        style={{
          width: "46vmax",
          height: "46vmax",
          bottom: "-22vmax",
          left: "18vw",
          background: "radial-gradient(circle at center, var(--mesh-3) 0%, transparent 62%)",
          animationDelay: "-17s",
          animationDuration: "38s",
        }}
      />
      <div className="dots absolute top-0 right-0 h-72 w-96 opacity-40 [mask-image:radial-gradient(ellipse_at_top_right,black,transparent_70%)]" />
      <div className="dots absolute bottom-0 left-0 h-64 w-80 opacity-30 [mask-image:radial-gradient(ellipse_at_bottom_left,black,transparent_70%)]" />
      <div
        className="absolute inset-0"
        style={{
          backgroundImage:
            "linear-gradient(var(--line) 1px, transparent 1px), linear-gradient(90deg, var(--line) 1px, transparent 1px)",
          backgroundSize: "48px 48px",
          maskImage: "radial-gradient(ellipse 80% 55% at 50% 0%, black 15%, transparent 75%)",
          WebkitMaskImage: "radial-gradient(ellipse 80% 55% at 50% 0%, black 15%, transparent 75%)",
        }}
      />
    </div>
  );
}

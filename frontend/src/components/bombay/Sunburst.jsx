import clsx from "clsx";
import { useRef } from "react";
import { gsap, useMotion } from "../desi/gsap";

/** Art Deco sunburst, the motif on Marine Drive gates and cinema facades. Rays turn very slowly. */
export default function Sunburst({ size = 420, className, speed = 1, color = "#d8b25a" }) {
  const root = useRef(null);

  useMotion(() => {
    gsap.to(root.current.querySelector("[data-rays]"), { rotation: 360, svgOrigin: "0 0", duration: 160 / speed, repeat: -1, ease: "none" });
  }, [speed]);

  return (
    <svg ref={root} viewBox="-100 -100 200 200" width={size} height={size} aria-hidden="true" className={clsx("pointer-events-none select-none", className)}>
      <g data-rays>
        {Array.from({ length: 36 }, (_, i) => (
          <path key={i} d="M-2.2 -22 L0 -96 L2.2 -22Z" transform={`rotate(${i * 10})`} fill={color} fillOpacity={i % 2 ? 0.18 : 0.32} />
        ))}
      </g>
      {[30, 46, 62, 80, 94].map((r, i) => (
        <circle key={r} r={r} fill="none" stroke={color} strokeOpacity={0.35 - i * 0.05} strokeWidth={i === 0 ? 1.6 : 0.8} strokeDasharray={i % 2 ? "2 4" : undefined} />
      ))}
      <circle r="20" fill={color} fillOpacity=".18" />
      <path d="M0 -14 L14 0 L0 14 L-14 0Z" fill="none" stroke={color} strokeOpacity=".7" />
      <circle r="4" fill={color} fillOpacity=".8" />
    </svg>
  );
}

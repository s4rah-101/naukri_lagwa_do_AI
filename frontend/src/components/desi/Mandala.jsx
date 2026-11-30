import clsx from "clsx";
import { useRef } from "react";
import { gsap, useMotion } from "./gsap";

const petal = (r1, r2, w) => {
  const mid = (r1 + r2) / 2;
  return `M0 ${-r1} Q ${w} ${-mid} 0 ${-r2} Q ${-w} ${-mid} 0 ${-r1}Z`;
};

// ring = [count, innerRadius, outerRadius, width, fill, opacity]
const RINGS = [
  [8, 6, 22, 7, "#cda557", 0.28],
  [12, 20, 40, 9, "#d9733a", 0.14],
  [16, 38, 58, 8, "#34968c", 0.1],
  [24, 56, 74, 6, "#cda557", 0.1],
  [32, 72, 90, 5, "#6774c9", 0.08],
];

/** Layered SVG mandala. Rings counter-rotate slowly with GSAP (paused for reduced motion). */
export default function Mandala({ size = 420, className, speed = 1 }) {
  const root = useRef(null);

  useMotion(() => {
    root.current.querySelectorAll("[data-ring]").forEach((ring, i) => {
      gsap.to(ring, {
        rotation: i % 2 ? -360 : 360,
        duration: (90 + i * 30) / speed,
        repeat: -1,
        ease: "none",
        svgOrigin: "0 0",
      });
    });
  }, [speed]);

  return (
    <svg
      ref={root}
      viewBox="-100 -100 200 200"
      width={size}
      height={size}
      aria-hidden="true"
      className={clsx("pointer-events-none select-none", className)}
    >
      <circle r="96" fill="none" stroke="#cda557" strokeOpacity=".35" strokeDasharray="1 4" strokeLinecap="round" />
      <circle r="92" fill="none" stroke="#cda557" strokeOpacity=".2" />
      {RINGS.map(([n, r1, r2, w, fill, op], ri) => (
        <g key={ri} data-ring>
          {Array.from({ length: n }, (_, i) => (
            <path
              key={i}
              d={petal(r1, r2, w)}
              transform={`rotate(${(i * 360) / n + (ri % 2 ? 180 / n : 0)})`}
              fill={fill}
              fillOpacity={op}
              stroke="#cda557"
              strokeOpacity=".4"
              strokeWidth=".5"
            />
          ))}
          <circle r={r2 + 1.5} fill="none" stroke="#cda557" strokeOpacity=".25" strokeWidth=".4" />
        </g>
      ))}
      <circle r="5" fill="#cda557" fillOpacity=".6" />
      <circle r="2" fill="#d9733a" />
    </svg>
  );
}

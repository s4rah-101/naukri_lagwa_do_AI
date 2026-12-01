import { useRef } from "react";
import { scoreColor } from "../../constants/app";
import { gsap, useGSAP, MOTION_OK } from "../desi/gsap";

/** Score ring with a rangoli dot halo; the arc sweeps and the number counts up with GSAP. */
export default function ProgressRing({ value = 0, size = 120, stroke = 10, label, color }) {
  const root = useRef(null);
  const r = (size - stroke) / 2 - 6;
  const c = 2 * Math.PI * r;
  const pct = Math.min(Math.max(value, 0), 100);
  const ringColor = color || scoreColor(value);
  const dots = Math.round(size / 6);

  useGSAP(
    () => {
      const arc = root.current.querySelector("[data-arc]");
      const num = root.current.querySelector("[data-num]");
      const target = c - (c * pct) / 100;
      if (!window.matchMedia(MOTION_OK).matches) {
        gsap.set(arc, { strokeDashoffset: target });
        num.textContent = Math.round(value);
        return;
      }
      const counter = { v: 0 };
      gsap.fromTo(arc, { strokeDashoffset: c }, { strokeDashoffset: target, duration: 1.4, ease: "power3.out" });
      gsap.to(counter, { v: value, duration: 1.4, ease: "power3.out", onUpdate: () => (num.textContent = Math.round(counter.v)) });
      gsap.from(root.current.querySelectorAll("[data-dot]"), { scale: 0, transformOrigin: "50% 50%", stagger: 0.015, duration: 0.3, ease: "back.out(3)" });
    },
    { scope: root, dependencies: [value, size] },
  );

  return (
    <div ref={root} className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        {Array.from({ length: dots }, (_, i) => {
          const a = (i / dots) * Math.PI * 2;
          const rr = size / 2 - 2;
          return (
            <circle
              key={i}
              data-dot
              cx={size / 2 + Math.cos(a) * rr}
              cy={size / 2 + Math.sin(a) * rr}
              r={i % 3 === 0 ? 1.6 : 1}
              fill={i / dots <= pct / 100 ? ringColor : "#9c7a2f"}
              fillOpacity={i / dots <= pct / 100 ? 0.9 : 0.25}
            />
          );
        })}
        <circle cx={size / 2} cy={size / 2} r={r} stroke="#e2d5c0" strokeWidth={stroke} fill="none" />
        <circle
          data-arc
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={ringColor}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c}
          style={{ filter: `drop-shadow(0 0 6px ${ringColor}88)` }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span data-num className="font-desi text-white" style={{ fontSize: size * 0.27, lineHeight: 1.1 }}>
          {Math.round(value)}
        </span>
        {label && <span className="text-xs text-zinc-400">{label}</span>}
      </div>
    </div>
  );
}

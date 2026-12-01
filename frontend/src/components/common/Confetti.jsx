import { useRef } from "react";
import { gsap, useMotion } from "../desi/gsap";

// taxi-yellow, cream and BEST-red paper confetti, plus the odd sparkle
const PETALS = [
  { bg: "radial-gradient(circle at 40% 35%, #f6d465, #f2c230)", w: 12, h: 9 },
  { bg: "radial-gradient(circle at 40% 35%, #f6efe3, #d8b25a)", w: 11, h: 8 },
  { bg: "radial-gradient(circle at 40% 35%, #ec9887, #c8372d)", w: 10, h: 13 },
];
const EMOJI = ["✨"];

/** Celebration shower of paper petals for high scores. Same API as the old confetti. */
export default function Confetti({ count = 36 }) {
  const root = useRef(null);

  useMotion(() => {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    root.current.querySelectorAll("[data-petal]").forEach((p) => {
      const fall = 3.2 + Math.random() * 2.4;
      gsap.set(p, { autoAlpha: 1, x: Math.random() * vw, y: -40 - Math.random() * 200, rotation: Math.random() * 360 });
      gsap.to(p, { y: vh + 60, duration: fall, ease: "power1.in", delay: Math.random() * 1.2 });
      gsap.to(p, { x: `+=${gsap.utils.random(-80, 80)}`, rotation: `+=${gsap.utils.random(180, 540)}`, duration: fall, ease: "sine.inOut" });
      gsap.to(p, { rotationX: 180, duration: 0.6 + Math.random() * 0.6, repeat: -1, yoyo: true, ease: "sine.inOut" });
    });
  }, []);

  return (
    <div ref={root} className="pointer-events-none fixed inset-0 z-80 overflow-hidden" aria-hidden="true">
      {Array.from({ length: count }, (_, i) =>
        i % 9 === 8 ? (
          <span key={i} data-petal className="invisible absolute left-0 top-0 text-xl">
            {EMOJI[i % EMOJI.length]}
          </span>
        ) : (
          <span
            key={i}
            data-petal
            className="invisible absolute left-0 top-0"
            style={{ width: PETALS[i % 3].w, height: PETALS[i % 3].h, background: PETALS[i % 3].bg, borderRadius: "60% 40% 60% 40%" }}
          />
        ),
      )}
    </div>
  );
}

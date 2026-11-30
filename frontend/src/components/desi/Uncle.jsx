import clsx from "clsx";
import { useRef } from "react";
import { gsap, MOTION_OK, useGSAP } from "./gsap";

const SKIN = "#b5774b";
const SKIN_SHADE = "#9c6239";
const GREY = "#d6d1c7";
const GREY_DARK = "#aaa397";
const KURTA = "#efe6d4";
const JACKET = "#2f6b66";
const INK = "#211c1a";

const VIEWBOX = { full: "0 0 200 220", bust: "32 22 150 150" };

/**
 * Ramesh Uncle: the app's guide. Retired HR head, round specs, grey mustache, Nehru jacket, cutting chai.
 * `talking` animates the mouth; changing `waveKey` makes him wave. Idle: blinks, bobs, chai steams.
 */
export default function Uncle({ size = 160, variant = "full", talking = false, waveKey = 0, className }) {
  const root = useRef(null);
  const motionOk = () => window.matchMedia(MOTION_OK).matches;

  // idle life: blink, gentle bob, steam
  useGSAP(
    () => {
      if (!motionOk()) return;
      const q = gsap.utils.selector(root);
      gsap.to(q("[data-body]"), { y: -2.5, duration: 2.4, ease: "sine.inOut", yoyo: true, repeat: -1 });
      gsap
        .timeline({ repeat: -1, repeatDelay: 2.8 })
        .to(q("[data-eye]"), { scaleY: 0.1, transformOrigin: "50% 50%", duration: 0.07 })
        .to(q("[data-eye]"), { scaleY: 1, duration: 0.09 })
        .to(q("[data-eye]"), { scaleY: 0.1, duration: 0.07, delay: 1.9 })
        .to(q("[data-eye]"), { scaleY: 1, duration: 0.09 });
      q("[data-steam]").forEach((s, i) =>
        gsap.fromTo(s, { y: 0, autoAlpha: 0.6 }, { y: -9, autoAlpha: 0, duration: 1.8, delay: i * 0.6, repeat: -1, ease: "sine.out" }),
      );
    },
    { scope: root },
  );

  // talking: mouth opens and closes, mustache bounces along
  useGSAP(
    () => {
      if (!talking || !motionOk()) return;
      const q = gsap.utils.selector(root);
      gsap.to(q("[data-mouth]"), { scaleY: 2.4, transformOrigin: "50% 30%", duration: 0.11, yoyo: true, repeat: -1, ease: "sine.inOut" });
      gsap.to(q("[data-mustache]"), { y: -1, duration: 0.11, yoyo: true, repeat: -1, ease: "sine.inOut" });
    },
    { scope: root, dependencies: [talking], revertOnUpdate: true },
  );

  // wave hello
  useGSAP(
    () => {
      if (!waveKey || !motionOk()) return;
      gsap
        .timeline()
        .to(root.current.querySelector("[data-arm]"), { rotation: -22, svgOrigin: "150 160", duration: 0.18, ease: "power1.out" })
        .to(root.current.querySelector("[data-arm]"), { rotation: 10, svgOrigin: "150 160", duration: 0.22, yoyo: true, repeat: 3, ease: "sine.inOut" })
        .to(root.current.querySelector("[data-arm]"), { rotation: 0, svgOrigin: "150 160", duration: 0.25 });
    },
    { scope: root, dependencies: [waveKey] },
  );

  return (
    <svg
      ref={root}
      viewBox={VIEWBOX[variant]}
      width={size}
      height={variant === "bust" ? size : size * 1.1}
      role="img"
      aria-label="Ramesh Uncle, your guide"
      className={clsx("overflow-visible", className)}
    >
      <g data-body>
        {/* kurta + Nehru jacket */}
        <path d="M38 222 Q42 152 100 136 Q158 152 162 222Z" fill={KURTA} />
        <path d="M44 222 Q48 160 90 142 L98 222Z" fill={JACKET} />
        <path d="M156 222 Q152 160 110 142 L102 222Z" fill={JACKET} />
        <path d="M86 132 h28 v10 q-14 5 -28 0z" fill={JACKET} />
        {[160, 178, 196].map((y) => (
          <circle key={y} cx="94" cy={y} r="2.2" fill="#cda557" />
        ))}
        <path d="M62 168 l14 -2 l-3 9z" fill="#d9733a" />

        {/* left arm with a glass of cutting chai */}
        <path d="M56 160 Q48 182 58 200" fill="none" stroke={KURTA} strokeWidth="16" strokeLinecap="round" />
        <circle cx="62" cy="200" r="8" fill={SKIN} />
        <path d="M53 182 h18 l-2.5 20 h-13z" fill="#ffffff" fillOpacity=".25" stroke="#f7f2e9" strokeOpacity=".6" />
        <path d="M54.5 189 h15 l-1.6 12.5 h-11.8z" fill="#b5702f" />
        <path data-steam d="M58 178 q-3 -4 0 -8" fill="none" stroke="#f7f2e9" strokeOpacity=".7" strokeWidth="1.2" strokeLinecap="round" />
        <path data-steam d="M65 178 q3 -4 0 -8" fill="none" stroke="#f7f2e9" strokeOpacity=".7" strokeWidth="1.2" strokeLinecap="round" />

        {/* right arm, waves from the shoulder */}
        <g data-arm>
          <path d="M146 162 Q164 140 170 118" fill="none" stroke={KURTA} strokeWidth="16" strokeLinecap="round" />
          <g transform="translate(172 106)">
            <ellipse rx="9.5" ry="11" fill={SKIN} />
            {[-6, -2, 2, 6].map((x, i) => (
              <rect key={x} x={x - 1.7} y={-17 + Math.abs(i - 1.5) * 1.5} width="3.4" height="9" rx="1.7" fill={SKIN} />
            ))}
            <rect x="-14" y="-4" width="3.4" height="8" rx="1.7" transform="rotate(-35 -12 0)" fill={SKIN} />
          </g>
        </g>

        {/* neck + head */}
        <rect x="89" y="112" width="22" height="24" rx="6" fill={SKIN_SHADE} />
        <circle cx="62" cy="82" r="8" fill={SKIN_SHADE} />
        <circle cx="138" cy="82" r="8" fill={SKIN_SHADE} />
        <ellipse cx="100" cy="78" rx="38" ry="44" fill={SKIN} />
        <ellipse cx="88" cy="46" rx="11" ry="5" fill="#ffffff" fillOpacity=".14" />
        {/* grey fringe around the bald crown */}
        <path d="M62 86 Q58 58 70 50 Q66 66 72 80Z" fill={GREY} />
        <path d="M138 86 Q142 58 130 50 Q134 66 128 80Z" fill={GREY} />

        {/* eyebrows */}
        <path d="M72 64 q12 -7 23 -1" fill="none" stroke={GREY} strokeWidth="5" strokeLinecap="round" />
        <path d="M105 63 q11 -6 23 1" fill="none" stroke={GREY} strokeWidth="5" strokeLinecap="round" />

        {/* eyes behind round spectacles */}
        <ellipse data-eye cx="84" cy="79" rx="3.2" ry="3.8" fill={INK} />
        <ellipse data-eye cx="116" cy="79" rx="3.2" ry="3.8" fill={INK} />
        <g fill="#ffffff" fillOpacity=".07" stroke="#2a2e3a" strokeWidth="3">
          <circle cx="84" cy="78" r="12" />
          <circle cx="116" cy="78" r="12" />
        </g>
        <path d="M96 76 q4 -3 8 0 M72 76 L63 80 M128 76 L137 80" fill="none" stroke="#2a2e3a" strokeWidth="2.5" strokeLinecap="round" />

        {/* nose, mouth, mustache */}
        <path d="M100 84 Q95 96 98 99 Q102 100 105 97" fill="none" stroke={SKIN_SHADE} strokeWidth="2.5" strokeLinecap="round" />
        <ellipse data-mouth cx="100" cy="113" rx="6.5" ry="2.2" fill="#5a2a22" />
        <path
          data-mustache
          d="M70 108 Q84 94 100 103 Q116 94 130 108 Q120 115 109 109 Q100 113 91 109 Q80 115 70 108Z"
          fill={GREY}
          stroke={GREY_DARK}
          strokeWidth="1"
        />
      </g>
    </svg>
  );
}

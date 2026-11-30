import clsx from "clsx";
import { useRef } from "react";
import { gsap, useMotion } from "./gsap";

const FAR = "#1e2840";
const NEAR = "#141b2d";
const LIGHT = "#d8ae52";

const dome = (cx, y, r) => `M${cx - r} ${y} C${cx - r} ${y - r * 1.3} ${cx} ${y - r * 1.6} ${cx} ${y - r * 2} C${cx} ${y - r * 1.6} ${cx + r} ${y - r * 1.3} ${cx + r} ${y}Z`;

function Minaret({ x, top, w = 8 }) {
  return (
    <g>
      <rect x={x} y={top} width={w} height={240 - top} />
      <path d={dome(x + w / 2, top, w / 2 + 1.5)} />
      <rect x={x - 2} y={top + 22} width={w + 4} height="3" />
    </g>
  );
}

function Auto() {
  return (
    <g data-auto transform="translate(-90 214)">
      <path d="M4 0 Q6 -20 26 -22 L44 -22 Q48 -22 48 -16 L48 0Z" fill="#c4963a" />
      <path d="M2 0 h50 v-6 h-50z" fill="#2f6b66" />
      <rect x="30" y="-18" width="12" height="9" rx="1.5" fill="#0f1525" fillOpacity=".55" />
      <circle cx="10" cy="2" r="5" fill="#0b101d" />
      <circle cx="44" cy="2" r="5" fill="#0b101d" />
      <circle cx="51" cy="-8" r="1.6" fill="#f7f2e9" />
    </g>
  );
}

/** Night skyline of Indian landmarks; birds drift and an auto-rickshaw putters across. Decorative. */
export default function Skyline({ className, moving = true }) {
  const root = useRef(null);

  useMotion(() => {
    const q = gsap.utils.selector(root);
    if (moving) gsap.to(q("[data-auto]"), { x: 1620, duration: 26, ease: "none", repeat: -1, delay: 1 });
    q("[data-bird]").forEach((b, i) => gsap.to(b, { x: `+=${60 + i * 25}`, y: `+=${i % 2 ? -8 : 6}`, duration: 9 + i * 2, ease: "sine.inOut", yoyo: true, repeat: -1 }));
    gsap.to(q("[data-window]"), { opacity: 0.25, duration: 1.4, stagger: { each: 0.4, repeat: -1, yoyo: true, from: "random" } });
  }, [moving]);

  return (
    <svg ref={root} viewBox="0 0 1440 240" preserveAspectRatio="xMidYMax slice" aria-hidden="true" className={clsx("pointer-events-none select-none", className)}>
      <circle cx="1270" cy="52" r="20" fill="#f7f2e9" fillOpacity=".12" />
      <circle cx="1262" cy="47" r="20" fill="#0f1525" fillOpacity=".55" />
      {[[120, 40], [420, 26], [640, 60], [900, 34], [1100, 70], [1380, 30]].map(([x, y]) => (
        <circle key={x} cx={x} cy={y} r="1.2" fill="#f7f2e9" fillOpacity=".4" />
      ))}
      {[[560, 70], [585, 80], [610, 66]].map(([x, y]) => (
        <path key={x} data-bird d={`M${x} ${y} q5 -5 10 0 q5 -5 10 0`} fill="none" stroke="#cfc7b8" strokeOpacity=".35" strokeWidth="1.4" />
      ))}

      <g fill={FAR}>
        {/* Qutub Minar */}
        <path d="M150 240 L157 64 L167 64 L174 240Z" />
        {[110, 150, 190].map((y) => (
          <rect key={y} x={y === 110 ? 152 : y === 150 ? 151 : 149} y={y} width={y === 110 ? 20 : y === 150 ? 22 : 26} height="4" />
        ))}
        {/* India Gate */}
        <path d="M282 240 V150 H362 V240 H340 V196 Q322 170 304 196 V240Z" />
        <rect x="272" y="136" width="100" height="16" />
        <rect x="300" y="124" width="44" height="13" />
        <path d={dome(322, 124, 9)} />
        {/* Charminar */}
        <path d="M488 240 V150 H556 V240 H538 V196 Q522 168 506 196 V240Z" />
        <rect x="484" y="142" width="76" height="9" />
        <Minaret x={478} top={86} />
        <Minaret x={558} top={86} />
        {/* Taj Mahal */}
        <rect x="610" y="206" width="190" height="34" />
        <path d="M652 206 V150 H758 V206 H722 V176 Q705 156 688 176 V206Z" />
        <path d={dome(705, 150, 32)} />
        <rect x="704" y="70" width="2" height="16" />
        <path d={dome(664, 150, 9)} />
        <path d={dome(746, 150, 9)} />
        <Minaret x={618} top={118} w={7} />
        <Minaret x={785} top={118} w={7} />
        {/* Howrah Bridge */}
        <g stroke={FAR} strokeWidth="3" fill="none">
          <path d="M840 200 L860 120 L880 200 M1000 200 L1020 120 L1040 200 M860 120 Q950 170 1020 120 M820 200 H1060" />
          <path d="M880 200 L900 160 L920 200 L940 166 L960 200 L980 160 L1000 200" strokeWidth="1.6" />
        </g>
        <rect x="820" y="200" width="240" height="40" fillOpacity=".6" />
        {/* Gateway of India */}
        <path d="M1078 240 V138 H1186 V240 H1152 V180 Q1132 150 1112 180 V240Z" />
        {[1080, 1112, 1144, 1176].map((x) => (
          <g key={x}>
            <rect x={x} y="118" width="10" height="22" />
            <path d={dome(x + 5, 118, 6)} />
          </g>
        ))}
        {/* Lotus Temple */}
        {[[1236, 34], [1262, 40], [1290, 46], [1318, 40], [1344, 34]].map(([x, h], i) => (
          <path key={x} d={`M${x - 22} 230 Q${x - 18} ${230 - h * 1.6} ${x} ${230 - h * 2} Q${x + 18} ${230 - h * 1.6} ${x + 22} 230Z`} fillOpacity={i % 2 ? 0.85 : 1} />
        ))}
        <rect x="1210" y="228" width="160" height="12" />
      </g>

      {/* near layer: rooftops, trees, lit windows */}
      <g fill={NEAR}>
        <path d="M0 240 V210 H40 V196 H70 V214 H110 V200 L130 188 L150 200 V214 H210 V204 H250 V220 H300 V206 H340 V216 H420 V198 H460 V218 H600 V210 H640 V222 H820 V214 H880 V222 H1060 V206 H1100 V220 H1200 V210 H1240 V222 H1390 V204 H1440 V240Z" />
        {[[30, 200], [230, 196], [455, 192], [1075, 198], [1410, 196]].map(([x, y]) => (
          <g key={x}>
            <rect x={x - 1.5} y={y} width="3" height={240 - y} />
            <circle cx={x} cy={y - 6} r="10" />
            <circle cx={x - 8} cy={y} r="7" />
            <circle cx={x + 8} cy={y} r="7" />
          </g>
        ))}
      </g>
      {[[50, 204], [80, 220], [255, 210], [310, 214], [430, 206], [1110, 226], [1250, 228], [1400, 214]].map(([x, y]) => (
        <rect key={x} data-window x={x} y={y} width="4" height="5" fill={LIGHT} fillOpacity=".6" />
      ))}
      <Auto />
    </svg>
  );
}

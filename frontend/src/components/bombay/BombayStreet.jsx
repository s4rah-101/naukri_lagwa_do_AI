import clsx from "clsx";
import { useRef, useState } from "react";
import { useTypewriter } from "../characters/cast";
import Uncle from "../desi/Uncle";
import { gsap, MOTION_OK, useGSAP } from "../desi/gsap";
import { Auto, BestBus, Taxi } from "./Vehicles";

const GROUND = 432;
const INK = "#1e1a17";

// [x, width, roofY, facade, style, board?, name?]
const BUILDINGS = [
  [-10, 170, 250, "#e9c9a8", "chawl"],
  [160, 150, 205, "#cfe0d8", "deco", null, "SOONA MAHAL"],
  [310, 64, 300, "#f1e3c6", "plain"],
  [374, 236, 238, "#d8b7b0", "chawl", "IRANI CAFÉ & BAKERY · EST. 1932"],
  [610, 170, 190, "#f1e3c6", "deco", "RESUME REPAIR WORKS", "EVEREST HOUSE"],
  [780, 140, 262, "#b9cfd8", "chawl", "KIRANA STORES"],
  [920, 180, 214, "#e3c98f", "deco", "INTERVIEW COACHING CLASSES", "REGAL"],
  [1100, 150, 256, "#e9c9a8", "chawl"],
  [1250, 200, 224, "#cfe0d8", "deco", null, "NAVJIVAN"],
];

// [component, lane, startX, duration, delay, scale, direction]
const TRAFFIC = [
  ["bus", "back", 1500, 34, 0, 0.95, -1],
  ["taxi", "back", 1700, 22, 9, 1, -1],
  ["taxi", "back", 1900, 22, 19, 1, -1],
  ["auto", "front", -200, 15, 2, 1.05, 1],
  ["taxi", "front", -300, 19, 8, 1.1, 1],
];
const LANE_Y = { back: { taxi: 432, bus: 384, auto: 424 }, front: { taxi: 490, bus: 440, auto: 482 } };
const ART = { taxi: [Taxi, 160], bus: [BestBus, 230], auto: [Auto, 120] };

const UNCLE_LINES = [
  "नमस्ते! Have a cutting chai while I read your resume.",
  "Recruiters give a resume seven seconds. My chai takes longer.",
  "Every bullet needs a number, बेटा. Even this chai costs ₹10.",
  "Upload it. Even the auto-wallahs here have better resumes than they think.",
];

function windows(x, w, top, rows, color = "#4b4f57") {
  const out = [];
  for (let y = top + 30; y < GROUND - 70; y += 42) {
    for (let cx = x + 14; cx + 18 < x + w - 8; cx += 32) out.push(<rect key={`${cx}-${y}`} x={cx} y={y} width="18" height="22" rx="2" fill={color} />);
    if (--rows === 0) break;
  }
  return out;
}

function Building({ b: [x, w, top, facade, style, board, name], i }) {
  const shade = "#00000014";
  return (
    <g>
      <rect x={x} y={top} width={w} height={GROUND - top} fill={facade} />
      <rect x={x + w - 10} y={top} width="10" height={GROUND - top} fill={shade} />

      {style === "chawl" && (
        <>
          <path d={`M${x - 8} ${top} L${x + w / 2} ${top - 24} L${x + w + 8} ${top}Z`} fill="#b5533a" />
          <path d={`M${x - 8} ${top} H${x + w + 8}`} stroke="#8e3f2c" strokeWidth="3" />
          {windows(x, w, top, 4, "#3f6e5a")}
          {/* verandah railings on every floor */}
          {Array.from({ length: Math.floor((GROUND - 80 - top) / 42) }, (_, f) => {
            const y = top + 58 + f * 42;
            return (
              <g key={f}>
                <path d={`M${x} ${y} H${x + w}`} stroke="#6b5a4a" strokeWidth="2" />
                {Array.from({ length: Math.floor(w / 8) }, (_, k) => (
                  <path key={k} d={`M${x + 4 + k * 8} ${y} V${y - 9}`} stroke="#6b5a4a" strokeWidth="1" />
                ))}
              </g>
            );
          })}
          {/* washing line */}
          <path d={`M${x + 8} ${top + 44} Q${x + w / 2} ${top + 52} ${x + w - 8} ${top + 44}`} fill="none" stroke="#6b5a4a" strokeWidth=".8" />
          {[0.2, 0.36, 0.55, 0.72].map((t, k) => (
            <rect
              key={k}
              data-cloth
              x={x + w * t}
              y={top + 47}
              width={k % 2 ? 10 : 14}
              height={k % 2 ? 16 : 12}
              fill={["#c8372d", "#f2c230", "#2e8a7f", "#f6efe3"][(k + i) % 4]}
              style={{ transformBox: "fill-box", transformOrigin: "top" }}
            />
          ))}
        </>
      )}

      {style === "deco" && (
        <>
          <rect x={x + w * 0.25} y={top - 14} width={w * 0.5} height="14" fill={facade} />
          <rect x={x + w * 0.38} y={top - 24} width={w * 0.24} height="10" fill={facade} />
          <path d={`M${x} ${top + 6} H${x + w} M${x} ${top + 10} H${x + w}`} stroke="#00000024" />
          {name && (
            <text x={x + w / 2} y={top + 24} fontSize="12" textAnchor="middle" fill="#6b5a4a" fontFamily="Teko, sans-serif" letterSpacing="2">
              {name}
            </text>
          )}
          {Array.from({ length: Math.floor((GROUND - 90 - top) / 40) }, (_, f) => {
            const y = top + 40 + f * 40;
            return (
              <g key={f}>
                <rect x={x + 10} y={y} width={w - 20} height="18" rx="2" fill="#4b4f57" />
                <rect x={x + 6} y={y - 4} width={w - 12} height="4" fill="#00000030" />
                {Array.from({ length: Math.floor((w - 20) / 26) }, (_, k) => (
                  <path key={k} d={`M${x + 10 + (k + 1) * 26} ${y} V${y + 18}`} stroke={facade} strokeWidth="2" />
                ))}
              </g>
            );
          })}
        </>
      )}

      {style === "plain" && windows(x, w, top, 3)}

      {/* ground floor: shop with an awning and a hand-painted board */}
      {board ? (
        <>
          <rect x={x + 8} y={GROUND - 60} width={w - 16} height="20" fill={i % 2 ? INK : "#f2c230"} />
          <text
            x={x + w / 2}
            y={GROUND - 45}
            fontSize={board.length > 24 ? 11 : 13}
            textAnchor="middle"
            fill={i % 2 ? "#f2c230" : INK}
            fontFamily="Teko, sans-serif"
            letterSpacing="1"
          >
            {board}
          </text>
          {Array.from({ length: Math.ceil((w - 16) / 16) }, (_, k) => (
            <path key={k} d={`M${x + 8 + k * 16} ${GROUND - 40} h16 l-4 10 h-16z`} fill={k % 2 ? "#f6efe3" : "#c8372d"} />
          ))}
          <rect x={x + 14} y={GROUND - 28} width={w - 28} height="28" fill="#3a3530" />
        </>
      ) : (
        <rect x={x + 18} y={GROUND - 34} width={Math.min(40, w - 30)} height="34" fill="#5a4a3c" />
      )}
    </g>
  );
}

function Landmarks() {
  return (
    <g fill="#c9937f" fillOpacity=".55">
      {/* Gateway of India */}
      <path d="M200 300 V214 H330 V300 H292 V250 Q265 214 238 250 V300Z" />
      {[204, 236, 290, 322].map((x) => (
        <g key={x}>
          <rect x={x - 4} y="190" width="12" height="26" />
          <path d={`M${x - 6} 190 Q${x + 2} 176 ${x + 10} 190Z`} />
        </g>
      ))}
      {/* Rajabai Clock Tower */}
      <path d="M1010 300 V170 H1050 V300Z" />
      <path d="M1016 170 V110 H1044 V170Z" />
      <path d="M1022 110 L1030 52 L1038 110Z" />
      <circle cx="1030" cy="134" r="8" fill="#f6dcb5" fillOpacity=".9" />
      {/* Victoria Terminus */}
      <path d="M1140 300 V236 H1320 V300Z" />
      <path d="M1206 236 V200 H1254 V236Z" />
      <path d="M1200 200 Q1230 132 1260 200Z" />
      <path d="M1228 150 V122 M1222 132 H1234" stroke="#c9937f" strokeOpacity=".7" strokeWidth="3" />
      {[1146, 1304].map((x) => (
        <path key={x} d={`M${x} 236 L${x + 6} 210 L${x + 12} 236Z`} />
      ))}
    </g>
  );
}

function ChaiTapri({ onUncle, line, talking, waveKey }) {
  return (
    <g>
      {/* stall */}
      <path d="M392 330 L594 330 L604 344 L382 344Z" fill="#2e8a7f" />
      <path d="M392 330 L402 318 L584 318 L594 330Z" fill="#3fa395" />
      <rect x="398" y="344" width="6" height="88" fill="#6b4a32" />
      <rect x="582" y="344" width="6" height="88" fill="#6b4a32" />
      <rect x="406" y="348" width="174" height="22" fill="#f2c230" />
      <text x="493" y="364" fontSize="15" textAnchor="middle" fill={INK} fontFamily="Teko, sans-serif" letterSpacing="1">
        RAMESH CHAI CENTRE ·
      </text>
      <text x="560" y="365" fontSize="13" textAnchor="middle" fill="#c8372d" fontFamily="Rozha One, serif" lang="hi">
        चाय
      </text>

      {/* Ramesh Uncle behind the counter; click him for a line */}
      <g transform="translate(410 300)" onClick={onUncle} style={{ cursor: "pointer" }}>
        <Uncle size={100} talking={talking} waveKey={waveKey} />
      </g>

      <rect x="402" y="398" width="184" height="34" fill="#8a5a3a" />
      <rect x="402" y="398" width="184" height="5" fill="#6b4a32" />
      {/* kettle on the stove, glasses on the counter */}
      <rect x="520" y="388" width="30" height="10" fill="#3a3530" />
      <path d="M522 388 Q522 368 535 366 Q548 368 548 388Z" fill="#a8a29a" />
      <path d="M548 376 L560 368" stroke="#a8a29a" strokeWidth="3" strokeLinecap="round" />
      {[0, 1, 2].map((k) => (
        <path key={k} data-steam d={`M${532 + k * 6} 362 q-4 -6 0 -12 q4 -6 0 -12`} fill="none" stroke="#f6efe3" strokeOpacity=".8" strokeWidth="1.6" strokeLinecap="round" />
      ))}
      {[470, 482, 494].map((x) => (
        <g key={x}>
          <path d={`M${x} 386 h9 l-1.4 12 h-6.2z`} fill="#ffffff" fillOpacity=".5" stroke="#6b5a4a" strokeWidth=".8" />
          <path d={`M${x + 1} 390 h7 l-1 8 h-5z`} fill="#a0612b" />
        </g>
      ))}

      {/* speech bubble */}
      <foreignObject x="250" y="170" width="230" height="110">
        <div className="flex h-full items-end">
          <p className="rounded-2xl rounded-br-sm border-2 border-[#1e1a17] bg-[#fffaf1] px-3 py-2 text-[13px] leading-snug text-[#1e1a17] shadow-[3px_3px_0_#1e1a17]">
            {line}
          </p>
        </div>
      </foreignObject>
    </g>
  );
}

function Vehicle({ kind, honk }) {
  const [Art, width] = ART[kind];
  return (
    <g data-vehicle style={{ cursor: "pointer" }} onClick={honk}>
      <g data-art>
        <Art />
      </g>
      <g data-honk opacity="0">
        <rect x={width / 2 - 58} y="-34" width="116" height="30" rx="8" fill="#fffaf1" stroke={INK} strokeWidth="2" />
        <text x={width / 2} y="-21" fontSize="12" textAnchor="middle" fill="#c8372d" fontFamily="Rozha One, serif">
          पीं पीं!
        </text>
        <text x={width / 2} y="-9" fontSize="9" textAnchor="middle" fill={INK} fontFamily="Teko, sans-serif" letterSpacing="1">
          HORN OK PLEASE
        </text>
      </g>
    </g>
  );
}

/** A busy old-Bombay street at golden hour. Purely presentational, with a couple of easter eggs. */
export default function BombayStreet({ className }) {
  const root = useRef(null);
  const [lineIdx, setLineIdx] = useState(0);
  const [waveKey, setWaveKey] = useState(1);
  const [line, talking] = useTypewriter(UNCLE_LINES[lineIdx % UNCLE_LINES.length], 26);

  useGSAP(
    () => {
      const q = gsap.utils.selector(root);
      const motion = window.matchMedia(MOTION_OK).matches;
      q("[data-vehicle]").forEach((v, i) => {
        const [kind, lane, start, dur, delay, scale, dir] = TRAFFIC[i];
        const art = v.querySelector("[data-art]");
        if (dir < 0) gsap.set(art, { scaleX: -1, x: ART[kind][1] });
        const y = LANE_Y[lane][kind];
        if (!motion) {
          gsap.set(v, { x: [1050, 820, 260, 120, 640][i], y, scale });
          return;
        }
        const end = dir < 0 ? -320 : 1640;
        gsap.fromTo(v, { x: start, y, scale }, { x: end, duration: dur, delay, ease: "none", repeat: -1 });
        // Spin each wheel about its own hub (GSAP defaults SVG origins to the top-left corner, which made wheels orbit).
        // The art is already mirrored for left-moving traffic, so a clockwise local spin reads correctly both ways.
        gsap.to(v.querySelectorAll("[data-wheel]"), { rotation: 360, transformOrigin: "50% 50%", duration: 0.9, repeat: -1, ease: "none" });
        gsap.to(v.querySelector("[data-chassis]"), { y: -1.2, duration: 0.18 + i * 0.03, yoyo: true, repeat: -1, ease: "sine.inOut" });
      });
      if (!motion) return;
      q("[data-steam]").forEach((s, i) =>
        gsap.fromTo(s, { y: 0, autoAlpha: 0.8 }, { y: -16, autoAlpha: 0, duration: 2.2, delay: i * 0.7, repeat: -1, ease: "sine.out" }),
      );
      gsap.to(q("[data-cloth]"), { skewX: 8, duration: 1.4, yoyo: true, repeat: -1, ease: "sine.inOut", stagger: { each: 0.2, from: "random" } });
      q("[data-crow]").forEach((c, i) => {
        gsap
          .timeline({ repeat: -1, repeatDelay: 3 + i * 1.7, delay: i })
          .to(c, { y: -7, duration: 0.15, ease: "power1.out" })
          .to(c, { y: 0, duration: 0.2, ease: "bounce.out" });
      });
    },
    { scope: root },
  );

  const honk = (e) => {
    const v = e.currentTarget;
    gsap
      .timeline()
      .fromTo(v.querySelector("[data-honk]"), { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: 0.18, ease: "back.out(3)" })
      .to(v.querySelector("[data-honk]"), { opacity: 0, duration: 0.3, delay: 1.1 });
    gsap.fromTo(v.querySelector("[data-chassis]"), { y: 0 }, { y: -6, duration: 0.12, yoyo: true, repeat: 1 });
  };

  return (
    <svg
      ref={root}
      viewBox="0 0 1440 560"
      preserveAspectRatio="xMidYMax slice"
      role="img"
      aria-label="An old Bombay street at golden hour: Art Deco buildings, a chai stall, kaali-peeli taxis, an auto and a red BEST bus"
      className={clsx("block select-none", className)}
    >
      <Landmarks />

      {BUILDINGS.map((b, i) => (
        <Building key={i} b={b} i={i} />
      ))}

      {/* overhead wires with crows */}
      <path d="M-10 214 Q360 246 720 214 Q1080 246 1450 214" fill="none" stroke="#3a3530" strokeWidth="1.2" />
      <path d="M-10 226 Q360 258 720 226 Q1080 258 1450 226" fill="none" stroke="#3a3530" strokeWidth="1" />
      {[[180, 226], [214, 230], [880, 222], [1160, 233]].map(([x, y]) => (
        <path key={x} data-crow d={`M${x} ${y} q-2 -9 5 -10 q3 -4 6 0 l5 1 l-5 2 q1 6 -4 8 l3 4 h-3 l-2 -3z`} fill={INK} />
      ))}

      {/* footpath with black-and-yellow kerb, vintage lamps */}
      <rect x="0" y={GROUND} width="1440" height="16" fill="#b9ab95" />
      {Array.from({ length: 72 }, (_, k) => (
        <rect key={k} x={k * 20} y={GROUND + 12} width="10" height="5" fill={k % 2 ? "#f2c230" : INK} />
      ))}
      {[120, 760, 1340].map((x) => (
        <g key={x}>
          <rect x={x - 2} y="300" width="4" height={GROUND - 300} fill="#3a3530" />
          <path d={`M${x} 304 q14 -4 18 6`} fill="none" stroke="#3a3530" strokeWidth="3" />
          <path d={`M${x + 12} 310 h14 l-3 10 h-8z`} fill="#3a3530" />
          <ellipse cx={x + 19} cy="321" rx="5" ry="2" fill="#f6dcb5" />
        </g>
      ))}

      <ChaiTapri
        line={line}
        talking={talking}
        waveKey={waveKey}
        onUncle={() => {
          setLineIdx((n) => n + 1);
          setWaveKey((k) => k + 1);
        }}
      />

      {/* road */}
      <rect x="0" y={GROUND + 17} width="1440" height="130" fill="#3d3a3a" />
      {Array.from({ length: 30 }, (_, k) => (
        <rect key={k} x={k * 52} y="506" width="26" height="3" fill="#e3d9c7" fillOpacity=".6" />
      ))}

      {TRAFFIC.map(([kind], i) => (
        <Vehicle key={i} kind={kind} honk={honk} />
      ))}
    </svg>
  );
}

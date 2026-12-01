/*
  Old-Bombay vehicles, drawn facing right as SVG groups so a scene can place them with a transform.
  Wheels carry [data-wheel] (rotated by the scene); the body carries [data-chassis] (bobs on bumps).
*/

const INK = "#1e1a17";
const CHROME = "#c9c3b8";

function Wheel({ cx, cy, r }) {
  return (
    <g data-wheel>
      <circle cx={cx} cy={cy} r={r} fill={INK} />
      <circle cx={cx} cy={cy} r={r * 0.55} fill="#8f8a82" />
      <path d={`M${cx - r * 0.5} ${cy} H${cx + r * 0.5} M${cx} ${cy - r * 0.5} V${cy + r * 0.5}`} stroke={INK} strokeWidth="1.6" />
      <circle cx={cx} cy={cy} r={r * 0.18} fill={INK} />
    </g>
  );
}

/** Premier Padmini "kaali-peeli" taxi: yellow roof, black body. 160 × 70. */
export function Taxi({ plate = "MH 01" }) {
  return (
    <g>
      <g data-chassis>
        {/* roof rack */}
        <path d="M54 8 H104 M58 8 V12 M100 8 V12" stroke="#5a554e" strokeWidth="2" />
        {/* yellow cabin */}
        <path d="M34 31 L48 12 Q50 10 54 10 H104 Q108 10 110 12 L128 31Z" fill="#f2c230" />
        <path d="M52 15 H77 V29 H42Z" fill="#a9c1cc" />
        <path d="M81 15 H104 Q106 15 107 17 L117 29 H81Z" fill="#a9c1cc" />
        <path d="M54 16 L60 16 L50 28 L44 28Z" fill="#ffffff" fillOpacity=".45" />
        {/* black body */}
        <path d="M6 33 Q6 30 12 30 H146 Q154 30 155 36 L157 50 Q157 56 150 56 H10 Q4 56 4 50Z" fill={INK} />
        <path d="M80 32 V54" stroke="#3a3530" strokeWidth="1.2" />
        <rect x="88" y="38" width="8" height="2" rx="1" fill={CHROME} />
        <rect x="52" y="38" width="8" height="2" rx="1" fill={CHROME} />
        {/* lights, bumpers, plate */}
        <circle cx="151" cy="39" r="4.5" fill="#fff4cf" stroke={CHROME} strokeWidth="1.5" />
        <rect x="4" y="36" width="5" height="6" rx="1" fill="#c8372d" />
        <rect x="140" y="52" width="20" height="4" rx="2" fill={CHROME} />
        <rect x="0" y="52" width="18" height="4" rx="2" fill={CHROME} />
        <rect x="120" y="44" width="22" height="7" rx="1" fill="#f6efe3" />
        <text x="131" y="49.6" fontSize="5" fontWeight="700" textAnchor="middle" fill={INK} fontFamily="Teko, sans-serif">{plate}</text>
      </g>
      <Wheel cx={36} cy={57} r={11} />
      <Wheel cx={124} cy={57} r={11} />
    </g>
  );
}

/** Mumbai auto-rickshaw: black canopy, yellow body. 120 × 76. */
export function Auto() {
  return (
    <g>
      <g data-chassis>
        <path d="M10 44 Q10 10 46 8 H82 Q94 8 96 22 L100 46Z" fill={INK} />
        <path d="M84 14 Q92 14 94 24 L97 42 H84Z" fill="#a9c1cc" />
        <path d="M18 40 Q20 18 44 16 H76 V40Z" fill="#2c2722" />
        {/* passenger and driver silhouettes */}
        <circle cx="44" cy="26" r="6" fill="#5a4636" />
        <path d="M34 40 Q36 30 44 30 Q52 30 54 40Z" fill="#2f6b66" />
        <circle cx="74" cy="25" r="5.5" fill="#5a4636" />
        <path d="M66 40 Q68 30 74 30 Q80 30 82 40Z" fill="#e3d9c7" />
        <path d="M4 44 H104 Q114 44 116 54 V62 Q116 66 112 66 H8 Q4 66 4 62Z" fill="#f2c230" />
        <path d="M4 52 H116" stroke={INK} strokeWidth="2" />
        <circle cx="112" cy="50" r="3.5" fill="#fff4cf" />
        <path d="M100 46 L108 30" stroke={INK} strokeWidth="3" strokeLinecap="round" />
      </g>
      <Wheel cx={26} cy={66} r={9} />
      <Wheel cx={100} cy={67} r={8} />
    </g>
  );
}

/** BEST red double-decker bus with a cream band and route board. 230 × 122. */
export function BestBus({ route = "123", destination = "MUSEUM" }) {
  return (
    <g>
      <g data-chassis>
        <rect x="4" y="6" width="222" height="96" rx="10" fill="#c8372d" />
        <rect x="4" y="52" width="222" height="7" fill="#f3e6c8" />
        {/* upper deck windows */}
        {Array.from({ length: 7 }, (_, i) => (
          <rect key={`u${i}`} x={14 + i * 28} y="16" width="22" height="26" rx="3" fill="#a9c1cc" />
        ))}
        {/* lower deck windows + door */}
        {Array.from({ length: 5 }, (_, i) => (
          <rect key={`l${i}`} x={14 + i * 28} y="64" width="22" height="22" rx="3" fill="#a9c1cc" />
        ))}
        <rect x="160" y="62" width="22" height="38" rx="2" fill="#2c2722" />
        <rect x="190" y="64" width="28" height="26" rx="3" fill="#a9c1cc" />
        {/* route board */}
        <rect x="186" y="18" width="34" height="14" rx="2" fill={INK} />
        <text x="203" y="28" fontSize="8" textAnchor="middle" fill="#f2c230" fontFamily="Teko, sans-serif">{route}</text>
        <rect x="14" y="44" width="70" height="7" rx="1.5" fill={INK} />
        <text x="49" y="50" fontSize="6" textAnchor="middle" fill="#f2c230" fontFamily="Teko, sans-serif">{destination}</text>
        <text x="120" y="98" fontSize="9" textAnchor="middle" fill="#f3e6c8" fontFamily="Teko, sans-serif" letterSpacing="1">B.E.S.T.</text>
        <circle cx="222" cy="92" r="4" fill="#fff4cf" />
      </g>
      <Wheel cx={52} cy={104} r={13} />
      <Wheel cx={180} cy={104} r={13} />
    </g>
  );
}

/** One coach of a Mumbai local, maroon and cream. 200 × 78. `label` is painted on the side board. */
export function TrainCoach({ label, engine = false, lit = false }) {
  return (
    <g>
      <g data-chassis>
        <path d={engine ? "M2 14 Q2 6 10 6 H184 Q198 6 198 26 V64 H2Z" : "M2 10 Q2 6 6 6 H194 Q198 6 198 10 V64 H2Z"} fill="#7d2a25" />
        <rect x="2" y="16" width="196" height="22" fill="#efe2c4" />
        {Array.from({ length: engine ? 4 : 6 }, (_, i) => (
          <g key={i}>
            <rect x={12 + i * 30} y="19" width="20" height="16" rx="2" fill="#2c2722" />
            <path d={`M${16 + i * 30} 19 V35 M${21 + i * 30} 19 V35 M${26 + i * 30} 19 V35`} stroke="#8f8a82" strokeWidth="1" />
          </g>
        ))}
        {engine ? (
          <>
            <rect x="156" y="18" width="34" height="18" rx="4" fill="#a9c1cc" />
            <circle cx="191" cy="48" r="5" fill={lit ? "#fff4cf" : "#d8cfc0"} />
          </>
        ) : (
          <rect x="186" y="16" width="12" height="44" fill="#2c2722" />
        )}
        <rect x="40" y="42" width="110" height="14" rx="2" fill={INK} />
        <text x="95" y="52.5" fontSize="10" textAnchor="middle" fill="#f2c230" fontFamily="Teko, sans-serif" letterSpacing=".5">
          {label}
        </text>
      </g>
      <Wheel cx={36} cy={68} r={8} />
      <Wheel cx={56} cy={68} r={8} />
      <Wheel cx={144} cy={68} r={8} />
      <Wheel cx={164} cy={68} r={8} />
    </g>
  );
}

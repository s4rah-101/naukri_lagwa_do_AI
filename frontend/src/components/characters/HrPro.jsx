import { useRef } from "react";
import { Brows, Cheeks, Eyes, Head, Mouth, Nose } from "./kit";
import { useCharacterLife, VIEWBOX } from "./life";

const SKIN = "#a86b45";
const SHADE = "#8f5734";
const HAIR = "#2b1d18";
const BLAZER = "#2c3a5c";

/** HR Professional: shoulder-length hair, navy blazer, lanyard badge, tapping a pen on her tablet. */
export default function HrPro({ size = 160, variant = "full", talking = false, gestureKey = 0 }) {
  const root = useRef(null);
  useCharacterLife(root, { talking, gestureKey, gesture: "tap" });

  return (
    <svg ref={root} viewBox={VIEWBOX[variant]} width={size} height={variant === "bust" ? size : size * 1.1} role="img" aria-label="HR Professional" className="overflow-visible">
      <g data-body>
        {/* hair falls behind the shoulders */}
        <path d="M58 70 Q52 130 66 140 L134 140 Q148 130 142 70Z" fill={HAIR} />
        <path d="M38 222 Q42 152 100 136 Q158 152 162 222Z" fill={BLAZER} />
        <path d="M88 140 L100 172 L112 140Z" fill="#f3eee5" />
        <path d="M84 142 L100 200 M116 142 L100 200" stroke="#1e2840" strokeWidth="3" />
        {/* lanyard + ID */}
        <path d="M90 142 L100 176 L110 142" fill="none" stroke="#d9733a" strokeWidth="2" />
        <rect x="93" y="176" width="14" height="18" rx="2" fill="#f7f2e9" />
        <rect x="96" y="180" width="8" height="5" rx="1" fill="#34968c" />

        <Head skin={SKIN} shade={SHADE} ears={false} />
        <path d="M60 86 Q54 34 104 36 Q146 40 140 84 Q128 56 92 54 Q74 60 66 78Z" fill={HAIR} />
        <circle cx="64" cy="92" r="2.2" fill="#d8ae52" />
        <circle cx="136" cy="92" r="2.2" fill="#d8ae52" />

        <Brows color={HAIR} width={3} />
        <Eyes />
        <Nose shade={SHADE} />
        <Cheeks />
        <Mouth y={105} />

        {/* tablet held in the left arm */}
        <path d="M56 160 Q46 180 70 192" fill="none" stroke={BLAZER} strokeWidth="15" strokeLinecap="round" />
        <rect x="58" y="170" width="38" height="28" rx="3" fill="#1e2335" stroke="#cfc7b8" strokeWidth="1.5" transform="rotate(-8 77 184)" />
        <path d="M64 178 h22 M64 184 h16 M64 190 h20" stroke="#4aa89c" strokeWidth="2" strokeLinecap="round" transform="rotate(-8 77 184)" />
        <circle cx="74" cy="194" r="7.5" fill={SKIN} />

        {/* pen hand taps */}
        <g data-gesture data-origin="146 162">
          <path d="M146 162 Q150 182 112 188" fill="none" stroke={BLAZER} strokeWidth="15" strokeLinecap="round" />
          <circle cx="106" cy="187" r="7.5" fill={SKIN} />
          <rect x="94" y="170" width="3" height="20" rx="1.5" fill="#d9733a" transform="rotate(30 96 180)" />
        </g>
      </g>
    </svg>
  );
}

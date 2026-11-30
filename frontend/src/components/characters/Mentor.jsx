import { useRef } from "react";
import { Brows, Eyes, Head, Mouth, Nose } from "./kit";
import { useCharacterLife, VIEWBOX } from "./life";

const SKIN = "#9e6440";
const SHADE = "#84512f";
const HAIR = "#151313";
const HOODIE = "#2f6b66";

/** Senior Mentor: messy hair, stubble, hoodie, headphones round the neck, thumbs up. */
export default function Mentor({ size = 160, variant = "full", talking = false, gestureKey = 0 }) {
  const root = useRef(null);
  useCharacterLife(root, { talking, gestureKey, gesture: "thumbs" });

  return (
    <svg ref={root} viewBox={VIEWBOX[variant]} width={size} height={variant === "bust" ? size : size * 1.1} role="img" aria-label="Senior Mentor" className="overflow-visible">
      <g data-body>
        <path d="M38 222 Q42 152 100 136 Q158 152 162 222Z" fill={HOODIE} />
        <path d="M70 146 Q100 166 130 146 Q122 134 100 134 Q78 134 70 146Z" fill="#245652" />
        <path d="M92 156 v24 M108 156 v24" stroke="#f3eee5" strokeWidth="2" strokeLinecap="round" />
        <path d="M78 196 h44 v14 h-44z" fill="#245652" />

        <Head skin={SKIN} shade={SHADE} />
        {/* headphones resting round the neck */}
        <path d="M70 128 Q100 148 130 128" fill="none" stroke="#1e2335" strokeWidth="5" />
        <rect x="62" y="120" width="12" height="16" rx="5" fill="#d9733a" />
        <rect x="126" y="120" width="12" height="16" rx="5" fill="#d9733a" />
        {/* messy hair */}
        <path d="M60 76 Q54 30 100 30 Q148 30 140 76 Q136 54 124 50 Q118 60 104 52 Q94 62 82 52 Q72 58 66 54Z" fill={HAIR} />
        <path d="M86 30 l6 -8 l4 8 M104 28 l8 -6 l2 9" fill={HAIR} />
        {/* stubble */}
        <path d="M70 100 Q100 132 130 100 Q126 122 100 124 Q74 122 70 100Z" fill={HAIR} fillOpacity=".22" />

        <Brows color={HAIR} width={4} />
        <Eyes />
        <Nose shade={SHADE} />
        <Mouth y={106} />

        <path d="M56 160 Q46 182 60 198" fill="none" stroke={HOODIE} strokeWidth="15" strokeLinecap="round" />
        <circle cx="62" cy="200" r="8" fill={SKIN} />

        {/* thumbs up */}
        <g data-gesture data-origin="148 160">
          <path d="M146 162 Q166 150 166 128" fill="none" stroke={HOODIE} strokeWidth="15" strokeLinecap="round" />
          <rect x="157" y="112" width="18" height="16" rx="5" fill={SKIN} />
          <rect x="162" y="98" width="7" height="18" rx="3.5" fill={SKIN} />
        </g>
      </g>
    </svg>
  );
}

import { useRef } from "react";
import { Brows, Eyes, Head, Mouth, Nose } from "./kit";
import { useCharacterLife, VIEWBOX } from "./life";

const SKIN = "#b5774b";
const SHADE = "#9c6239";
const HAIR = "#1d1716";

/** Sharma Ji's son: neat side parting, shirt and tie, insufferably smug. The benchmark. */
export default function SharmaSon({ size = 160, variant = "full", talking = false, gestureKey = 0 }) {
  const root = useRef(null);
  useCharacterLife(root, { talking, gestureKey, gesture: "wave" });

  return (
    <svg ref={root} viewBox={VIEWBOX[variant]} width={size} height={variant === "bust" ? size : size * 1.1} role="img" aria-label="Sharma Ji's son" className="overflow-visible">
      <g data-body>
        <path d="M38 222 Q42 152 100 136 Q158 152 162 222Z" fill="#e4ddd0" />
        <path d="M94 140 L100 150 L106 140Z" fill="#c85640" />
        <path d="M96 150 L100 204 L104 150Z" fill="#c85640" />

        <Head skin={SKIN} shade={SHADE} />
        {/* neat side parting */}
        <path d="M60 80 Q54 34 102 32 Q146 34 140 80 Q136 54 112 48 L84 46 Q66 54 60 80Z" fill={HAIR} />
        <path d="M84 46 Q90 40 112 42" stroke="#3a302d" strokeWidth="1.5" fill="none" />

        <Brows color={HAIR} raised={3} width={3.5} />
        <Eyes />
        <Nose shade={SHADE} />
        <Mouth y={106} />

        <g data-gesture data-origin="150 160">
          <path d="M146 162 Q164 140 170 118" fill="none" stroke="#e4ddd0" strokeWidth="15" strokeLinecap="round" />
          <ellipse cx="172" cy="108" rx="9" ry="10" fill={SKIN} />
        </g>
        <path d="M56 160 Q46 182 60 198" fill="none" stroke="#e4ddd0" strokeWidth="15" strokeLinecap="round" />
        <circle cx="62" cy="200" r="8" fill={SKIN} />
      </g>
    </svg>
  );
}

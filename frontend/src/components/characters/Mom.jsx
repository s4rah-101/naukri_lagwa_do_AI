import { useRef } from "react";
import { Brows, Cheeks, Eyes, Head, Mouth, Nose } from "./kit";
import { useCharacterLife, VIEWBOX } from "./life";

const SKIN = "#c68a5e";
const SHADE = "#a96f45";
const HAIR = "#1d1716";
const SAREE = "#b4532a";
const BORDER = "#d8ae52";

/** Mom Mode: hair in a bun, bindi, saree with a gold border, and the dreaded belan (rolling pin). */
export default function Mom({ size = 160, variant = "full", talking = false, gestureKey = 0 }) {
  const root = useRef(null);
  useCharacterLife(root, { talking, gestureKey, gesture: "wag" });

  return (
    <svg ref={root} viewBox={VIEWBOX[variant]} width={size} height={variant === "bust" ? size : size * 1.1} role="img" aria-label="Mom" className="overflow-visible">
      <g data-body>
        {/* blouse + saree with pallu over the left shoulder */}
        <path d="M38 222 Q42 152 100 136 Q158 152 162 222Z" fill="#7a2f22" />
        <path d="M52 222 Q60 170 108 140 L150 160 Q140 190 132 222Z" fill={SAREE} />
        <path d="M108 140 L150 160" stroke={BORDER} strokeWidth="5" />
        <path d="M60 222 Q66 182 112 150" fill="none" stroke={BORDER} strokeWidth="3" strokeDasharray="2 3" />

        <circle cx="100" cy="36" r="17" fill={HAIR} />
        <Head skin={SKIN} shade={SHADE} />
        {/* middle-parted hair framing the face */}
        <path d="M62 84 Q56 40 100 34 Q144 40 138 84 Q132 58 104 50 L100 46 L96 50 Q68 58 62 84Z" fill={HAIR} />
        <circle cx="100" cy="62" r="2.6" fill="#c85640" />
        <circle cx="62" cy="94" r="3" fill={BORDER} />
        <circle cx="138" cy="94" r="3" fill={BORDER} />

        <Brows color={HAIR} raised={4} width={3} />
        <Eyes />
        <Nose shade={SHADE} />
        <Cheeks />
        <Mouth y={106} smile={false} />

        {/* left hand on hip */}
        <path d="M58 158 Q40 176 62 192" fill="none" stroke="#7a2f22" strokeWidth="15" strokeLinecap="round" />

        {/* right arm raised with the belan, wags on gesture */}
        <g data-gesture data-origin="148 160">
          <path d="M146 162 Q166 142 168 118" fill="none" stroke="#7a2f22" strokeWidth="15" strokeLinecap="round" />
          <circle cx="168" cy="110" r="9" fill={SKIN} />
          <rect x="140" y="104" width="58" height="8" rx="4" fill="#c4963a" transform="rotate(-20 168 108)" />
          <rect x="132" y="104" width="10" height="8" rx="3" fill="#8a6427" transform="rotate(-20 168 108)" />
          <rect x="194" y="104" width="10" height="8" rx="3" fill="#8a6427" transform="rotate(-20 168 108)" />
        </g>
      </g>
    </svg>
  );
}

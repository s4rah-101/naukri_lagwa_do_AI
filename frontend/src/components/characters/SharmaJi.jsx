import { useRef } from "react";
import { Brows, Eyes, Head, Mouth, Nose } from "./kit";
import { useCharacterLife, VIEWBOX } from "./life";

const SKIN = "#b97a50";
const SHADE = "#9c6239";
const WHITE = "#ece8e1";
const VEST = "#7a5a3c";

/** Sharma Ji: rectangular specs, sweater vest, smug eyebrows, phone held up to show his son's salary. */
export default function SharmaJi({ size = 160, variant = "full", talking = false, gestureKey = 0 }) {
  const root = useRef(null);
  useCharacterLife(root, { talking, gestureKey, gesture: "show" });

  return (
    <svg ref={root} viewBox={VIEWBOX[variant]} width={size} height={variant === "bust" ? size : size * 1.1} role="img" aria-label="Sharma Ji" className="overflow-visible">
      <g data-body>
        <path d="M38 222 Q42 152 100 136 Q158 152 162 222Z" fill="#e9e1d1" />
        {/* knitted sweater vest */}
        <path d="M50 222 Q54 160 86 144 L100 176 L114 144 Q146 160 150 222Z" fill={VEST} />
        {[0, 1, 2, 3].map((r) => (
          <path key={r} d={`M58 ${182 + r * 10} H142`} stroke="#5f442c" strokeOpacity=".5" strokeDasharray="3 3" />
        ))}

        <Head skin={SKIN} shade={SHADE} />
        <ellipse cx="90" cy="45" rx="12" ry="5" fill="#ffffff" fillOpacity=".15" />
        <path d="M62 88 Q56 60 72 52 Q66 70 72 84Z" fill={WHITE} />
        <path d="M138 88 Q144 60 128 52 Q134 70 128 84Z" fill={WHITE} />

        <Brows color={WHITE} raised={6} width={4.5} />
        <Eyes />
        {/* thick rectangular spectacles */}
        <g fill="#ffffff" fillOpacity=".08" stroke="#3b2a1c" strokeWidth="3.2">
          <rect x="71" y="70" width="26" height="18" rx="4" />
          <rect x="103" y="70" width="26" height="18" rx="4" />
        </g>
        <path d="M97 77 h6 M71 76 L63 79 M129 76 L137 79" stroke="#3b2a1c" strokeWidth="2.6" strokeLinecap="round" />
        <Nose shade={SHADE} />
        {/* neat white mustache and a self-satisfied smile */}
        <path d="M84 104 Q100 97 116 104 Q100 106 84 104Z" fill={WHITE} />
        <Mouth y={108} />

        <path d="M56 160 Q46 182 60 198" fill="none" stroke="#e9e1d1" strokeWidth="15" strokeLinecap="round" />
        <circle cx="62" cy="200" r="8" fill={SKIN} />

        {/* phone held up: "my son, 40 LPA" */}
        <g data-gesture data-origin="148 160">
          <path d="M146 162 Q166 148 168 124" fill="none" stroke="#e9e1d1" strokeWidth="15" strokeLinecap="round" />
          <rect x="156" y="86" width="26" height="42" rx="4" fill="#1e2335" stroke="#46454a" strokeWidth="1.5" />
          <rect x="159" y="90" width="20" height="30" rx="2" fill="#34968c" />
          <circle cx="169" cy="100" r="5" fill="#f3eee5" />
          <text x="169" y="115" fontSize="5.5" fontWeight="700" textAnchor="middle" fill="#f7f2e9">40 LPA</text>
          <circle cx="166" cy="124" r="8.5" fill={SKIN} />
        </g>
      </g>
    </svg>
  );
}

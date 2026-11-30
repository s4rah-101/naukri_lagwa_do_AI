// Shared face and body parts; see life.js for the animation hook and conventions.

export function Head({ skin, shade, ears = true }) {
  return (
    <>
      <rect x="89" y="112" width="22" height="24" rx="6" fill={shade} />
      {ears && <circle cx="62" cy="82" r="8" fill={shade} />}
      {ears && <circle cx="138" cy="82" r="8" fill={shade} />}
      <ellipse cx="100" cy="78" rx="38" ry="44" fill={skin} />
    </>
  );
}

export function Eyes({ y = 79, gap = 16, color = "#211c1a" }) {
  return (
    <>
      <ellipse data-eye cx={100 - gap} cy={y} rx="3.2" ry="3.8" fill={color} />
      <ellipse data-eye cx={100 + gap} cy={y} rx="3.2" ry="3.8" fill={color} />
    </>
  );
}

export function Brows({ color, y = 64, raised = 0, width = 4 }) {
  return (
    <>
      <path d={`M72 ${y} q12 ${-7 - raised} 23 -1`} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" />
      <path d={`M105 ${y - 1} q11 -6 23 1`} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" />
    </>
  );
}

export function Nose({ shade }) {
  return <path d="M100 84 Q95 96 98 99 Q102 100 105 97" fill="none" stroke={shade} strokeWidth="2.5" strokeLinecap="round" />;
}

export function Mouth({ y = 108, smile = true, color = "#5a2a22" }) {
  return smile ? (
    <path data-mouth d={`M90 ${y} Q100 ${y + 9} 110 ${y} Q100 ${y + 4} 90 ${y}Z`} fill={color} />
  ) : (
    <ellipse data-mouth cx="100" cy={y + 2} rx="6" ry="2.2" fill={color} />
  );
}

export function Cheeks({ color = "#e58d50" }) {
  return (
    <>
      <ellipse cx="74" cy="96" rx="6" ry="3.5" fill={color} fillOpacity=".25" />
      <ellipse cx="126" cy="96" rx="6" ry="3.5" fill={color} fillOpacity=".25" />
    </>
  );
}

export function Arm({ d, color, width = 16 }) {
  return <path d={d} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" />;
}

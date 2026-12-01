/** Two counter-weighted arcs in BEST red and taxi yellow. Same API as before. */
export default function Spinner({ size = 20, className = "" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      role="img"
      aria-label="Loading"
      className={`shrink-0 animate-spin ${className}`}
      style={{ animationDuration: "0.9s" }}
    >
      <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeOpacity=".15" strokeWidth="2.5" />
      <path d="M12 3a9 9 0 0 1 9 9" fill="none" stroke="#c8372d" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M12 21a9 9 0 0 1-9-9" fill="none" stroke="#f2c230" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

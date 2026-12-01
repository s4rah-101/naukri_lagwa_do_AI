import { Link } from "react-router-dom";

/** Cutting chai in a glass, on a kaali-peeli taxi tile. */
function ChaiMark() {
  return (
    <svg viewBox="0 0 40 40" width="40" height="40" aria-hidden="true">
      <rect width="40" height="40" rx="10" fill="#f2c230" />
      <rect y="31" width="40" height="9" fill="#1e1a17" />
      {Array.from({ length: 10 }, (_, i) => (
        <rect key={i} x={i * 4} y={i % 2 ? 31 : 35.5} width="4" height="4.5" fill="#f2c230" />
      ))}
      <rect y="31" width="40" height="9" rx="0" fill="none" />
      <path d="M13 11 h14 l-2 18 h-10z" fill="#fff8ec" fillOpacity=".55" stroke="#1e1a17" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M14 16 h12 l-1.4 12.2 h-9.2z" fill="#a0612b" />
      <path d="M17 8 q-2 -2.5 0 -5 M23 8 q2 -2.5 0 -5" fill="none" stroke="#1e1a17" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

export default function Logo({ compact = false, to = "/" }) {
  return (
    <Link to={to} className="group flex items-center gap-3">
      <div className="shrink-0 overflow-hidden rounded-[10px] shadow-md shadow-black/30 transition-transform duration-500 group-hover:-rotate-6">
        <ChaiMark />
      </div>

      {!compact && (
        <div className="leading-tight">
          <p className="whitespace-nowrap font-desi text-xl tracking-tight text-white">
            Naukri <span className="text-orange-400">Lagwa Do</span>
          </p>
          <p className="text-xs text-zinc-400">
            AI career guide ·{" "}
            <span lang="hi" className="font-deva text-gold">
              नौकरी
            </span>
          </p>
        </div>
      )}
    </Link>
  );
}

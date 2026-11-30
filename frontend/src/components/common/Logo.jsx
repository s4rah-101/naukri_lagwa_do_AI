import { Link } from "react-router-dom";

/** Lotus mark: five petals in turmeric line-work around a terracotta bud. */
function LotusMark() {
  return (
    <svg viewBox="0 0 40 40" width="30" height="30" aria-hidden="true">
      <g fill="none" stroke="#d8ae52" strokeWidth="1.6" strokeLinejoin="round">
        <path d="M20 8 C25 14 25 22 20 28 C15 22 15 14 20 8Z" fill="#d9733a" stroke="#e58d50" />
        <path d="M20 28 C14 26 10 20 10 13 C15 15 18 20 20 28Z" />
        <path d="M20 28 C26 26 30 20 30 13 C25 15 22 20 20 28Z" />
        <path d="M20 28 C12 29 6 26 3 20 C9 19 15 22 20 28Z" />
        <path d="M20 28 C28 29 34 26 37 20 C31 19 25 22 20 28Z" />
      </g>
      <path d="M8 32 H32" stroke="#4fb0a5" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export default function Logo({ compact = false, to = "/" }) {
  return (
    <Link to={to} className="group flex items-center gap-3">
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-surface-2 ring-1 ring-gold/35 transition-transform duration-500 group-hover:rotate-6">
        <LotusMark />
      </div>

      {!compact && (
        <div className="leading-tight">
          <p className="whitespace-nowrap text-lg font-semibold tracking-tight text-white">
            Naukri <span className="text-orange-400">Lagwa Do</span>
          </p>
          <p className="text-xs text-zinc-400">
            AI career guide · <span lang="hi" className="font-deva text-gold">नौकरी</span>
          </p>
        </div>
      )}
    </Link>
  );
}

import { motion } from "framer-motion";

const LABELS = {
  sections: "Sections",
  keywords: "Keywords",
  impact: "Impact / metrics",
  action_verbs: "Action verbs",
  contact: "Contact & links",
  formatting: "Formatting",
  clarity: "Clarity",
};

/** ATS score breakdown, single series. Plain HTML bars so a 0 still shows its track + label. */
export default function ATSChart({ breakdown }) {
  return (
    <ul className="space-y-3">
      {Object.entries(breakdown).map(([k, v], i) => {
        const pct = Math.round((100 * v.score) / v.max);
        return (
          <li key={k} className="group relative grid grid-cols-[120px_1fr_48px] items-center gap-3 text-sm">
            <span className="text-right text-zinc-400">{LABELS[k] ?? k}</span>
            <div className="h-5 rounded bg-surface-2">
              <motion.div
                className="h-full rounded bg-orange-500"
                initial={{ width: 0 }}
                animate={{ width: `${pct}%` }}
                transition={{ duration: 0.8, delay: i * 0.05 }}
              />
            </div>
            <span className="font-medium text-zinc-200">
              {v.score}/{v.max}
            </span>
            <span className="pointer-events-none absolute left-1/2 -top-8 z-10 hidden rounded-lg border border-white/10 bg-base-2 px-2 py-1 text-xs text-zinc-200 shadow-xl group-hover:block">
              {LABELS[k] ?? k}: {pct}% of max
            </span>
          </li>
        );
      })}
    </ul>
  );
}

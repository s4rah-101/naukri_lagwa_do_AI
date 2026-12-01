import clsx from "clsx";
import { AnimatePresence, motion } from "framer-motion";
import { MessageCircle } from "lucide-react";
import { useState } from "react";
import { PERSONAS } from "../../constants/app";
import { CHARACTERS, INTROS } from "./cast";
import Talker from "./Talker";

/** Pick who reviews your resume. Cards wave on hover; the chosen character steps onto a stage and introduces themselves. */
export default function PersonaPicker({ value, onChange }) {
  const [hoverKeys, setHoverKeys] = useState({});
  const [line, setLine] = useState(0);
  const current = PERSONAS.find((p) => p.id === value) ?? PERSONAS[0];
  const intros = INTROS[current.id];

  return (
    <div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" role="radiogroup" aria-label="Feedback persona">
        {PERSONAS.map((p) => {
          const Character = CHARACTERS[p.id];
          const active = value === p.id;
          return (
            <motion.button
              key={p.id}
              type="button"
              role="radio"
              aria-checked={active}
              whileHover={{ y: -4 }}
              whileTap={{ scale: 0.95 }}
              onMouseEnter={() => setHoverKeys((k) => ({ ...k, [p.id]: (k[p.id] ?? 0) + 1 }))}
              onClick={() => {
                onChange(p.id);
                setLine(0);
              }}
              className={clsx(
                "group relative overflow-hidden rounded-2xl border p-3 text-left transition-colors",
                active ? "border-gold/60 bg-linear-to-br from-orange-500/15 to-purple-500/10 shadow-lg shadow-orange-500/10" : "border-white/10 bg-white/[0.03] hover:border-gold/30",
              )}
            >
              <div className={clsx("mx-auto mb-2 h-16 w-16 overflow-hidden rounded-full ring-2 transition", active ? "bg-surface-2 ring-gold/60" : "bg-base-2 ring-white/10")}>
                <Character variant="bust" size={64} gestureKey={hoverKeys[p.id] ?? 0} />
              </div>
              <span className="block text-center text-sm font-semibold text-white">
                {p.name}{" "}
                <span lang="hi" className="font-deva text-xs font-normal text-gold/80">
                  {p.hi}
                </span>
              </span>
              <span className="mt-0.5 block text-center text-xs leading-snug text-zinc-400">{p.tagline}</span>
              <span className="mt-2 block rounded-lg border border-gold/20 bg-gold/10 px-2 py-1 text-center text-[11px] font-medium leading-snug text-zinc-200">
                {p.test.icon} {p.test.name}
              </span>
              {active && <motion.span layoutId="persona-check" className="absolute right-2 top-2 h-2.5 w-2.5 rounded-full bg-orange-400 ring-4 ring-orange-400/20" />}
            </motion.button>
          );
        })}
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={current.id}
          initial={{ opacity: 0, y: 16, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ type: "spring", stiffness: 300, damping: 26 }}
          className="mt-4 rounded-2xl border border-gold/15 bg-black/20 px-3 pt-3"
        >
          <p className="px-1 pb-2 text-xs text-zinc-400">
            <span className="font-semibold text-zinc-200">
              {current.test.icon} {current.test.name}:
            </span>{" "}
            {current.test.what} Every character runs a different test and puts different fixes first.
          </p>
          <Talker persona={current.id} name={current.name} text={intros[line % intros.length]} size={110} gestureKey={1}>
            <button
              type="button"
              onClick={() => setLine((l) => l + 1)}
              className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-orange-300 hover:text-orange-200"
            >
              <MessageCircle size={13} /> Say something else
            </button>
          </Talker>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

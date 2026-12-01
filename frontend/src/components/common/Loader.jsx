import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2 } from "lucide-react";
import { useEffect, useState } from "react";
import { LOADING_LINES } from "../../constants/app";
import Sunburst from "../bombay/Sunburst";
import Uncle from "../desi/Uncle";
import Spinner from "../ui/Spinner";

/** Full-screen loader: rotating one-liners + the agent steps "ticking" through. */
export default function Loader({ open, lines = LOADING_LINES, steps = [], title = "The AI agents are on it…" }) {
  const [i, setI] = useState(0);
  const [done, setDone] = useState(0);

  useEffect(() => {
    if (!open) return;
    setI(0);
    setDone(0);
    const a = setInterval(() => setI((x) => (x + 1) % lines.length), 2200);
    const b = setInterval(() => setDone((d) => Math.min(d + 1, Math.max(steps.length - 1, 0))), 1600);
    return () => {
      clearInterval(a);
      clearInterval(b);
    };
  }, [open, lines.length, steps.length]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-70 flex items-center justify-center overflow-hidden bg-black/90 p-6 backdrop-blur-md"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          role="status"
          aria-live="polite"
        >
          <div className="jaali pointer-events-none absolute inset-0 opacity-[0.05]" />
          <div className="relative w-full max-w-md text-center">
            <div className="relative mx-auto mb-4 flex h-44 w-44 items-end justify-center">
              <Sunburst size={176} speed={3} className="absolute inset-0 opacity-60" />
              <Uncle size={140} talking className="relative" />
            </div>
            <h2 className="font-desi text-3xl font-bold text-white">{title}</h2>
            <div className="mt-3 h-14">
              <AnimatePresence mode="wait">
                <motion.p
                  key={i}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  className="text-zinc-400"
                >
                  {lines[i]}
                </motion.p>
              </AnimatePresence>
            </div>
            {steps.length > 0 && (
              <ul className="mt-4 space-y-2 text-left">
                {steps.map((s, idx) => (
                  <li
                    key={s}
                    className={`flex items-center gap-3 rounded-xl border px-4 py-2.5 text-sm transition ${
                      idx < done
                        ? "border-green-500/25 bg-green-500/10 text-green-300"
                        : idx === done
                          ? "border-gold/40 bg-linear-to-r from-orange-500/15 to-purple-500/10 text-orange-100 shadow-lg shadow-orange-500/10"
                          : "border-gold/10 text-zinc-500"
                    }`}
                  >
                    {idx < done ? <CheckCircle2 size={16} /> : idx === done ? <Spinner size={16} /> : <span className="h-4 w-4 rotate-45 rounded-sm border border-gold/40" />}
                    {s}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

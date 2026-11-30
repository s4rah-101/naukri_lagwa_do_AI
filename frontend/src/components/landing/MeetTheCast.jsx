import clsx from "clsx";
import { AnimatePresence, motion } from "framer-motion";
import { useRef, useState } from "react";
import HrPro from "../characters/HrPro";
import Mentor from "../characters/Mentor";
import Mom from "../characters/Mom";
import SharmaJi from "../characters/SharmaJi";
import Uncle from "../desi/Uncle";
import { gsap, useMotion } from "../desi/gsap";

const CAST = [
  { id: "uncle", C: Uncle, name: "Ramesh Uncle", role: "Your guide", hi: "अंकल", line: "Thirty years in hiring. I'll walk you through every page." },
  { id: "hr", C: HrPro, name: "HR Professional", role: "Polite, precise", hi: "दीदी", line: "Seven seconds. That's how long a recruiter gives your resume." },
  { id: "mom", C: Mom, name: "Mom Mode", role: "Loving, dramatic", hi: "माँ", line: "Only two numbers in the whole resume? I'm telling your father." },
  { id: "sharma", C: SharmaJi, name: "Sharma Ji", role: "Compares you to his son", hi: "शर्मा जी", line: "My son is at Google. 40 LPA. Just saying." },
  { id: "mentor", C: Mentor, name: "Senior Mentor", role: "Relaxed insider", hi: "भैया", line: "Put a number in every bullet. Trust me, it works." },
];

/** The reviewers stand on a little stage; hover or tap one to hear their catchphrase. */
export default function MeetTheCast() {
  const root = useRef(null);
  const [active, setActive] = useState(null);
  const [keys, setKeys] = useState({});

  const poke = (id) => {
    setActive(id);
    setKeys((k) => ({ ...k, [id]: (k[id] ?? 0) + 1 }));
  };

  useMotion(() => {
    gsap.from(root.current.querySelectorAll("[data-actor]"), {
      y: 80,
      autoAlpha: 0,
      duration: 0.8,
      ease: "back.out(1.6)",
      stagger: 0.12,
      scrollTrigger: { trigger: root.current, start: "top 75%" },
    });
  }, []);

  return (
    <section ref={root} className="relative py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-8">
        <p className="text-center text-sm font-semibold uppercase tracking-widest text-orange-400">Meet the cast</p>
        <h2 className="mt-3 text-center font-desi text-4xl text-white sm:text-5xl">Pick who reviews your resume</h2>
        <div className="ornament mx-auto mt-4 max-w-xs" />
        <p className="mx-auto mt-4 max-w-xl text-center text-zinc-400">Same honest analysis underneath, four very different ways of telling you. Hover or tap to say hello.</p>

        <div className="relative mt-14">
          {/* stage floor */}
          <div className="absolute inset-x-0 bottom-0 h-16 rounded-[50%] bg-linear-to-b from-orange-500/10 to-transparent blur-sm" />
          <div className="absolute inset-x-6 bottom-6 h-px bg-linear-to-r from-transparent via-gold/40 to-transparent" />

          <div className="relative grid grid-cols-2 items-end gap-x-2 gap-y-10 sm:grid-cols-3 lg:grid-cols-5">
            {CAST.map(({ id, C, name, role, hi, line }) => (
              <div key={id} data-actor className="relative flex flex-col items-center">
                <AnimatePresence>
                  {active === id && (
                    <motion.div
                      initial={{ opacity: 0, y: 10, scale: 0.9 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 6, scale: 0.95 }}
                      className="absolute -top-20 z-10 w-48 rounded-2xl rounded-b-sm border border-gold/25 bg-surface/95 px-3 py-2 text-center text-xs text-zinc-100 shadow-xl"
                    >
                      “{line}”
                    </motion.div>
                  )}
                </AnimatePresence>
                <button
                  type="button"
                  onMouseEnter={() => poke(id)}
                  onFocus={() => poke(id)}
                  onClick={() => poke(id)}
                  aria-label={`${name}: ${line}`}
                  className={clsx("rounded-3xl transition-transform duration-300", active === id ? "scale-105" : "hover:scale-105")}
                >
                  {id === "uncle" ? <C size={140} waveKey={keys[id] ?? 0} talking={active === id} /> : <C size={140} gestureKey={keys[id] ?? 0} talking={active === id} />}
                </button>
                <p className="mt-2 text-sm font-semibold text-white">
                  {name}{" "}
                  <span lang="hi" className="font-deva text-xs font-normal text-gold/80">
                    {hi}
                  </span>
                </p>
                <p className="text-xs text-zinc-500">{role}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

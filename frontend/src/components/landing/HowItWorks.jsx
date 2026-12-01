import { useRef } from "react";
import Sunburst from "../bombay/Sunburst";
import { gsap, useMotion } from "../desi/gsap";

const STEPS = [
  { emoji: "📄", title: "Resume Parser", desc: "PDF/DOCX → text → sections, skills, contact (regex + Gemini extraction)" },
  { emoji: "🧮", title: "ATS Scorer", desc: "7 transparent rules: keywords, impact, verbs, sections, contact, format, clarity" },
  { emoji: "📚", title: "Knowledge Retriever", desc: "RAG over ATS rules, Indian job-market notes, interview playbook (ChromaDB + MiniLM)" },
];
const PARALLEL = [
  { emoji: "🧑‍🏫", title: "ATS Coach", desc: "Persona feedback + bullet rewrites" },
  { emoji: "🎤", title: "Interview Coach", desc: "Personalised Qs + adaptive mock interview" },
  { emoji: "🗺️", title: "Career Strategist", desc: "Skill gaps → 6-month roadmap" },
  { emoji: "🛠️", title: "Project Recommender", desc: "ReAct agent with tools → projects that close gaps" },
];
const FINISH = [
  { emoji: "🔍", title: "Quality Reviewer ⟲ Reviser", desc: "Critic catches fabricated quotes & redundant advice, loops back once to fix" },
  { emoji: "🧩", title: "Synthesizer", desc: "Merges everything into one prioritised action plan" },
];

function Node({ s }) {
  return (
    <div data-node className="desi-card rounded-2xl border bg-surface/80 p-5 backdrop-blur-sm">
      <span className="text-3xl">{s.emoji}</span>
      <p className="mt-2 font-semibold text-white">{s.title}</p>
      <p className="mt-1 text-sm text-zinc-400">{s.desc}</p>
    </div>
  );
}

/** A strand of diya lights that "switches on" as it scrolls into view. */
function Lights({ label }) {
  return (
    <div data-lights className="my-6 flex items-center gap-3 text-xs uppercase tracking-widest text-zinc-500">
      <div className="relative h-4 flex-1">
        <span data-wire className="absolute inset-x-0 top-1/2 h-px origin-right bg-linear-to-r from-transparent to-gold/60" />
        <div className="absolute inset-0 flex items-center justify-around">
          {Array.from({ length: 7 }, (_, i) => (
            <span key={i} data-bulb className="h-2 w-2 rounded-full bg-yellow-300 shadow-[0_0_10px_2px_rgba(255,210,77,.7)]" />
          ))}
        </div>
      </div>
      <span className="font-desi normal-case tracking-normal text-orange-300">{label}</span>
      <div className="relative h-4 flex-1">
        <span data-wire className="absolute inset-x-0 top-1/2 h-px origin-left bg-linear-to-l from-transparent to-gold/60" />
        <div className="absolute inset-0 flex items-center justify-around">
          {Array.from({ length: 7 }, (_, i) => (
            <span key={i} data-bulb className="h-2 w-2 rounded-full bg-orange-400 shadow-[0_0_10px_2px_rgba(255,122,13,.7)]" />
          ))}
        </div>
      </div>
    </div>
  );
}

export default function HowItWorks() {
  const root = useRef(null);

  useMotion(() => {
    const q = gsap.utils.selector(root);
    gsap.from(q("[data-node]"), {
      y: 50,
      rotationX: -25,
      autoAlpha: 0,
      transformPerspective: 900,
      duration: 0.8,
      ease: "power3.out",
      stagger: 0.12,
      scrollTrigger: { trigger: root.current, start: "top 70%" },
    });
    q("[data-lights]").forEach((row) => {
      const tl = gsap.timeline({ scrollTrigger: { trigger: row, start: "top 80%" } });
      tl.from(row.querySelectorAll("[data-wire]"), { scaleX: 0, duration: 0.6, ease: "power2.out" }).from(
        row.querySelectorAll("[data-bulb]"),
        { scale: 0, autoAlpha: 0, duration: 0.25, stagger: { each: 0.05, from: "center" }, ease: "back.out(3)" },
        "<0.2",
      );
      // then twinkle forever, like a Diwali light string
      tl.to(row.querySelectorAll("[data-bulb]"), { opacity: 0.35, duration: 0.6, ease: "sine.inOut", stagger: { each: 0.15, repeat: -1, yoyo: true } });
    });
  }, []);

  return (
    <section ref={root} id="how" className="relative overflow-hidden bg-linear-to-b from-transparent via-base-2/70 to-transparent py-24">
      <Sunburst size={700} className="absolute -right-60 top-10 opacity-[0.08]" />
      <div className="absolute left-1/2 top-0 h-[400px] w-[700px] -translate-x-1/2 rounded-full bg-orange-500/10 blur-[120px]" />
      <div className="relative mx-auto max-w-6xl px-4 sm:px-8">
        <p className="text-center text-sm font-semibold uppercase tracking-widest text-orange-400">Agentic AI, LangGraph style</p>
        <h2 className="mt-3 text-center font-desi text-4xl text-white sm:text-5xl">Nine agents, one goal: your next job</h2>
        <div className="ornament mx-auto mt-4 max-w-xs" />
        <p className="mx-auto mt-4 max-w-2xl text-center text-zinc-400">
          Score is rules-based so it's fair and reproducible. The LLM does what LLMs are good at: explaining, rewriting and coaching, grounded by
          RAG, then checked by a critic before you see it.
        </p>

        <div className="mt-14 grid gap-4 md:grid-cols-3">
          {STEPS.map((s) => (
            <Node key={s.title} s={s} />
          ))}
        </div>
        <Lights label="fan-out: parallel agents" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PARALLEL.map((s) => (
            <Node key={s.title} s={s} />
          ))}
        </div>
        <Lights label="join → review → synthesize" />
        <div className="grid gap-4 md:grid-cols-2">
          {FINISH.map((s) => (
            <Node key={s.title} s={s} />
          ))}
        </div>
        <p className="mt-8 text-center text-sm text-zinc-500">
          No API key? No problem. Every agent has a deterministic fallback, so the app always works.
        </p>
      </div>
    </section>
  );
}

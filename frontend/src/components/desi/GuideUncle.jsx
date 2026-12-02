import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { MOTION_OK } from "./gsap";
import Uncle from "./Uncle";

const CLOSED_KEY = "nld_guide_closed";

// poke him five times in a row and he has something to say
const EASTER_EGGS = [
  "अरे! Okay, okay, I'm awake. Secret: recruiters search for exact keywords, so copy the job description's wording.",
  "Still poking? In my day we printed resumes on paper and prayed. You have AI. Use it.",
  "Fine, one more secret: the first three lines of your resume matter more than the last three pages.",
];

// Pages can tell the guide where the user is inside them:
//   window.dispatchEvent(new CustomEvent("guide:context", { detail: { tab: "projects", score: 72 } }))
const REPORT_TABS = {
  plan: "Start with action #1. Small resume fixes pay off fastest; the bigger projects come after.",
  ats: "Each bar is one ATS rule. Fix the shortest bars first, they cost the most points.",
  fixes: "Copy the rewritten lines, but replace every [X] with your real numbers. Never invent them.",
  ideal: "This is your resume after every fix. Fill each [blank] with real details, then upload it again to see your new score.",
  projects: "Build one of these properly, deployed with a good README, rather than three half-done ones.",
  roadmap: "Two focused hours a day for six months beats a weekend of cramming. Tick off one milestone at a time.",
  prep: "Read the 'why it's asked' line. Interviewers test the thinking behind the answer, not the answer itself.",
  mock: "Answer out loud, as if I'm sitting across the table. Short, structured answers win.",
  agents: "This is the AI team that worked on your resume, step by step, and the notes they relied on.",
};

function tipsFor(pathname, ctx) {
  if (pathname.startsWith("/candidate/analysis")) {
    const s = ctx.score;
    const opener =
      s == null
        ? null
        : s >= 80
          ? `शाबाश! ${s}/100. You're close to interview-ready. Polish the details and start applying.`
          : s >= 60
            ? `${s}/100 is a decent base. A few targeted fixes will move you into the shortlist.`
            : `${s}/100 is a starting point, not a verdict. Every resume here started somewhere.`;
    return [opener, REPORT_TABS[ctx.tab] ?? REPORT_TABS.plan, "Re-upload after making changes. I'll show you how much your score moved."].filter(Boolean);
  }
  if (pathname.startsWith("/candidate"))
    return [
      "Upload a text-based PDF. Scanned images can't be read by any ATS, including ours.",
      "Leave the target role on auto-detect and I'll work it out from your skills, or pick one yourself.",
      "Have a specific job in mind? Paste its description for advice tailored to that exact role.",
      "Choose who reviews you: a polite HR professional or a brutally honest relative.",
    ];
  if (pathname.startsWith("/recruiter/jobs"))
    return [
      "Candidates are ranked on skills, meaning, experience and resume quality, not keywords alone.",
      "Select up to four candidates to compare them side by side.",
      "Ask the talent pool a question in plain English, like 'who has led a team?'",
    ];
  if (pathname.startsWith("/recruiter"))
    return [
      "Paste the job description, drop in up to 25 resumes, and I'll rank them for you.",
      "Lines marked 'must have' or 'required' in the JD carry more weight.",
      "Turn on blind screening to hide names and contact details. Fair hiring, better hiring.",
    ];
  if (pathname.startsWith("/placement-cell"))
    return [
      "'Most common resume mistakes' is your next workshop topic, ready-made.",
      "Watch the skill gap chart: skills employers ask for that students don't list yet.",
    ];
  if (pathname.startsWith("/login") || pathname.startsWith("/register"))
    return [
      "No time to sign up? The demo accounts below the form work with one click.",
      "Pick 'Candidate' to analyse a resume, or 'Recruiter' to rank a pile of them.",
    ];
  return [
    "I'm Ramesh Uncle. Thirty years in hiring, and now I help people get hired. Upload a resume and I'll show you what recruiters see.",
    "Every score here is explained, rule by rule. No black boxes.",
    "Try a demo account from the login page. No sign-up needed.",
  ];
}

function readClosed() {
  try {
    return sessionStorage.getItem(CLOSED_KEY) === "1";
  } catch {
    return false;
  }
}

/** Floating guide: Ramesh Uncle offers page-aware tips in a speech bubble. */
export default function GuideUncle() {
  const { pathname } = useLocation();
  const [ctx, setCtx] = useState({});
  const [open, setOpen] = useState(false);
  const [i, setI] = useState(0);
  const [typed, setTyped] = useState("");
  const [waveKey, setWaveKey] = useState(0);
  const timer = useRef(null);

  const tips = useMemo(() => tipsFor(pathname, ctx), [pathname, ctx]);
  const [pokes, setPokes] = useState({ n: 0, at: 0, egg: -1 });
  const tip = pokes.egg >= 0 ? EASTER_EGGS[pokes.egg % EASTER_EGGS.length] : tips[i % tips.length];

  useEffect(() => {
    const onCtx = (e) => setCtx((c) => ({ ...c, ...e.detail }));
    window.addEventListener("guide:context", onCtx);
    return () => window.removeEventListener("guide:context", onCtx);
  }, []);

  // new page: reset context, and pop up (unless dismissed this session)
  useEffect(() => {
    setCtx({});
    setI(0);
    if (readClosed()) return;
    const t = setTimeout(() => {
      setOpen(true);
      setWaveKey((k) => k + 1);
    }, 1400);
    return () => clearTimeout(t);
  }, [pathname]);

  useEffect(() => setI(0), [ctx.tab, ctx.score]);

  // typewriter, so he looks like he's talking
  useEffect(() => {
    clearInterval(timer.current);
    if (!open) return;
    if (!window.matchMedia(MOTION_OK).matches) {
      setTyped(tip);
      return;
    }
    let n = 0;
    setTyped("");
    timer.current = setInterval(() => {
      n += 2;
      setTyped(tip.slice(0, n));
      if (n >= tip.length) clearInterval(timer.current);
    }, 22);
    return () => clearInterval(timer.current);
  }, [tip, open]);

  const close = () => {
    setOpen(false);
    try {
      sessionStorage.setItem(CLOSED_KEY, "1");
    } catch {
      /* private mode: the guide just reappears next page */
    }
  };

  const talking = open && typed.length < tip.length;

  // the landing hero has its own, larger Ramesh Uncle
  if (pathname === "/") return null;

  return (
    <div className="fixed bottom-4 right-4 z-60 flex items-end gap-3 sm:bottom-6 sm:right-6">
      <AnimatePresence>
        {open && (
          <motion.div
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: 12, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 380, damping: 30 }}
            className="relative mb-6 w-[min(20rem,calc(100vw-7.5rem))] origin-bottom-right rounded-2xl border border-gold/25 bg-surface/95 p-4 text-sm shadow-2xl shadow-black/50 backdrop-blur-xl"
          >
            <span className="absolute -right-2 bottom-5 h-4 w-4 rotate-45 border-r border-t border-gold/25 bg-surface" />
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-orange-300">
                <span lang="hi" className="font-deva text-sm text-gold">
                  नमस्ते!
                </span>{" "}
                Ramesh Uncle
              </p>
              <button onClick={close} aria-label="Hide guide" className="rounded-md p-1 text-zinc-500 hover:bg-white/5 hover:text-white">
                <X size={14} />
              </button>
            </div>
            <p className="min-h-[3.75rem] leading-relaxed text-zinc-200">{typed}</p>
            {tips.length > 1 && (
              <div className="mt-3 flex items-center justify-between">
                <div className="flex gap-1">
                  {tips.map((_, d) => (
                    <span key={d} className={`h-1.5 rounded-full transition-all ${d === i % tips.length ? "w-4 bg-orange-400" : "w-1.5 bg-zinc-700"}`} />
                  ))}
                </div>
                <button
                  onClick={() => {
                    setPokes((p) => ({ ...p, egg: -1 }));
                    setI((x) => x + 1);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-orange-300 hover:bg-orange-500/10"
                >
                  Next tip <ArrowRight size={12} />
                </button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <button
        onClick={() => {
          const now = Date.now();
          const n = now - pokes.at < 900 ? pokes.n + 1 : 1;
          if (n >= 5) {
            setPokes({ n: 0, at: 0, egg: pokes.egg + 1 });
            setOpen(true);
            setWaveKey((k) => k + 3);
            return;
          }
          setPokes((p) => ({ ...p, n, at: now }));
          setOpen((o) => !o);
          setWaveKey((k) => k + 1);
        }}
        aria-label={open ? "Hide Ramesh Uncle" : "Ask Ramesh Uncle for a tip"}
        className="group relative h-[72px] w-[72px] shrink-0 overflow-hidden rounded-full bg-linear-to-b from-surface-2 to-base-2 shadow-xl shadow-black/40 ring-2 ring-gold/40 transition hover:ring-gold/70 sm:h-20 sm:w-20"
      >
        <Uncle variant="bust" size={80} talking={talking} waveKey={waveKey} className="absolute -bottom-1 left-1/2 h-full w-full -translate-x-1/2" />
        {!open && (
          <span className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-orange-500 text-[11px] font-bold text-paper ring-2 ring-base">
            ?
          </span>
        )}
      </button>
    </div>
  );
}

import clsx from "clsx";
import { motion } from "framer-motion";
import { Check, Clock, X } from "lucide-react";
import { useEffect, useState } from "react";
import SharmaSon from "../../../components/characters/SharmaSon";
import Talker from "../../../components/characters/Talker";
import { MOTION_OK } from "../../../components/desi/gsap";
import Badge from "../../../components/ui/Badge";
import Card from "../../../components/ui/Card";
import ProgressRing from "../../../components/ui/ProgressRIng";
import { PERSONAS, TEST_TONE } from "../../../constants/app";

/**
 * The chosen character's own test (backend: services/persona_tests.py).
 * Each kind gets its own layout: HR skims a snapshot against a 7-second clock, Mom posts brag-worthy lines to the
 * family group and hands out chores, Sharma Ji runs a scoreboard against his son, Bhaiya fills a referral form.
 */
export default function PersonaTestTab({ data }) {
  const test = data.persona_test;
  const persona = PERSONAS.find((p) => p.id === test.persona) ?? PERSONAS[0];
  const color = TEST_TONE[test.verdict.tone];
  const Body = { skim: SkimTest, relatives: RelativesTest, comparison: ComparisonTest, referral: ReferralTest }[test.kind];

  return (
    <div className="space-y-6">
      <Card>
        <div className="grid gap-6 md:grid-cols-[1fr_auto] md:items-center">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-orange-300">
              {persona.test.icon} {test.title}
            </p>
            <h3 className="mt-1 font-desi text-2xl text-white sm:text-3xl">{test.question}</h3>
            <Talker persona={persona.id} name={persona.name} text={OPENERS[test.kind](test)} size={104} gestureKey={1} className="mt-4" />
          </div>
          <div className="flex flex-col items-center gap-3">
            <ProgressRing value={test.score} size={140} stroke={11} color={color} label={`${persona.name.split(" ")[0]}'s score`} />
            <Stamp label={test.verdict.label} color={color} />
          </div>
        </div>
      </Card>
      {Body && <Body test={test} />}
      <p className="text-center text-xs text-zinc-500">
        This test is {persona.name}'s own opinion. Your ATS score is the same whoever you pick; pick another character on your next upload to get a
        different test.
      </p>
    </div>
  );
}

const OPENERS = {
  skim: (t) =>
    t.verdict.tone === "good"
      ? "Seven seconds, and I already want to call you. Shortlisted."
      : `Seven seconds is all a recruiter gives you. ${t.checks.filter((c) => !c.passed).length} things made me hesitate. Here they are.`,
  relatives: (t) =>
    t.brag.length
      ? `I found ${t.brag.length} thing${t.brag.length > 1 ? "s" : ""} to tell the family group! But first, finish your chores.`
      : "I opened the family group to brag about you and had nothing to post. Nothing! Let's fix that.",
  comparison: (t) =>
    `You won ${t.tally.you}, ${t.son} won ${t.tally.son}${t.tally.tie ? `, ${t.tally.tie} tied` : ""}. ${
      t.tally.you > t.tally.son ? "Hmm. Don't tell him." : "Like I always say."
    }`,
  referral: (t) =>
    t.verdict.tone === "good"
      ? "This one I'd forward to my manager today. Just tidy these bits."
      : `Before I refer you, do these ${t.hacks.length} things. They're quicker than you think.`,
};

function Stamp({ label, color }) {
  return (
    <motion.div
      initial={{ scale: 2.2, rotate: -18, opacity: 0 }}
      animate={{ scale: 1, rotate: -6, opacity: 1 }}
      transition={{ type: "spring", stiffness: 260, damping: 14, delay: 0.6 }}
      className="max-w-[200px] rounded-md border-[3px] px-3 py-1 text-center font-sign text-lg leading-tight"
      style={{ color, borderColor: color }}
    >
      {label}
    </motion.div>
  );
}

function Checklist({ checks, title, subtitle, icon }) {
  return (
    <Card title={title} subtitle={subtitle} icon={icon}>
      <ul className="space-y-2.5">
        {checks.map((c, i) => (
          <motion.li
            key={c.label}
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 + i * 0.07 }}
            className="flex gap-3 rounded-xl border border-white/10 bg-black/30 p-3"
          >
            <span
              className={clsx(
                "mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full",
                c.passed ? "bg-green-500/15 text-green-400" : "bg-red-500/15 text-red-400",
              )}
              aria-label={c.passed ? "Passed" : "Failed"}
            >
              {c.passed ? <Check size={14} /> : <X size={14} />}
            </span>
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-white">
                {c.label}
                {c.weight > 0 && <span className="text-xs font-normal text-zinc-500">{c.weight} pts</span>}
              </p>
              <p className="mt-0.5 text-sm text-zinc-400">{c.detail}</p>
            </div>
          </motion.li>
        ))}
      </ul>
    </Card>
  );
}

// ------------------------------------------------------------------ HR: the 7-second skim

function useCountdown(from) {
  const [left, setLeft] = useState(() => (window.matchMedia(MOTION_OK).matches ? from : 0));
  useEffect(() => {
    if (left <= 0) return;
    const t = setTimeout(() => setLeft((l) => l - 1), 1000);
    return () => clearTimeout(t);
  }, [left]);
  return [left, () => setLeft(from)];
}

function SkimTest({ test }) {
  const [left, replay] = useCountdown(7);
  const { seen } = test;
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.3fr]">
      <Card title="What I saw in 7 seconds" subtitle="The only part of your resume a recruiter reads before deciding" icon={Clock}>
        <div className="relative overflow-hidden rounded-xl border border-white/10 bg-black/30 p-4">
          <div className="absolute right-3 top-3 flex items-center gap-2">
            <span className={clsx("font-sign text-2xl tabular-nums", left > 0 ? "text-orange-400" : "text-zinc-500")}>0:0{left}</span>
            {left === 0 && (
              <button onClick={replay} className="text-xs text-orange-400 hover:text-orange-300">
                replay
              </button>
            )}
          </div>
          <p className="pr-16 font-desi text-xl text-white">{seen.name}</p>
          <p className="text-sm text-zinc-400">{seen.headline}</p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {seen.top_skills.length ? seen.top_skills.map((s) => <Badge key={s}>{s}</Badge>) : <span className="text-xs text-zinc-500">No skills stood out</span>}
          </div>
          {seen.first_bullet && <p className="mt-3 border-l-2 border-gold/40 pl-3 text-sm text-zinc-300">{seen.first_bullet}</p>}
          <motion.div
            className="pointer-events-none absolute inset-x-0 bottom-0 h-1 origin-left bg-orange-500"
            initial={false}
            animate={{ scaleX: left / 7 }}
            transition={{ duration: 1, ease: "linear" }}
          />
        </div>
        <p className="mt-3 text-xs text-zinc-500">Make sure this snapshot alone tells a recruiter who you are and what you're good at.</p>
      </Card>
      <Checklist checks={test.checks} title="Shortlisting checklist" subtitle="What I check before deciding, weighted by how much it matters" />
    </div>
  );
}

// ------------------------------------------------------------------ Mom: the relatives test

function RelativesTest({ test }) {
  const pride = Math.min(test.brag.length, test.brag_needed);
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card title="Family group 👨‍👩‍👧‍👦" subtitle="Lines from your resume I can brag about: ones with real numbers">
        <div className="space-y-2 rounded-xl bg-black/30 p-3">
          {test.brag.length === 0 && (
            <ChatBubble who="Mummy" text="Typed a message, deleted it. Nothing to brag about yet 😔 Put numbers in your bullets!" />
          )}
          {test.brag.map((line, i) => (
            <div key={line} className="space-y-1">
              <ChatBubble who="Mummy" text={`My child did this: “${line}” 🎉`} delay={i * 0.25} />
              <ChatBubble who={REACTIONS[i % REACTIONS.length][0]} text={REACTIONS[i % REACTIONS.length][1]} delay={i * 0.25 + 0.12} other />
            </div>
          ))}
        </div>
        <div className="mt-4">
          <div className="flex justify-between text-xs text-zinc-400">
            <span>Bragging rights</span>
            <span>
              {pride}/{test.brag_needed} achievements with numbers
            </span>
          </div>
          <div className="mt-1 h-2 overflow-hidden rounded-full bg-white/10">
            <motion.div className="h-full rounded-full bg-orange-500" initial={{ width: 0 }} animate={{ width: `${(100 * pride) / test.brag_needed}%` }} transition={{ duration: 1 }} />
          </div>
        </div>
      </Card>
      <Checklist
        checks={test.checks}
        title="Your chores 🧹"
        subtitle={`${test.checks.filter((c) => c.passed).length} of ${test.checks.length} done. No interviews until the resume is clean.`}
      />
    </div>
  );
}

const REACTIONS = [
  ["Sharma Aunty", "Oh. Nice. 🙂 (My son did more.)"],
  ["Chachi", "Wah! Proud of you beta 👏👏"],
  ["Nani", "🙏🙏 God bless"],
  ["Pinky Didi", "Send me your resume too pls"],
  ["Chacha", "Good. Now what about marriage?"],
];

function ChatBubble({ who, text, other = false, delay = 0 }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
      className={clsx("max-w-[90%] rounded-2xl px-3 py-2 text-sm", other ? "ml-auto rounded-tr-sm bg-white/5 text-zinc-300" : "rounded-tl-sm bg-green-500/15 text-zinc-100")}
    >
      <p className={clsx("text-xs font-semibold", other ? "text-blue-300" : "text-green-400")}>{who}</p>
      {text}
    </motion.div>
  );
}

// ------------------------------------------------------------------ Sharma Ji: the comparison test

function ComparisonTest({ test }) {
  return (
    <Card title={`Scoreboard: You vs ${test.son}`} subtitle="Sharma Ji's son's resume, category by category. Beat him where it counts.">
      <div className="mb-5 flex items-center justify-center gap-6">
        <Tally label="You" value={test.tally.you} lead={test.tally.you > test.tally.son} />
        <span className="font-sign text-2xl text-zinc-500">vs</span>
        <div className="flex items-center gap-2">
          <div className="h-12 w-12 overflow-hidden rounded-full bg-surface-2 ring-2 ring-gold/40">
            <SharmaSon variant="bust" size={48} gestureKey={test.tally.son > test.tally.you ? 1 : 0} />
          </div>
          <Tally label={test.son} value={test.tally.son} lead={test.tally.son > test.tally.you} />
        </div>
      </div>
      <ul className="space-y-3">
        {test.rows.map((r, i) => {
          const max = Math.max(r.you, r.son, 1);
          return (
            <motion.li
              key={r.label}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.08 }}
              className="rounded-xl border border-white/10 bg-black/30 p-3"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-semibold text-white">{r.label}</p>
                <Badge tone={r.winner === "you" ? "green" : r.winner === "tie" ? "yellow" : "red"}>
                  {r.winner === "you" ? "You win" : r.winner === "tie" ? "Tie" : `${test.son} wins`}
                </Badge>
              </div>
              <Bar label="You" value={r.you} unit={r.unit} pct={r.you / max} className="bg-orange-500" delay={i * 0.08} />
              <Bar label={test.son} value={r.son} unit={r.unit} pct={r.son / max} className="bg-zinc-500" delay={i * 0.08 + 0.1} />
              <p className="mt-2 text-xs italic text-zinc-400">Sharma Ji: “{r.comment}”</p>
            </motion.li>
          );
        })}
      </ul>
    </Card>
  );
}

function Tally({ label, value, lead }) {
  return (
    <div className="text-center">
      <p className={clsx("font-desi text-4xl", lead ? "text-orange-400" : "text-white")}>{value}</p>
      <p className="text-xs text-zinc-400">{label}</p>
    </div>
  );
}

function Bar({ label, value, unit, pct, className, delay }) {
  return (
    <div className="mt-2 flex items-center gap-2 text-xs">
      <span className="w-14 shrink-0 truncate text-zinc-400">{label}</span>
      <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-white/10">
        <motion.div className={clsx("h-full rounded-full", className)} initial={{ width: 0 }} animate={{ width: `${pct * 100}%` }} transition={{ duration: 0.9, delay }} />
      </div>
      <span className="w-12 shrink-0 text-right font-semibold tabular-nums text-zinc-200">
        {value}
        {unit}
      </span>
    </div>
  );
}

// ------------------------------------------------------------------ Bhaiya: the referral test

const REFERRAL_BAR = 75;

function ReferralTest({ test }) {
  return (
    <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
      <Card title="Referral form" subtitle="What I check before I put my name next to yours">
        <div className="mb-5">
          <div className="relative h-3 rounded-full bg-white/10">
            <motion.div className="h-full rounded-full bg-orange-500" initial={{ width: 0 }} animate={{ width: `${test.score}%` }} transition={{ duration: 1.1 }} />
            <span className="absolute -top-1 h-5 w-0.5 bg-green-400" style={{ left: `${REFERRAL_BAR}%` }} />
          </div>
          <div className="mt-1.5 flex justify-between text-xs text-zinc-400">
            <span>Referral readiness: {test.score}%</span>
            <span className="text-green-400">I refer at {REFERRAL_BAR}%</span>
          </div>
        </div>
        <ul className="space-y-2">
          {test.checks.map((c) => (
            <li key={c.label} className="flex gap-3 text-sm">
              <span className={clsx("mt-0.5 shrink-0", c.passed ? "text-green-400" : "text-zinc-500")}>{c.passed ? "☑" : "☐"}</span>
              <div>
                <p className={clsx("font-medium", c.passed ? "text-white" : "text-zinc-300")}>
                  {c.label} <span className="text-xs font-normal text-zinc-500">· {c.weight} pts</span>
                </p>
                <p className="text-xs text-zinc-400">{c.detail}</p>
              </div>
            </li>
          ))}
        </ul>
      </Card>
      <Card title="Bhaiya's hacks 😎" subtitle="Insider shortcuts for the boxes you haven't ticked, with how long each takes" icon={Clock}>
        {test.hacks.length === 0 ? (
          <p className="text-sm text-zinc-300">Nothing left to hack. Send me your resume and I'll forward it. 🚀</p>
        ) : (
          <ol className="space-y-3">
            {test.hacks.map((h, i) => (
              <motion.li
                key={h.tip}
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.2 + i * 0.1 }}
                className="rounded-xl border border-gold/20 bg-gold/5 p-3"
              >
                <p className="text-sm font-medium text-white">
                  {i + 1}. {h.tip}
                </p>
                <Badge tone="blue" className="mt-2">
                  ⏱ {h.time}
                </Badge>
              </motion.li>
            ))}
          </ol>
        )}
      </Card>
    </div>
  );
}

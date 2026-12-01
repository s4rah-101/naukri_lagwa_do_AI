import { motion } from "framer-motion";
import { useRef, useState } from "react";
import SharmaSon from "../../../components/characters/SharmaSon";
import Talker from "../../../components/characters/Talker";
import { gsap, MOTION_OK, useGSAP } from "../../../components/desi/gsap";
import { TrendingDown, TrendingUp } from "lucide-react";
import Sunburst from "../../../components/bombay/Sunburst";
import Badge from "../../../components/ui/Badge";
import ProgressRing from "../../../components/ui/ProgressRIng";
import { PERSONAS, TIERS } from "../../../constants/app";

export default function ReportHero({ data }) {
  const { ats, feedback, profile } = data;
  const persona = PERSONAS.find((p) => p.id === data.persona) ?? PERSONAS[0];
  const tier = TIERS[ats.verdict.tier];
  const gap = data.benchmark - ats.score;
  const delta = data.previous_score == null ? null : ats.score - data.previous_score;

  return (
    <div className="desi-card relative overflow-hidden rounded-3xl border bg-linear-to-br from-surface-2 via-surface to-base-2 p-6 sm:p-8">
      <div className="jaali pointer-events-none absolute inset-0 opacity-[0.05]" />
      <div className="absolute -right-20 -top-20 h-72 w-72 rounded-full blur-[110px]" style={{ background: `${tier.color}33` }} />
      <div className="relative grid gap-8 lg:grid-cols-[auto_1fr_minmax(240px,320px)] lg:items-center">
        <div className="relative flex flex-col items-center gap-2">
          <Sunburst size={250} speed={2} className="absolute left-1/2 top-[75px] -translate-x-1/2 -translate-y-1/2 opacity-40" />
          <div className="relative">
            <ProgressRing value={ats.score} size={150} stroke={12} label="ATS score" />
          </div>
          {delta !== null && delta !== 0 && (
            <Badge tone={delta > 0 ? "green" : "red"}>
              {delta > 0 ? <TrendingUp size={12} /> : <TrendingDown size={12} />} {delta > 0 ? "+" : ""}
              {delta} vs last upload
            </Badge>
          )}
        </div>

        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Badge color={tier.color}>
              {tier.icon} {tier.label}
            </Badge>
            <Badge tone="neutral">🎯 {ats.target_role}</Badge>
            <Badge tone={data.engines?.coach?.includes("heuristic") ? "yellow" : "green"}>⚙️ {data.engines?.coach}</Badge>
          </div>
          <h2 className="mt-3 font-desi text-3xl text-white sm:text-4xl">{ats.verdict.title}</h2>
          <p className="mt-1 text-zinc-400">{ats.verdict.subtitle}</p>
          <RoastStage persona={persona} feedback={feedback} />
          <p className="mt-4 text-sm text-zinc-400">
            {profile.name} · {profile.location || "Location n/a"} · {profile.years_experience || 0} yrs · {profile.skills.length} skills
          </p>
        </div>

        <SharmaJiMeter score={ats.score} benchmark={data.benchmark} gap={gap} name={profile.name} />
      </div>
    </div>
  );
}

function SharmaJiMeter({ score, benchmark, gap, name }) {
  const track = useRef(null);
  const [done, setDone] = useState(false);

  useGSAP(
    () => {
      const w = track.current.clientWidth - RUNNER;
      const runners = track.current.querySelectorAll("[data-runner]");
      const targets = [score, benchmark].map((v) => (w * Math.min(v, 100)) / 100);
      if (!window.matchMedia(MOTION_OK).matches) {
        runners.forEach((r, i) => gsap.set(r, { x: targets[i] }));
        setDone(true);
        return;
      }
      const tl = gsap.timeline({ delay: 0.5, onComplete: () => setDone(true) });
      runners.forEach((r, i) => {
        tl.fromTo(r, { x: 0 }, { x: targets[i], duration: 1.6 + i * 0.25, ease: "power2.out" }, 0);
        tl.fromTo(r.firstElementChild, { y: 0 }, { y: -5, duration: 0.14, yoyo: true, repeat: 11, ease: "sine.inOut" }, 0);
      });
    },
    { scope: track, dependencies: [score, benchmark] },
  );

  const youWin = gap <= 0;
  return (
    <div className="rounded-2xl border border-white/10 bg-black/30 p-5">
      <p className="font-desi text-lg text-white">The Sharma Ji's son race 🏁</p>
      <p className="text-xs text-zinc-500">You vs the top 10% of resumes on the platform</p>
      <div ref={track} className="relative mt-4 space-y-2">
        <div className="pointer-events-none absolute bottom-0 right-0 top-4 w-1 rounded bg-[repeating-linear-gradient(0deg,#1e1a17_0_4px,#f2c230_4px_8px)] opacity-60" />
        <Lane label="You" value={score}>
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-linear-to-br from-orange-500 to-orange-600 font-semibold text-paper ring-2 ring-gold/50">
            {name?.[0] ?? "Y"}
          </div>
          {done && youWin && <Trophy />}
        </Lane>
        <Lane label="Sharma Ji's son" value={benchmark}>
          <div className="h-10 w-10 overflow-hidden rounded-full bg-surface-2 ring-2 ring-white/20">
            <SharmaSon variant="bust" size={40} gestureKey={done && !youWin ? 1 : 0} />
          </div>
          {done && !youWin && <Trophy />}
        </Lane>
      </div>
      <p className="mt-4 text-sm text-zinc-300">
        {gap > 0 ? (
          <>
            Only <span className="font-bold text-orange-300">{gap} points</span> behind. Open the Fixes tab and catch up today.
          </>
        ) : (
          <>You beat Sharma Ji's son by {Math.abs(gap)} points! 🏆 The whole neighbourhood has heard.</>
        )}
      </p>
    </div>
  );
}

const RUNNER = 44;

function Lane({ label, value, children }) {
  return (
    <div>
      <div className="mb-1 flex justify-between text-xs text-zinc-400">
        <span>{label}</span>
        <span className="font-semibold text-white">{value}</span>
      </div>
      <div className="relative h-11 rounded-full bg-white/[0.04]">
        <div data-runner className="absolute left-0.5 top-0.5" style={{ width: RUNNER }}>
          <div className="relative">{children}</div>
        </div>
      </div>
    </div>
  );
}

function Trophy() {
  return (
    <motion.span
      initial={{ scale: 0, rotate: -30 }}
      animate={{ scale: 1, rotate: 0 }}
      transition={{ type: "spring", stiffness: 500, damping: 14 }}
      className="absolute -top-4 left-1 text-lg"
    >
      🏆
    </motion.span>
  );
}

/** The reviewer's character delivers the verdict; "Another one" cycles through their roast lines. */
function RoastStage({ persona, feedback }) {
  const lines = [feedback.headline, ...(feedback.roast ?? [])].filter(Boolean);
  const [i, setI] = useState(0);
  return (
    <div className="mt-4">
      <Talker persona={persona.id} name={persona.name} text={lines[i % lines.length]} size={112} gestureKey={i + 1}>
        {lines.length > 1 && (
          <div className="mt-2 flex items-center gap-3">
            <button
              type="button"
              onClick={() => setI((x) => x + 1)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-orange-500/15 px-2.5 py-1 text-xs font-semibold text-orange-200 ring-1 ring-orange-400/30 transition hover:bg-orange-500/25"
            >
              Another one 🔥
            </button>
            <span className="text-xs text-zinc-500">
              {(i % lines.length) + 1}/{lines.length} · tap {persona.name.split(" ")[0]} too
            </span>
          </div>
        )}
      </Talker>
    </div>
  );
}

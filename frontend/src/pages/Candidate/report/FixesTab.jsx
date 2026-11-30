import { motion } from "framer-motion";
import { ArrowRight, Check, Copy, Flame, PenLine, ThumbsDown, ThumbsUp } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import SkillCard from "../../../components/cards/SkillCard";
import Card from "../../../components/ui/Card";
import { PERSONAS } from "../../../constants/app";

function CopyButton({ text }) {
  const [done, setDone] = useState(false);
  return (
    <button
      aria-label="Copy"
      onClick={() =>
        navigator.clipboard.writeText(text).then(() => {
          setDone(true);
          toast.success("Copied");
          setTimeout(() => setDone(false), 1500);
        })
      }
      className="rounded-lg p-1.5 text-zinc-500 hover:bg-white/5 hover:text-white"
    >
      {done ? <Check size={14} className="text-green-400" /> : <Copy size={14} />}
    </button>
  );
}

export default function FixesTab({ data }) {
  const { feedback } = data;
  const persona = PERSONAS.find((p) => p.id === data.persona) ?? PERSONAS[0];

  return (
    <div className="space-y-6">
      <Card title={`${persona.name}'s verdict`} subtitle={feedback.summary} icon={Flame}>
        <div className="grid gap-3 md:grid-cols-3">
          {feedback.roast.map((line, i) => (
            <motion.div
              key={line}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.15 }}
              className="rounded-2xl rounded-tl-sm border border-orange-500/20 bg-orange-500/[0.07] p-4"
            >
              <span className="text-2xl">{persona.emoji}</span>
              <p className="mt-2 text-sm leading-relaxed text-orange-50">{line}</p>
            </motion.div>
          ))}
        </div>
      </Card>

      <div className="grid gap-6 md:grid-cols-2">
        <Card title="Strengths" icon={ThumbsUp}>
          <ul className="space-y-2 text-sm text-zinc-300">
            {feedback.strengths.map((s) => (
              <li key={s} className="flex gap-2">
                <span className="text-green-400">✓</span> {s}
              </li>
            ))}
          </ul>
        </Card>
        <Card title="Weaknesses" icon={ThumbsDown}>
          <ul className="space-y-2 text-sm text-zinc-300">
            {feedback.weaknesses.map((s) => (
              <li key={s} className="flex gap-2">
                <span className="text-red-400">✗</span> {s}
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <Card title="Line-by-line fixes" subtitle="Before → after rewrites. Replace every [X] with your real numbers." icon={PenLine}>
        <div className="space-y-4">
          {feedback.improvements.map((imp, i) => (
            <div key={`${imp.section}-${i}`} className="rounded-2xl border border-white/10 p-4">
              <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-orange-300">
                {imp.section} · {imp.issue}
              </p>
              <div className="grid gap-3 md:grid-cols-[1fr_auto_1fr] md:items-stretch">
                <div className="rounded-xl border border-red-500/20 bg-red-500/5 p-3 text-sm text-zinc-300">
                  <p className="mb-1 text-xs text-red-300">Before</p>
                  {imp.before || <span className="italic text-zinc-500">(missing in resume)</span>}
                </div>
                <ArrowRight className="hidden self-center text-zinc-600 md:block" />
                <div className="rounded-xl border border-green-500/20 bg-green-500/5 p-3 text-sm text-zinc-100">
                  <div className="mb-1 flex items-center justify-between text-xs text-green-300">
                    After <CopyButton text={imp.after} />
                  </div>
                  {imp.after}
                </div>
              </div>
              <p className="mt-2 text-xs text-zinc-500">💡 {imp.why}</p>
            </div>
          ))}
        </div>
      </Card>

      <div className="grid gap-6 md:grid-cols-2">
        <Card title="Ready-made summary" subtitle="Paste this at the top of your resume">
          <div className="flex items-start gap-2 rounded-xl border border-white/10 bg-black/30 p-4 text-sm text-zinc-200">
            <p className="flex-1">{feedback.rewritten_summary}</p>
            <CopyButton text={feedback.rewritten_summary} />
          </div>
        </Card>
        <Card title="Keywords to add" subtitle="Only the ones you genuinely have">
          <SkillCard skills={feedback.keywords_to_add} variant="missing" empty="All keywords present" />
        </Card>
      </div>
    </div>
  );
}

import clsx from "clsx";
import { ChevronDown, Crosshair, Lightbulb } from "lucide-react";
import { useState } from "react";
import SkillCard from "../../../components/cards/SkillCard";
import Badge from "../../../components/ui/Badge";
import Card from "../../../components/ui/Card";

const CATS = ["All", "Technical", "Project", "Behavioural", "HR"];
const DIFF_TONE = { Easy: "green", Medium: "yellow", Hard: "red" };

export default function InterviewTab({ data }) {
  const { interview } = data;
  const [cat, setCat] = useState("All");
  const [open, setOpen] = useState(0);
  const qs = interview.questions.filter((q) => cat === "All" || q.category === cat);

  return (
    <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
      <div className="space-y-6">
        <Card title="Focus areas" subtitle="Revise these first" icon={Crosshair}>
          <SkillCard skills={interview.focus_areas} />
        </Card>
        <div className="rounded-2xl border border-orange-500/20 bg-orange-500/5 p-5 text-sm text-zinc-300">
          <p className="font-desi text-lg text-orange-300">Pro tip</p>
          Structure every answer with STAR: Situation, Task, Action (say "I", not "we"), Result (with a number). Then practise in the Mock Interview tab.
        </div>
      </div>

      <div>
        <div className="mb-4 flex flex-wrap gap-2" role="tablist" aria-label="Question category">
          {CATS.map((c) => (
            <button
              key={c}
              role="tab"
              aria-selected={cat === c}
              onClick={() => {
                setCat(c);
                setOpen(0);
              }}
              className={clsx(
                "rounded-full px-4 py-1.5 text-sm transition",
                cat === c ? "bg-orange-500 text-paper" : "bg-white/5 text-zinc-400 hover:text-white",
              )}
            >
              {c} {c !== "All" && <span className="opacity-60">({interview.questions.filter((q) => q.category === c).length})</span>}
            </button>
          ))}
        </div>
        <div className="space-y-3">
          {qs.map((q, i) => (
            <div key={q.question} className="desi-card rounded-2xl border border-white/10 bg-surface/90">
              <button onClick={() => setOpen(open === i ? -1 : i)} aria-expanded={open === i} className="flex w-full items-start gap-3 p-4 text-left">
                <span className="mt-0.5 font-mono text-sm text-orange-400">Q{i + 1}</span>
                <span className="flex-1 text-white">{q.question}</span>
                <span className="flex shrink-0 gap-1.5">
                  <Badge>{q.category}</Badge>
                  <Badge tone={DIFF_TONE[q.difficulty]}>{q.difficulty}</Badge>
                </span>
                <ChevronDown size={18} className={clsx("mt-0.5 shrink-0 text-zinc-500 transition", open === i && "rotate-180")} />
              </button>
              {open === i && (
                <div className="space-y-2 border-t border-white/10 px-4 py-3 text-sm">
                  <p className="text-zinc-400">
                    <span className="font-semibold text-zinc-200">What the interviewer is checking:</span> {q.why_asked}
                  </p>
                  <p className="flex gap-2 text-zinc-300">
                    <Lightbulb size={16} className="mt-0.5 shrink-0 text-yellow-300" /> {q.answer_hint}
                  </p>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

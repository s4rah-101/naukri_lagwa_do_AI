import { motion } from "framer-motion";
import { CalendarCheck, ListOrdered, ShieldCheck } from "lucide-react";
import Badge from "../../../components/ui/Badge";
import Card from "../../../components/ui/Card";

const CATEGORY_TONE = { Resume: "orange", Skill: "blue", Project: "green", Application: "yellow" };
const LEVEL_TONE = { High: "green", Medium: "yellow", Low: "neutral" };

/** Overall recommendations from the Synthesizer agent, plus the Quality Reviewer's verdict. */
export default function PlanTab({ data }) {
  const { plan, review } = data;
  return (
    <div className="space-y-6">
      <Card title="Overall verdict" subtitle="The Synthesizer agent combined every agent's findings" icon={ListOrdered}>
        <p className="text-zinc-200">{plan.verdict}</p>
      </Card>

      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <Card title="Top actions, in order" subtitle="Sorted by impact for the effort">
          <ol className="space-y-3">
            {plan.top_actions.map((a, i) => (
              <motion.li
                key={a.title}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.06 }}
                className="flex gap-3 rounded-xl border border-white/10 bg-black/30 p-4"
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-orange-500 text-sm font-bold text-white">
                  {a.priority}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-white">{a.title}</p>
                  <p className="mt-1 text-sm text-zinc-400">{a.detail}</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <Badge tone={CATEGORY_TONE[a.category]}>{a.category}</Badge>
                    <Badge tone={LEVEL_TONE[a.impact]}>Impact: {a.impact}</Badge>
                    <Badge tone="neutral">Effort: {a.effort}</Badge>
                  </div>
                </div>
              </motion.li>
            ))}
          </ol>
        </Card>

        <div className="space-y-6">
          <Card title="This week" subtitle="Things you can finish in 7 days" icon={CalendarCheck}>
            <ul className="space-y-2 text-sm text-zinc-300">
              {plan.this_week.map((t) => (
                <li key={t}>☐ {t}</li>
              ))}
            </ul>
          </Card>
          {review && <ReviewCard review={review} />}
        </div>
      </div>
    </div>
  );
}

function ReviewCard({ review }) {
  return (
    <Card title="Quality review" subtitle="Critic agent checks every suggestion before you see it" icon={ShieldCheck}>
      <div className="flex flex-wrap gap-1.5">
        <Badge tone={review.passed ? "green" : "yellow"}>{review.passed ? "All checks passed" : `${review.issues.length} issue(s) left`}</Badge>
        <Badge tone="neutral">{review.checks_run} checks</Badge>
        <Badge tone={review.revisions ? "orange" : "neutral"}>{review.revisions} revision(s)</Badge>
      </div>
      <p className="mt-3 text-xs text-zinc-500">
        Checks: rewrites quote real resume lines, no suggested skill is already on the resume, every project closes a skill gap.
      </p>
      {review.issues.length > 0 && (
        <ul className="mt-3 space-y-1 text-xs text-yellow-200">
          {review.issues.map((i) => (
            <li key={i.detail}>• {i.detail}</li>
          ))}
        </ul>
      )}
    </Card>
  );
}

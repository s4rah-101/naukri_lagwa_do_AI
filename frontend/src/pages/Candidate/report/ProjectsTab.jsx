import { motion } from "framer-motion";
import { Clock, Hammer, Lightbulb } from "lucide-react";
import Badge from "../../../components/ui/Badge";
import Card from "../../../components/ui/Card";

const DIFFICULTY_TONE = { Beginner: "green", Intermediate: "yellow", Advanced: "red" };

/** Portfolio projects from the Project Recommender (ReAct) agent. */
export default function ProjectsTab({ data }) {
  const { projects, profile } = data;
  const have = new Set((profile.skills || []).map((s) => s.toLowerCase()));

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-2">
        {projects.projects.map((p, i) => (
          <motion.div key={p.title} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}>
            <Card
              className="h-full"
              title={p.title}
              subtitle={p.pitch}
              icon={Hammer}
              action={<Badge tone={DIFFICULTY_TONE[p.difficulty]}>{p.difficulty}</Badge>}
            >
              <p className="rounded-xl border border-orange-500/20 bg-orange-500/5 p-3 text-sm text-orange-100">{p.why_it_helps}</p>

              <p className="mb-2 mt-4 text-sm font-medium text-zinc-400">Skills it proves</p>
              <div className="flex flex-wrap gap-1.5">
                {p.skills_demonstrated.map((s) => (
                  <Badge key={s} tone={have.has(s.toLowerCase()) ? "neutral" : "green"}>
                    {have.has(s.toLowerCase()) ? s : `+ ${s}`}
                  </Badge>
                ))}
              </div>

              <p className="mb-2 mt-4 text-sm font-medium text-zinc-400">Features that make it stand out</p>
              <ul className="space-y-1 text-sm text-zinc-300">
                {p.features.map((f) => (
                  <li key={f}>• {f}</li>
                ))}
              </ul>

              <div className="mt-4 rounded-xl bg-white/[0.03] p-3 text-sm">
                <p className="mb-1 font-medium text-zinc-200">Resume bullet once it's built</p>
                <p className="text-zinc-400">{p.resume_bullet}</p>
              </div>
              <p className="mt-3 flex items-center gap-1.5 text-xs text-zinc-500">
                <Clock size={12} /> {p.timeline}
              </p>
            </Card>
          </motion.div>
        ))}
      </div>

      <div className="desi-card flex items-start gap-3 rounded-2xl border border-white/10 bg-surface/90 p-5 text-sm text-zinc-300">
        <Lightbulb size={18} className="mt-0.5 shrink-0 text-orange-400" />
        <p>
          {projects.portfolio_tip} <span className="text-zinc-500">Green skills are ones your resume doesn't show yet.</span>
        </p>
      </div>
    </div>
  );
}

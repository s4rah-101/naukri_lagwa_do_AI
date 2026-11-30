import { motion } from "framer-motion";
import { Building2, Hammer, IndianRupee, Map, Target } from "lucide-react";
import SkillCard from "../../../components/cards/SkillCard";
import Card from "../../../components/ui/Card";
import ProgressRing from "../../../components/ui/ProgressRIng";

export default function RoadmapTab({ data }) {
  const r = data.roadmap;
  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-[auto_1fr]">
        <Card className="flex flex-col items-center justify-center text-center">
          <ProgressRing value={r.readiness} size={140} stroke={12} label="role readiness" />
          <p className="mt-3 text-sm text-zinc-400">{r.current_level}</p>
          <p className="font-semibold text-white">→ {r.target_role}</p>
        </Card>
        <Card title="Skill gaps" subtitle="Learn these and the shortlist follows" icon={Target}>
          <SkillCard skills={r.skill_gaps} variant="missing" empty="No major gaps 🎯" />
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-white/10 bg-black/30 p-4">
              <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-white">
                <Building2 size={16} className="text-orange-400" /> Where to apply
              </p>
              <ul className="space-y-1 text-sm text-zinc-300">
                {r.target_companies.map((c) => (
                  <li key={c}>• {c}</li>
                ))}
              </ul>
            </div>
            <div className="rounded-xl border border-white/10 bg-black/30 p-4">
              <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-white">
                <IndianRupee size={16} className="text-orange-400" /> Salary insight
              </p>
              <p className="text-sm text-zinc-300">{r.salary_insight}</p>
              <p className="mt-2 text-xs text-zinc-500">Indicative only. Depends on company tier, city and negotiation.</p>
            </div>
          </div>
        </Card>
      </div>

      <Card title="Your 6-month plan" subtitle="One milestone at a time" icon={Map}>
        <ol className="relative space-y-6 border-l-2 border-dashed border-orange-500/30 pl-6">
          {r.milestones.map((m, i) => (
            <motion.li
              key={m.phase}
              initial={{ opacity: 0, x: -10 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className="relative"
            >
              <span className="absolute -left-[37px] flex h-6 w-6 items-center justify-center rounded-full bg-orange-500 text-xs font-bold text-white">
                {i + 1}
              </span>
              <p className="text-xs font-semibold uppercase tracking-wider text-orange-300">{m.phase}</p>
              <h4 className="font-desi text-xl font-bold text-white">{m.title}</h4>
              <div className="mt-3 grid gap-3 md:grid-cols-3">
                <div className="rounded-xl bg-white/[0.03] p-3 text-sm">
                  <p className="mb-1 font-medium text-zinc-200">Goals</p>
                  <ul className="space-y-1 text-zinc-400">
                    {m.goals.map((g) => (
                      <li key={g}>☐ {g}</li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-xl bg-white/[0.03] p-3 text-sm">
                  <p className="mb-1 font-medium text-zinc-200">Resources (free)</p>
                  <ul className="space-y-1 text-zinc-400">
                    {m.resources.map((g) => (
                      <li key={g}>📚 {g}</li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-xl border border-orange-500/20 bg-orange-500/5 p-3 text-sm">
                  <p className="mb-1 flex items-center gap-1.5 font-medium text-orange-200">
                    <Hammer size={14} /> Build this
                  </p>
                  <p className="text-zinc-300">{m.project}</p>
                </div>
              </div>
            </motion.li>
          ))}
        </ol>
      </Card>

      <div className="desi-border rounded-2xl border border-orange-500/20 p-6 text-center">
        <p className="font-desi text-2xl text-orange-200">{r.chai_tip}</p>
      </div>
    </div>
  );
}

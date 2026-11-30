import { ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";
import { PERSONAS, TIERS } from "../../constants/app";
import { ROUTES } from "../../constants/routes";
import ProgressRing from "../ui/ProgressRIng";

export default function ResumeCard({ analysis }) {
  const persona = PERSONAS.find((p) => p.id === analysis.persona);
  const tier = TIERS[analysis.verdict.tier];
  return (
    <Link
      to={ROUTES.analysis(analysis.id)}
      className="group flex items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-3 transition hover:border-orange-500/40 hover:bg-orange-500/5"
    >
      <ProgressRing value={analysis.score} size={56} stroke={6} />
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium text-white">{analysis.filename}</p>
        <p className="truncate text-xs text-zinc-400">
          {analysis.target_role} · {tier.icon} {tier.label}
        </p>
        <p className="text-xs text-zinc-500">
          {persona?.emoji} {persona?.name} · {new Date(analysis.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
        </p>
      </div>
      <ChevronRight size={18} className="text-zinc-600 transition group-hover:translate-x-1 group-hover:text-orange-400" />
    </Link>
  );
}

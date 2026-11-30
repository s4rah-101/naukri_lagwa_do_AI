import { AlertOctagon, AlertTriangle, BarChart3, Info, Radar, Tags, UserRound } from "lucide-react";
import SkillCard from "../../../components/cards/SkillCard";
import StatCard from "../../../components/cards/StatCard";
import ATSChart from "../../../components/charts/ATSChart";
import SkillRadar from "../../../components/charts/Skillradar";
import Card from "../../../components/ui/Card";
import { SEVERITY } from "../../../constants/app";

const SEV_ICON = { high: AlertOctagon, medium: AlertTriangle, low: Info };

export default function AtsTab({ data }) {
  const { ats, profile } = data;
  const radar = Object.entries(ats.breakdown).map(([k, v]) => ({
    axis: k.replace("_", " ").replace(/\b\w/g, (c) => c.toUpperCase()),
    value: Math.round((100 * v.score) / v.max),
  }));

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Words" value={ats.stats.word_count} hint="1 page ≈ 400-700 words" emoji="📝" />
        <StatCard label="Bullets with numbers" value={`${ats.stats.quantified_bullets}/${ats.stats.bullets}`} hint="Target: one in every bullet" emoji="🔢" />
        <StatCard label="Action-verb bullets" value={ats.stats.action_verb_bullets} hint="Built, Led, Reduced..." emoji="💥" />
        <StatCard label="Skills detected" value={ats.stats.skills_found} hint={`${ats.matched_keywords.length} match the role`} emoji="🧰" />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Score breakdown" subtitle="7 explainable ATS dimensions (rules engine, reproducible)" icon={BarChart3}>
          <ATSChart breakdown={ats.breakdown} />
        </Card>
        <Card title="Resume shape" subtitle="% of max per dimension" icon={Radar}>
          <SkillRadar data={radar} />
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <Card title="Issues an ATS will flag" subtitle={`${ats.issues.length} found, highest impact first`} icon={AlertTriangle}>
          {ats.issues.length ? (
            <ul className="space-y-2">
              {ats.issues.map((i) => {
                const sev = SEVERITY[i.severity];
                const Icon = SEV_ICON[i.severity];
                return (
                  <li key={i.code} className="flex gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-3">
                    <Icon size={18} style={{ color: sev.color }} className="mt-0.5 shrink-0" aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-white">
                        {i.label} <span className="ml-1 text-xs font-normal" style={{ color: sev.color }}>({sev.label})</span>
                      </p>
                      <p className="text-sm text-zinc-400">{i.detail}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="text-zinc-300">No issues found. The ATS is happy, and so is HR. 🎉</p>
          )}
        </Card>

        <div className="space-y-6">
          <Card title="Keywords" subtitle={ats.jd ? "Against your job description" : `Against a typical ${ats.target_role} JD`} icon={Tags}>
            <div className="space-y-4">
              <SkillCard title="Found ✅" skills={ats.matched_keywords} variant="have" empty="No matches" />
              <SkillCard title="Missing (add only if true)" skills={ats.missing_keywords} variant="missing" empty="Nothing missing 🎯" />
            </div>
          </Card>
          <Card title="What the AI read" subtitle="Parsed profile" icon={UserRound}>
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
              {[
                ["Name", profile.name],
                ["Email", profile.email],
                ["Phone", profile.phone],
                ["City", profile.location],
                ["Experience", `${profile.years_experience || 0} yrs`],
                ["Degrees", profile.degrees?.join(", ")],
                ["Sections", profile.sections?.join(", ")],
              ].map(([k, v]) => (
                <div key={k} className="contents">
                  <dt className="text-zinc-500">{k}</dt>
                  <dd className="truncate text-zinc-200">{v || <span className="text-red-400">missing</span>}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-4">
              <SkillCard skills={[...profile.skills, ...(profile.extra_skills || [])]} />
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

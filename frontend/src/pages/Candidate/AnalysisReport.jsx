import clsx from "clsx";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Confetti from "../../components/common/Confetti";
import EmptyState from "../../components/common/EmptyState";
import Spinner from "../../components/ui/Spinner";
import { PERSONAS } from "../../constants/app";
import { ROUTES } from "../../constants/routes";
import { errorMessage } from "../../services/api";
import { candidateApi } from "../../services/resume";
import AgentsTab from "./report/AgentsTab";
import AtsTab from "./report/AtsTab";
import FixesTab from "./report/FixesTab";
import IdealResumeTab from "./report/IdealResumeTab";
import InterviewTab from "./report/InterviewTab";
import MockInterview from "./report/MockInterview";
import PersonaTestTab from "./report/PersonaTestTab";
import PlanTab from "./report/PlanTab";
import ProjectsTab from "./report/ProjectsTab";
import ReportHero from "./report/ReportHero";
import RoadmapTab from "./report/RoadmapTab";

// `needs` hides tabs for reports saved before that agent existed
const TABS = [
  { id: "persona", label: "🎭 Character's test", needs: "persona_test" },
  { id: "plan", label: "✅ Action Plan", needs: "plan" },
  { id: "ats", label: "📊 ATS Report" },
  { id: "fixes", label: "🔧 Fixes" },
  { id: "ideal", label: "📄 Your Ideal Resume", needs: "ideal_resume" },
  { id: "projects", label: "🛠️ Projects", needs: "projects" },
  { id: "roadmap", label: "🗺️ Career Roadmap" },
  { id: "prep", label: "📝 Interview Prep" },
  { id: "mock", label: "🎤 Mock Interview" },
  { id: "agents", label: "🤖 Agents & RAG" },
];

function testLabel(personaId) {
  const p = PERSONAS.find((x) => x.id === personaId) ?? PERSONAS[0];
  return `${p.test.icon} ${p.test.name}`;
}

export default function AnalysisReport() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("plan");

  useEffect(() => {
    setData(null);
    candidateApi
      .get(id)
      .then((d) => {
        setData(d);
        setTab(d.persona_test ? "persona" : d.plan ? "plan" : "ats");
      })
      .catch((err) => setError(errorMessage(err)));
  }, [id]);

  useEffect(() => {
    if (data) window.dispatchEvent(new CustomEvent("guide:context", { detail: { tab, score: data.ats.score } }));
  }, [tab, data]);

  if (error) return <EmptyState emoji="🙈" title="Report not found" subtitle={error} action={<Link to={ROUTES.candidate} className="text-orange-400">← Back to dashboard</Link>} />;
  if (!data) {
    return (
      <div className="flex justify-center py-24 text-orange-400">
        <Spinner size={32} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {data.ats.score >= 85 && <Confetti />}
      <Link to={ROUTES.candidate} className="inline-flex items-center gap-1 text-sm text-zinc-400 hover:text-white">
        <ArrowLeft size={16} /> Upload another resume
      </Link>
      <ReportHero data={data} />

      <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <div className="flex w-max gap-1 rounded-2xl border border-gold/20 bg-surface/80 p-1 backdrop-blur" role="tablist">
          {TABS.filter((t) => !t.needs || data[t.needs]).map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={clsx(
                "relative whitespace-nowrap rounded-xl px-4 py-2 text-sm font-medium transition-colors",
                tab === t.id ? "text-white" : "text-zinc-400 hover:text-white",
              )}
            >
              {tab === t.id && (
                <motion.span
                  layoutId="report-tab"
                  transition={{ type: "spring", stiffness: 420, damping: 34 }}
                  className="absolute inset-0 rounded-xl bg-linear-to-r from-orange-500 to-orange-600 shadow-lg shadow-orange-500/30 ring-1 ring-gold/40"
                />
              )}
              <span className="relative">{t.id === "persona" ? testLabel(data.persona_test.persona) : t.label}</span>
            </button>
          ))}
        </div>
      </div>

      <AnimatePresence mode="wait">
      <motion.div
        key={tab}
        role="tabpanel"
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -8 }}
        transition={{ duration: 0.25 }}
      >
        {tab === "persona" && <PersonaTestTab data={data} />}
        {tab === "plan" && <PlanTab data={data} />}
        {tab === "ats" && <AtsTab data={data} />}
        {tab === "projects" && <ProjectsTab data={data} />}
        {tab === "fixes" && <FixesTab data={data} />}
        {tab === "ideal" && <IdealResumeTab data={data} />}
        {tab === "prep" && <InterviewTab data={data} />}
        {tab === "mock" && <MockInterview analysisId={data.id} />}
        {tab === "roadmap" && <RoadmapTab data={data} />}
        {tab === "agents" && <AgentsTab data={data} />}
      </motion.div>
      </AnimatePresence>
    </div>
  );
}

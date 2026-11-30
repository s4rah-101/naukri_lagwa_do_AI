import { motion } from "framer-motion";
import { BookOpen, Wrench, Workflow } from "lucide-react";
import Badge from "../../../components/ui/Badge";
import Card from "../../../components/ui/Card";

const ICONS = {
  "Resume Parser": "📄",
  "ATS Scorer": "🧮",
  "Knowledge Retriever": "📚",
  "ATS Coach": "🧑‍🏫",
  "Interview Coach": "🎤",
  "Career Strategist": "🗺️",
  "Project Recommender": "🛠️",
  "Quality Reviewer": "🔍",
  Reviser: "🔁",
  Synthesizer: "🧩",
};

const SPECIALISTS = new Set(["ATS Coach", "Interview Coach", "Career Strategist", "Project Recommender"]);

/** Shows the LangGraph run: which agent did what, with which engine, how fast, and what RAG grounded it. */
export default function AgentsTab({ data }) {
  const trace = data.trace || [];
  const sequential = trace.slice(0, 3);
  const parallel = trace.filter((t) => SPECIALISTS.has(t.agent));
  const after = trace.slice(3).filter((t) => !SPECIALISTS.has(t.agent));

  return (
    <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
      <Card title="Agent pipeline (LangGraph)" subtitle="parse → score → retrieve → 4 agents in parallel → review ⟲ revise → synthesize" icon={Workflow}>
        <div className="space-y-3">
          {sequential.map((t, i) => (
            <div key={t.agent}>
              <Node t={t} delay={i * 0.12} />
              <div className="ml-7 h-4 border-l-2 border-dashed border-white/15" />
            </div>
          ))}
          <p className="text-xs uppercase tracking-wider text-zinc-500">Fan-out: parallel branches</p>
          <div className="grid gap-3 md:grid-cols-2">
            {parallel.map((t, i) => (
              <Node key={t.agent} t={t} delay={0.4 + i * 0.12} />
            ))}
          </div>
          {after.length > 0 && <p className="pt-2 text-xs uppercase tracking-wider text-zinc-500">Join → reflect → synthesize</p>}
          {after.map((t, i) => (
            <div key={`${t.agent}-${i}`}>
              {i > 0 && <div className="ml-7 h-4 border-l-2 border-dashed border-white/15" />}
              <Node t={t} delay={0.9 + i * 0.12} />
            </div>
          ))}
        </div>
      </Card>

      {data.tool_calls?.length > 0 && (
        <Card title="Tool calls (ReAct)" subtitle="Tools the Project Recommender chose to call before answering" icon={Wrench} className="lg:order-last">
          <ol className="space-y-2 font-mono text-xs">
            {data.tool_calls.map((c, i) => (
              <li key={i} className="rounded-lg border border-white/10 bg-black/30 p-2 text-zinc-300">
                <span className="text-orange-300">{c.tool}</span>({Object.values(c.args).map((v) => JSON.stringify(v)).join(", ")})
              </li>
            ))}
          </ol>
        </Card>
      )}

      <Card title="Knowledge sources (RAG)" subtitle="Knowledge-base chunks retrieved from ChromaDB to ground the agents" icon={BookOpen}>
        <ul className="space-y-2">
          {(data.sources || []).map((s, i) => (
            <li key={`${s.heading}-${s.used_by}-${i}`} className="rounded-xl border border-white/10 bg-white/[0.03] p-3 text-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium text-zinc-100">{s.heading}</span>
                <span className="font-mono text-xs text-zinc-500">sim {s.score}</span>
              </div>
              <p className="text-xs text-zinc-500">
                {s.source} → used by <span className="text-orange-300">{s.used_by}</span>
              </p>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}

function Node({ t, delay }) {
  const heuristic = t.engine?.includes("heuristic") || t.engine === "catalogue set-cover";
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
      className="flex items-start gap-3 rounded-xl border border-white/10 bg-black/30 p-3"
    >
      <span className="text-2xl">{ICONS[t.agent] ?? "🤖"}</span>
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-white">{t.agent}</p>
        <p className="text-xs text-zinc-400">{t.description}</p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          <Badge tone={heuristic ? "yellow" : t.engine === "rules" ? "neutral" : "green"}>{t.engine}</Badge>
          <Badge tone="neutral">{t.ms} ms</Badge>
        </div>
      </div>
    </motion.div>
  );
}

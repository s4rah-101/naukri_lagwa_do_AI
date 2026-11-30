import { Menu } from "lucide-react";
import { useEffect, useState } from "react";
import api from "../../services/api";
import Badge from "../ui/Badge";

/** Shows which engine is live (Gemini vs offline heuristics) so demos are never confusing. */
export default function Topbar({ onMenu, title, subtitle }) {
  const [health, setHealth] = useState(null);

  useEffect(() => {
    api.get("/api/health").then((r) => setHealth(r.data)).catch(() => setHealth({ status: "down" }));
  }, []);

  return (
    <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-gold/15 bg-base/80 px-4 py-4 backdrop-blur-xl sm:px-8">
      <button onClick={onMenu} aria-label="Open menu" className="rounded-lg p-2 text-zinc-300 hover:bg-white/5 lg:hidden">
        <Menu size={22} />
      </button>
      <div className="min-w-0 flex-1">
        <h1 className="truncate font-desi text-xl text-white sm:text-2xl">{title}</h1>
        {subtitle && <p className="hidden truncate text-sm text-zinc-400 sm:block">{subtitle}</p>}
      </div>
      {health?.status === "down" && <Badge tone="red">● Backend offline</Badge>}
      {health?.llm && (
        <Badge tone={health.llm.enabled ? "green" : "yellow"} className="hidden sm:inline-flex">
          ● {health.llm.enabled ? `LLM: ${health.llm.model}` : "Offline mode (heuristic)"}
        </Badge>
      )}
      {health?.rag && (
        <Badge tone="blue" className="hidden md:inline-flex">
          RAG: {health.rag.ready ? `${health.rag.knowledge_chunks} chunks` : "warming up…"}
        </Badge>
      )}
    </header>
  );
}

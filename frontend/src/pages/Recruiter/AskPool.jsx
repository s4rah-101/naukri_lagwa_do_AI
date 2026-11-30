import { MessageSquareText, Send } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import { errorMessage } from "../../services/api";
import { recruiterApi } from "../../services/recruiter";

const SUGGESTIONS = ["Who knows Docker and CI/CD?", "Who has led a team?", "Who has fintech or payments experience?", "Who built something with 10K+ users?"];

/** RAG over the job's talent pool (resume chunks in ChromaDB). */
export default function AskPool({ jobId, blind, nameMap }) {
  const [q, setQ] = useState("");
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);

  const ask = async (question) => {
    const text = (question ?? q).trim();
    if (text.length < 3) return;
    setQ(text);
    setBusy(true);
    try {
      setResult(await recruiterApi.ask(jobId, text));
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  // in blind mode the answer text may contain real names; mask them
  const mask = (s) => (blind ? Object.entries(nameMap).reduce((acc, [real, alias]) => acc.replaceAll(real, alias), s) : s);

  return (
    <Card title="Ask the talent pool" subtitle="RAG search over every uploaded resume for this job" icon={MessageSquareText}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          ask();
        }}
        className="flex gap-2"
      >
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="e.g. Who has worked with Kafka?"
          aria-label="Question about the talent pool"
          className="min-w-0 flex-1 rounded-xl border border-white/10 bg-black/40 px-4 py-2.5 text-sm text-white placeholder:text-zinc-500 outline-none focus:border-orange-500/60"
        />
        <Button type="submit" loading={busy} aria-label="Ask">
          <Send size={16} />
        </Button>
      </form>
      <div className="mt-3 flex flex-wrap gap-2">
        {SUGGESTIONS.map((s) => (
          <button key={s} onClick={() => ask(s)} className="rounded-full bg-white/5 px-3 py-1 text-xs text-zinc-400 hover:bg-white/10 hover:text-white">
            {s}
          </button>
        ))}
      </div>

      {result && (
        <div className="mt-5 space-y-3">
          <div className="rounded-xl border border-orange-500/20 bg-orange-500/5 p-4 text-sm text-zinc-100">
            {mask(result.answer)}
            <div className="mt-2">
              <Badge tone={result.engine?.includes("heuristic") ? "yellow" : "green"}>⚙️ {result.engine}</Badge>
            </div>
          </div>
          <p className="text-xs uppercase tracking-wider text-zinc-500">Matching resume excerpts</p>
          <ul className="max-h-72 space-y-2 overflow-y-auto pr-1">
            {result.sources.map((s, i) => (
              <li key={i} className="rounded-xl border border-white/10 bg-white/[0.03] p-3 text-xs">
                <div className="mb-1 flex justify-between">
                  <span className="font-semibold text-zinc-200">{blind ? nameMap[s.name] ?? "Candidate" : s.name}</span>
                  <span className="font-mono text-zinc-500">sim {s.score}</span>
                </div>
                <p className="text-zinc-400">{mask(s.excerpt)}…</p>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  );
}

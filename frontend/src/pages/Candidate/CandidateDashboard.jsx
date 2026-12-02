import { motion } from "framer-motion";
import { ClipboardList, Copy, History, Rocket, Wand2 } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import ResumeCard from "../../components/cards/ResumeCard";
import PersonaPicker from "../../components/characters/PersonaPicker";
import EmptyState from "../../components/common/EmptyState";
import Loader from "../../components/common/Loader";
import UploadBox from "../../components/common/UploadBox";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import Input from "../../components/ui/Input";
import { ROUTES } from "../../constants/routes";
import { useAuth } from "../../context/AuthContext";
import { errorMessage } from "../../services/api";
import { candidateApi } from "../../services/resume";

const STEPS = [
  "Resume Parser",
  "ATS Scorer",
  "Knowledge Retriever (RAG)",
  "Coach + Interview + Roadmap + Project agents",
  "Quality Reviewer",
  "Synthesizer: action plan",
];

export default function CandidateDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [files, setFiles] = useState([]);
  const [persona, setPersona] = useState("mummy");
  const [targetRole, setTargetRole] = useState("");
  const [jd, setJd] = useState("");
  const [showJd, setShowJd] = useState(false);
  const [roles, setRoles] = useState([]);
  const [roleGroups, setRoleGroups] = useState([]);
  const [history, setHistory] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    candidateApi
      .meta()
      .then((m) => {
        setRoles(m.roles);
        setRoleGroups(m.role_groups || []);
      })
      .catch(() => {});
    candidateApi.list().then(setHistory).catch(() => setHistory([]));
  }, []);

  const analyze = async () => {
    if (!files.length) return toast.error("Please upload a resume first");
    setBusy(true);
    try {
      const result = await candidateApi.analyze({ file: files[0], targetRole, jobDescription: showJd ? jd : "", persona });
      navigate(ROUTES.analysis(result.id));
    } catch (err) {
      toast.error(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <Loader open={busy} steps={STEPS} />

      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <h2 className="font-desi text-3xl text-white sm:text-4xl">
          <span lang="hi" className="font-deva">नमस्ते</span>, <span className="text-kesar-gradient">{user?.name?.split(" ")[0]}</span>
        </h2>
        <p className="mt-1 text-zinc-400">Upload a resume PDF for an explainable ATS score, tailored edits, skills to learn, project ideas, and interview prep.</p>
      </motion.div>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Card title="Analyze your resume" subtitle="Start with a text-based PDF. DOCX and TXT are supported too." icon={Rocket}>
          <UploadBox files={files} onChange={setFiles} />

          <p className="mb-3 mt-6 text-sm font-medium text-zinc-300">Who should review it?</p>
          <PersonaPicker value={persona} onChange={setPersona} />

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <Input select label="Target role" value={targetRole} onChange={(e) => setTargetRole(e.target.value)} hint="Leave on auto-detect and the AI will infer it">
              <option value="">🤖 Auto-detect</option>
              {roleGroups.length
                ? roleGroups.map((g) => (
                    <optgroup key={g.family} label={g.family}>
                      {g.roles.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </optgroup>
                  ))
                : roles.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
            </Input>
            <div className="flex items-end pb-6">
              <label className="flex cursor-pointer items-center gap-3 text-sm text-zinc-300">
                <input type="checkbox" checked={showJd} onChange={(e) => setShowJd(e.target.checked)} className="h-4 w-4 accent-orange-500" />
                Applying for a specific job? Paste its description
              </label>
            </div>
          </div>
          {showJd && (
            <Input textarea label="Job description" value={jd} onChange={(e) => setJd(e.target.value)} placeholder="Paste the job description from Naukri, LinkedIn or a company site…" className="mb-4" />
          )}

          <Button size="lg" className="mt-2 w-full" onClick={analyze} loading={busy}>
            Analyse resume
          </Button>
        </Card>

        <div className="space-y-6">
          <Card title="Past reports" subtitle="Watch your score climb with each version" icon={History}>
            {history === null ? (
              <div className="space-y-3">
                {[0, 1].map((i) => (
                  <div key={i} className="h-20 animate-pulse rounded-2xl bg-white/5" />
                ))}
              </div>
            ) : history.length ? (
              <div className="max-h-[360px] space-y-3 overflow-y-auto pr-1">
                {history.map((a) => (
                  <ResumeCard key={a.id} analysis={a} />
                ))}
              </div>
            ) : (
              <EmptyState emoji="📄" title="No reports yet" subtitle="Upload your first resume to see what the AI thinks." />
            )}
          </Card>
          <BulletFixer role={targetRole} />
        </div>
      </div>
    </div>
  );
}

function BulletFixer({ role }) {
  const [bullet, setBullet] = useState("Responsible for making the frontend of college fest website");
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);

  const fix = async () => {
    setBusy(true);
    try {
      setResult(await candidateApi.rewriteBullet(bullet, role));
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card title="Bullet Fixer" subtitle="Paste one weak line, get three ATS-friendly rewrites" icon={Wand2}>
      <Input textarea value={bullet} onChange={(e) => setBullet(e.target.value)} className="[&_textarea]:min-h-20" aria-label="Resume bullet" />
      <Button variant="secondary" className="mt-3 w-full" onClick={fix} loading={busy} disabled={bullet.trim().length < 5}>
        <ClipboardList size={16} /> Rewrite it
      </Button>
      {result && (
        <>
        <ul className="mt-4 space-y-2">
          {result.variants.map((v) => (
            <li key={v} className="group flex items-start gap-2 rounded-xl border border-green-500/20 bg-green-500/5 p-3 text-sm text-zinc-200">
              <span className="flex-1">{v}</span>
              <button
                aria-label="Copy"
                onClick={() => navigator.clipboard.writeText(v).then(() => toast.success("Copied!"))}
                className="text-zinc-500 hover:text-white"
              >
                <Copy size={14} />
              </button>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-xs text-zinc-500">Replace every [X] with your real numbers. Never make them up.</p>
        </>
      )}
    </Card>
  );
}

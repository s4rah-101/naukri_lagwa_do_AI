import { motion } from "framer-motion";
import { ArrowLeft, BarChart3, EyeOff, FilePlus2, Flame, Trash2, Users } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import CandidateCard from "../../components/cards/CandidateCard";
import StatCard from "../../components/cards/StatCard";
import MatchChart from "../../components/charts/matchChart";
import EmptyState from "../../components/common/EmptyState";
import Loader from "../../components/common/Loader";
import SearchBar from "../../components/common/SearchBar";
import UploadBox from "../../components/common/UploadBox";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import Modal from "../../components/ui/Modal";
import Spinner from "../../components/ui/Spinner";
import { RECRUITER_LOADING_LINES } from "../../constants/app";
import { ROUTES } from "../../constants/routes";
import { errorMessage } from "../../services/api";
import { recruiterApi } from "../../services/recruiter";
import AskPool from "./AskPool";
import CompareModal from "./CompareModal";

const FILTERS = ["All", "Strong Hire", "Hire", "Maybe", "No Hire", "shortlisted"];

export default function JobDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [job, setJob] = useState(null);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All");
  const [blind, setBlind] = useState(false);
  const [selected, setSelected] = useState([]);
  const [compare, setCompare] = useState({ open: false, result: null });
  const [addOpen, setAddOpen] = useState(false);
  const [newFiles, setNewFiles] = useState([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    recruiterApi.get(id).then(setJob).catch((err) => setError(errorMessage(err)));
  }, [id]);

  // blind screening: replace identity with a stable alias based on upload order
  const nameMap = useMemo(() => {
    const m = {};
    job?.candidates.forEach((c, i) => (m[c.profile.name] = `Candidate ${String.fromCharCode(65 + (i % 26))}${i >= 26 ? Math.floor(i / 26) : ""}`));
    return m;
  }, [job]);
  const nameOf = (c) => (blind ? nameMap[c.profile?.name ?? c.name] : (c.profile?.name ?? c.name));

  if (error) return <EmptyState emoji="🙈" title="Job not found" subtitle={error} />;
  if (!job) {
    return (
      <div className="flex justify-center py-24 text-orange-400">
        <Spinner size={32} />
      </div>
    );
  }

  const list = job.candidates.filter((c) => {
    const matchesFilter = filter === "All" || c.note.recommendation === filter || c.status === filter;
    const q = query.toLowerCase();
    const matchesQuery = !q || nameOf(c).toLowerCase().includes(q) || c.profile.skills.some((s) => s.toLowerCase().includes(q));
    return matchesFilter && matchesQuery;
  });
  const avg = job.candidates.length ? Math.round(job.candidates.reduce((s, c) => s + c.match.overall, 0) / job.candidates.length) : 0;

  const setStatus = async (cid, status) => {
    setJob((j) => ({ ...j, candidates: j.candidates.map((c) => (c.id === cid ? { ...c, status } : c)) }));
    try {
      await recruiterApi.setStatus(job.id, cid, status);
      if (status === "shortlisted") toast.success("Shortlisted 🎉");
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const toggle = (cid) => {
    if (selected.includes(cid)) return setSelected(selected.filter((x) => x !== cid));
    if (selected.length >= 4) return toast.info("You can compare up to 4 candidates");
    setSelected([...selected, cid]);
  };

  const runCompare = async () => {
    setCompare({ open: true, result: null });
    try {
      setCompare({ open: true, result: await recruiterApi.compare(job.id, selected) });
    } catch (err) {
      toast.error(errorMessage(err));
      setCompare({ open: false, result: null });
    }
  };

  const addMore = async () => {
    setAddOpen(false);
    setBusy(true);
    try {
      const updated = await recruiterApi.addCandidates(job.id, newFiles);
      setJob(updated);
      setNewFiles([]);
      toast.success("New candidates ranked");
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!window.confirm("Delete this job and all of its candidates?")) return;
    await recruiterApi.remove(job.id);
    toast.success("Job deleted");
    navigate(ROUTES.recruiter);
  };

  return (
    <div className="space-y-6">
      <Loader open={busy} lines={RECRUITER_LOADING_LINES} title="Screening new resumes…" />
      <CompareModal open={compare.open} result={compare.result} onClose={() => setCompare({ open: false, result: null })} nameOf={nameOf} />
      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add more resumes">
        <UploadBox files={newFiles} onChange={setNewFiles} multiple />
        <Button className="mt-4 w-full" disabled={!newFiles.length} onClick={addMore}>
          Screen & rank
        </Button>
      </Modal>

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <Link to={ROUTES.recruiter} className="inline-flex items-center gap-1 text-sm text-zinc-400 hover:text-white">
            <ArrowLeft size={16} /> Saari jobs
          </Link>
          <h2 className="mt-2 font-desi text-3xl font-bold text-white">{job.title}</h2>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {job.jd.must_have.map((s) => (
              <Badge key={s} tone="orange">★ {s}</Badge>
            ))}
            {job.jd.skills
              .filter((s) => !job.jd.must_have.includes(s))
              .map((s) => (
                <Badge key={s}>{s}</Badge>
              ))}
            {job.jd.min_years > 0 && <Badge tone="blue">{job.jd.min_years}+ yrs</Badge>}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => setAddOpen(true)}>
            <FilePlus2 size={16} /> Add resumes
          </Button>
          <Button variant="danger" onClick={remove} aria-label="Delete job">
            <Trash2 size={16} />
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Candidates" value={job.candidates.length} icon={Users} />
        <StatCard label="Avg match" value={`${avg}%`} icon={BarChart3} />
        <StatCard label="Strong hires" value={job.candidates.filter((c) => c.note.recommendation === "Strong Hire").length} icon={Flame} />
        <StatCard label="Shortlisted" value={job.candidates.filter((c) => c.status === "shortlisted").length} emoji="✅" />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <SearchBar value={query} onChange={setQuery} placeholder="Search by name or skill…" />
            <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-sm text-zinc-300">
              <input type="checkbox" checked={blind} onChange={(e) => setBlind(e.target.checked)} className="accent-orange-500" />
              <EyeOff size={14} /> Blind screening
            </label>
            <Button size="sm" disabled={selected.length < 2} onClick={runCompare}>
              🪙 Compare ({selected.length})
            </Button>
          </div>
          <div className="flex flex-wrap gap-2">
            {FILTERS.map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`rounded-full px-3 py-1 text-xs capitalize transition ${filter === f ? "bg-orange-500 text-paper" : "bg-white/5 text-zinc-400 hover:text-white"}`}
              >
                {f}
              </button>
            ))}
          </div>

          {job.skipped?.length > 0 && (
            <p className="rounded-xl border border-yellow-500/20 bg-yellow-500/5 p-3 text-sm text-yellow-200">
              Skipped: {job.skipped.map((s) => `${s.filename} (${s.reason})`).join("; ")}
            </p>
          )}

          <motion.div layout className="space-y-3">
            {list.map((c) => (
              <CandidateCard
                key={c.id}
                candidate={c}
                displayName={nameOf(c)}
                blind={blind}
                selected={selected.includes(c.id)}
                onSelect={() => toggle(c.id)}
                onStatus={(s) => setStatus(c.id, s)}
              />
            ))}
            {!list.length && <EmptyState emoji="🔍" title="No candidates found" subtitle="Try a different filter or search." />}
          </motion.div>
        </div>

        <div className="space-y-6">
          <Card title="Score kaise bana?" subtitle="Weighted contribution per candidate (top 10)" icon={BarChart3}>
            <MatchChart candidates={job.candidates} nameOf={nameOf} />
          </Card>
          <AskPool jobId={job.id} blind={blind} nameMap={nameMap} />
        </div>
      </div>
    </div>
  );
}

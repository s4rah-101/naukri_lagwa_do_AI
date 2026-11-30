import { motion } from "framer-motion";
import { Briefcase, FileStack, Trophy, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import StatCard from "../../components/cards/StatCard";
import EmptyState from "../../components/common/EmptyState";
import Loader from "../../components/common/Loader";
import UploadBox from "../../components/common/UploadBox";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import Input from "../../components/ui/Input";
import { RECRUITER_LOADING_LINES } from "../../constants/app";
import { ROUTES } from "../../constants/routes";
import { errorMessage } from "../../services/api";
import { recruiterApi } from "../../services/recruiter";

const STEPS = ["Parsing resumes", "ATS scoring vs JD", "Semantic matching (MiniLM + ChromaDB)", "Recruiter notes"];

export default function RecruiterDashboard() {
  const navigate = useNavigate();
  const [jobs, setJobs] = useState(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [files, setFiles] = useState([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    recruiterApi.list().then(setJobs).catch(() => setJobs([]));
  }, []);

  const create = async () => {
    if (!title.trim() || description.trim().split(/\s+/).length < 15) return toast.error("Add a title and a job description of at least 15 words");
    if (!files.length) return toast.error("Please upload some resumes");
    setBusy(true);
    try {
      const job = await recruiterApi.createJob({ title, description, files });
      if (job.skipped.length) toast.warning(`${job.skipped.length} file(s) skip hui: ${job.skipped.map((s) => s.filename).join(", ")}`);
      navigate(ROUTES.job(job.id));
    } catch (err) {
      toast.error(errorMessage(err));
      setBusy(false);
    }
  };

  const total = jobs?.reduce((s, j) => s + j.candidates, 0) ?? 0;
  const shortlisted = jobs?.reduce((s, j) => s + j.shortlisted, 0) ?? 0;

  return (
    <div className="space-y-6">
      <Loader open={busy} lines={RECRUITER_LOADING_LINES} steps={STEPS} title="Screening resumes…" />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Open jobs" value={jobs?.length ?? "–"} icon={Briefcase} />
        <StatCard label="Resumes screened" value={total} icon={FileStack} />
        <StatCard label="Shortlisted" value={shortlisted} icon={Users} />
        <StatCard label="Best match" value={jobs?.length ? `${Math.max(...jobs.map((j) => j.top_match))}%` : "–"} icon={Trophy} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        <Card title="New job, new resumes" subtitle="One JD and up to 25 resumes. The AI ranks them and writes notes." icon={Briefcase}>
          <div className="space-y-4">
            <Input label="Job title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Backend Developer (Java) · Pune" />
            <Input
              textarea
              label="Job description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={"Must have: Java, Spring Boot, SQL...\nGood to have: Kafka, AWS...\n2+ years experience"}
              hint="Tip: lines marked 'Must have' or 'Required' carry more weight"
              className="[&_textarea]:min-h-36"
            />
            <UploadBox files={files} onChange={setFiles} multiple hint="PDF, DOCX, TXT · max 25 files · 5MB each" />
            <Button size="lg" className="w-full" onClick={create} loading={busy}>
              Start screening
            </Button>
          </div>
        </Card>

        <Card title="Your jobs" subtitle="Open one to see the ranked candidates" icon={Trophy}>
          {jobs === null ? (
            <div className="h-40 animate-pulse rounded-2xl bg-white/5" />
          ) : jobs.length ? (
            <div className="max-h-[640px] space-y-3 overflow-y-auto pr-1">
              {jobs.map((j, i) => (
                <motion.div key={j.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
                  <Link to={ROUTES.job(j.id)} className="block rounded-2xl border border-white/10 bg-white/[0.03] p-4 transition hover:border-orange-500/40 hover:bg-orange-500/5">
                    <p className="font-semibold text-white">{j.title}</p>
                    <p className="mt-1 text-sm text-zinc-400">
                      {j.candidates} candidates · {j.shortlisted} shortlisted · top match {j.top_match}%
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {j.skills.map((s) => (
                        <Badge key={s}>{s}</Badge>
                      ))}
                    </div>
                  </Link>
                </motion.div>
              ))}
            </div>
          ) : (
            <EmptyState emoji="🏏" title="No jobs yet" subtitle="Create your first job. Sample resumes are in backend/sample_data." />
          )}
        </Card>
      </div>
    </div>
  );
}

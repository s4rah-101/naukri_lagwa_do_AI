import clsx from "clsx";
import { AnimatePresence, motion } from "framer-motion";
import { RotateCcw, Send } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import Button from "../../../components/ui/Button";
import Card from "../../../components/ui/Card";
import ProgressRing from "../../../components/ui/ProgressRIng";
import { INTERVIEWERS } from "../../../constants/app";
import { errorMessage } from "../../../services/api";
import { candidateApi } from "../../../services/resume";

export default function MockInterview({ analysisId }) {
  const [session, setSession] = useState(null);
  const [answer, setAnswer] = useState("");
  const [busy, setBusy] = useState(false);
  const bottom = useRef(null);

  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [session?.turns?.length, busy]);

  const start = async (interviewer) => {
    setBusy(true);
    try {
      setSession(await candidateApi.startInterview(analysisId, interviewer));
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const send = async () => {
    if (!answer.trim()) return;
    setBusy(true);
    try {
      setSession(await candidateApi.answer(session.id, answer.trim()));
      setAnswer("");
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  if (!session) {
    return (
      <Card title="Mock interview 🎤" subtitle="Pick an interviewer. Every answer gets a score and feedback, and the next question adapts.">
        <div className="grid gap-3 md:grid-cols-3">
          {INTERVIEWERS.map((iv) => (
            <motion.button
              key={iv.id}
              whileHover={{ y: -4 }}
              whileTap={{ scale: 0.97 }}
              disabled={busy}
              onClick={() => start(iv.id)}
              className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 text-left transition hover:border-orange-500/40 hover:bg-orange-500/5 disabled:opacity-50"
            >
              <span className="text-4xl">{iv.emoji}</span>
              <p className="mt-2 font-semibold text-white">{iv.name}</p>
              <p className="text-sm text-zinc-400">{iv.tagline}</p>
            </motion.button>
          ))}
        </div>
      </Card>
    );
  }

  const info = session.interviewer_info;
  const done = session.status === "completed";
  const answered = session.turns.filter((t) => t.evaluation).length;

  return (
    <Card
      title={`${info.emoji} ${info.name}`}
      subtitle={`Question ${Math.min(answered + 1, session.max_questions)} of ${session.max_questions}`}
      action={
        <Button variant="ghost" size="sm" onClick={() => setSession(null)}>
          <RotateCcw size={14} /> New interview
        </Button>
      }
    >
      <div className="h-1.5 w-full rounded-full bg-zinc-800">
        <div className="h-full rounded-full bg-orange-500 transition-all" style={{ width: `${(answered / session.max_questions) * 100}%` }} />
      </div>

      <div className="mt-5 max-h-[560px] space-y-4 overflow-y-auto pr-1">
        <Bubble who="ai" emoji={info.emoji}>
          {session.greeting}
        </Bubble>
        {session.turns.map((t, i) => (
          <div key={i} className="space-y-4">
            <Bubble who="ai" emoji={info.emoji}>
              {t.question}
            </Bubble>
            {t.answer && <Bubble who="me">{t.answer}</Bubble>}
            {t.evaluation && <Evaluation ev={t.evaluation} />}
          </div>
        ))}
        {busy && (
          <Bubble who="ai" emoji={info.emoji}>
            <span className="inline-flex gap-1">
              {[0, 1, 2].map((d) => (
                <motion.span key={d} className="h-2 w-2 rounded-full bg-zinc-400" animate={{ y: [0, -4, 0] }} transition={{ repeat: Infinity, duration: 0.8, delay: d * 0.15 }} />
              ))}
            </span>
          </Bubble>
        )}
        {done && session.report && <FinalReport report={session.report} />}
        <div ref={bottom} />
      </div>

      {!done && (
        <div className="mt-4 flex items-end gap-2">
          <textarea
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) send();
            }}
            placeholder="Type your answer… (Ctrl+Enter to send)"
            aria-label="Your answer"
            className="min-h-24 flex-1 resize-y rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-white placeholder:text-zinc-500 outline-none focus:border-orange-500/60"
          />
          <Button onClick={send} loading={busy} disabled={!answer.trim()} aria-label="Send answer" className="h-12">
            <Send size={18} />
          </Button>
        </div>
      )}
    </Card>
  );
}

function Bubble({ who, emoji, children }) {
  const me = who === "me";
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className={clsx("flex gap-3", me && "flex-row-reverse")}>
      <div className={clsx("flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-lg", me ? "bg-orange-500/20" : "bg-white/10")}>
        {me ? "🙋" : emoji}
      </div>
      <div
        className={clsx(
          "max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm",
          me ? "rounded-tr-sm bg-orange-500/15 text-orange-50" : "rounded-tl-sm bg-white/5 text-zinc-100",
        )}
      >
        {children}
      </div>
    </motion.div>
  );
}

function Evaluation({ ev }) {
  const [open, setOpen] = useState(false);
  const tone = ev.score >= 8 ? "text-green-400" : ev.score >= 5 ? "text-yellow-300" : "text-red-400";
  return (
    <div className="ml-12 rounded-2xl border border-white/10 bg-black/30 p-4 text-sm">
      <div className="flex items-center gap-3">
        <span className={clsx("text-2xl font-black", tone)}>{ev.score}/10</span>
        <span className="italic text-zinc-300">"{ev.reaction}"</span>
      </div>
      <p className="mt-2 text-zinc-400">{ev.feedback}</p>
      <button onClick={() => setOpen(!open)} className="mt-2 text-xs font-medium text-orange-400 hover:text-orange-300">
        {open ? "Hide" : "Show"} better answer outline
      </button>
      <AnimatePresence>
        {open && (
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="mt-2 whitespace-pre-wrap rounded-xl bg-green-500/5 p-3 text-zinc-300">
            {ev.better_answer}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}

function FinalReport({ report }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="flex flex-col items-center gap-4 rounded-2xl border border-orange-500/30 bg-orange-500/10 p-6 text-center sm:flex-row sm:text-left"
    >
      <ProgressRing value={report.average * 10} size={96} stroke={9} label="avg ×10" />
      <div>
        <p className="font-desi text-2xl font-bold text-white">{report.verdict}</p>
        <p className="text-sm text-zinc-300">
          {report.answered} answers · average {report.average}/10
        </p>
        {report.best && <p className="mt-1 text-sm text-zinc-400">Best answer on: "{report.best}"</p>}
      </div>
    </motion.div>
  );
}

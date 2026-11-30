import clsx from "clsx";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, Check, ChevronDown, CircleHelp, Copy, Pause, ThumbsUp, X } from "lucide-react";
import { useState } from "react";
import { CANDIDATE_STATUS, RECOMMENDATION } from "../../constants/app";
import Badge from "../ui/Badge";

const MEDALS = ["🥇", "🥈", "🥉"];
const COMPONENTS = [
  ["skills", "Skills"],
  ["semantic", "Semantic"],
  ["experience", "Experience"],
  ["quality", "ATS quality"],
];

export default function CandidateCard({ candidate: c, displayName, blind, selected, onSelect, onStatus }) {
  const [open, setOpen] = useState(false);
  const rec = RECOMMENDATION[c.note.recommendation];
  const status = CANDIDATE_STATUS[c.status];
  // blind screening: AI-written notes can mention the real name (full or partial), so mask every name token
  const hide = (text) => {
    if (!blind || !c.profile.name) return text;
    const parts = c.profile.name.split(/\s+/).filter((p) => p.length > 1);
    return parts.reduce((t, p) => t.replaceAll(p, "").trim(), text.replaceAll(c.profile.name, displayName)).replace(/\s{2,}/g, " ");
  };

  return (
    <motion.div
      layout
      className={clsx(
        "desi-card rounded-2xl border bg-surface/90 transition",
        selected ? "border-orange-500/60 ring-1 ring-orange-500/30" : "border-white/10",
        c.status === "rejected" && "opacity-60",
      )}
    >
      <div className="flex flex-wrap items-center gap-4 p-4">
        <label className="flex cursor-pointer items-center" title="Select to compare">
          <input type="checkbox" checked={selected} onChange={onSelect} className="h-4 w-4 accent-orange-500" />
        </label>
        <div className="w-10 text-center text-2xl font-black text-zinc-400">{MEDALS[c.rank - 1] ?? `#${c.rank}`}</div>

        <div className="min-w-0 flex-1 basis-48">
          <div className="flex flex-wrap items-center gap-2">
            <p className="truncate font-semibold text-white">{displayName}</p>
            {c.duplicate && (
              <Badge tone="yellow">
                <Copy size={12} /> Duplicate
              </Badge>
            )}
            <span className={clsx("rounded-full px-2 py-0.5 text-xs", status.cls)}>{status.label}</span>
          </div>
          <p className="truncate text-sm text-zinc-400">
            {blind ? "Details hidden (blind screening)" : `${c.profile.location || "Location n/a"} · ${c.profile.years_experience || 0} yrs`}
          </p>
          <p className="mt-1 text-sm italic text-orange-200/80">"{hide(c.note.one_liner)}"</p>
        </div>

        <div className="hidden w-48 space-y-1 md:block">
          {COMPONENTS.map(([k, label]) => (
            <div key={k} className="flex items-center gap-2 text-xs text-zinc-400">
              <span className="w-20 shrink-0">{label}</span>
              <div className="h-1.5 flex-1 rounded-full bg-zinc-800">
                <div className="h-full rounded-full bg-orange-500" style={{ width: `${c.match.components[k]}%` }} />
              </div>
              <span className="w-7 text-right text-zinc-300">{c.match.components[k]}</span>
            </div>
          ))}
        </div>

        <div className="text-center">
          <p className="text-3xl font-black text-white">{c.match.overall}%</p>
          <Badge color={rec.color}>
            {rec.icon} {c.note.recommendation}
          </Badge>
        </div>

        <button
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          aria-label="Toggle recruiter notes"
          className="rounded-lg p-2 text-zinc-400 hover:bg-white/5 hover:text-white"
        >
          <ChevronDown size={20} className={clsx("transition", open && "rotate-180")} />
        </button>
      </div>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }} className="overflow-hidden">
            <div className="grid gap-5 border-t border-white/10 p-5 md:grid-cols-3">
              <div className="md:col-span-3">
                <p className="text-sm text-zinc-300">{hide(c.note.summary)}</p>
              </div>
              <NoteList title="Strengths" icon={ThumbsUp} items={c.note.strengths.map(hide)} tone="text-green-400" />
              <NoteList title="Concerns" icon={AlertTriangle} items={c.note.concerns.map(hide)} tone="text-yellow-300" />
              <NoteList title="Interview focus" icon={CircleHelp} items={c.note.interview_focus.map(hide)} tone="text-blue-300" />
              <div className="flex flex-wrap gap-2 md:col-span-3">
                {c.match.must_have_hit.map((s) => (
                  <Badge key={s} tone="green">✓ {s}</Badge>
                ))}
                {c.match.must_have_missing.map((s) => (
                  <Badge key={s} tone="red">✗ {s}</Badge>
                ))}
              </div>
              {!blind && (
                <p className="text-xs text-zinc-500 md:col-span-3">
                  {c.profile.email} · {c.profile.phone} · {c.filename} · ATS {c.ats.score}/100
                </p>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex flex-wrap gap-2 border-t border-white/5 px-4 py-3">
        <StatusButton active={c.status === "shortlisted"} onClick={() => onStatus("shortlisted")} icon={Check} label="Shortlist" cls="hover:text-green-400" />
        <StatusButton active={c.status === "on_hold"} onClick={() => onStatus("on_hold")} icon={Pause} label="Hold" cls="hover:text-yellow-300" />
        <StatusButton active={c.status === "rejected"} onClick={() => onStatus("rejected")} icon={X} label="Reject" cls="hover:text-red-400" />
      </div>
    </motion.div>
  );
}

function NoteList({ title, icon: Icon, items, tone }) {
  return (
    <div>
      <p className={clsx("mb-2 flex items-center gap-2 text-sm font-semibold", tone)}>
        <Icon size={16} /> {title}
      </p>
      <ul className="space-y-1.5 text-sm text-zinc-300">
        {items.map((s) => (
          <li key={s} className="leading-snug">• {s}</li>
        ))}
      </ul>
    </div>
  );
}

function StatusButton({ active, onClick, icon: Icon, label, cls }) {
  return (
    <button
      onClick={onClick}
      className={clsx(
        "flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm transition",
        active ? "bg-white/10 text-white" : clsx("text-zinc-400 hover:bg-white/5", cls),
      )}
    >
      <Icon size={14} /> {label}
    </button>
  );
}

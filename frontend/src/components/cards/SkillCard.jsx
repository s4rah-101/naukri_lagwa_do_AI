import clsx from "clsx";

/** Chip list of skills; `variant` = have | missing | neutral. */
export default function SkillCard({ title, skills, variant = "neutral", empty = "—" }) {
  const cls = {
    have: "border-green-500/25 bg-green-500/10 text-green-300",
    missing: "border-dashed border-red-500/35 bg-red-500/5 text-red-300",
    neutral: "border-white/10 bg-white/5 text-zinc-300",
  }[variant];
  return (
    <div>
      {title && <p className="mb-2 text-sm font-medium text-zinc-400">{title}</p>}
      <div className="flex flex-wrap gap-2">
        {skills?.length ? (
          skills.map((s) => (
            <span key={s} className={clsx("rounded-full border px-3 py-1 text-sm", cls)}>
              {variant === "missing" ? "+ " : variant === "have" ? "✓ " : ""}
              {s}
            </span>
          ))
        ) : (
          <span className="text-sm text-zinc-500">{empty}</span>
        )}
      </div>
    </div>
  );
}

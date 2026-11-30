import clsx from "clsx";

const field =
  "w-full rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-white placeholder:text-zinc-500 outline-none transition focus:border-orange-500/60 focus:ring-2 focus:ring-orange-500/20";

export default function Input({ label, hint, error, textarea = false, select = false, className, children, ...props }) {
  const Tag = textarea ? "textarea" : select ? "select" : "input";
  return (
    <label className={clsx("block", className)}>
      {label && <span className="mb-1.5 block text-sm font-medium text-zinc-300">{label}</span>}
      <Tag className={clsx(field, textarea && "min-h-28 resize-y", select && "appearance-none")} {...props}>
        {children}
      </Tag>
      {error ? (
        <span className="mt-1 block text-xs text-red-400">{error}</span>
      ) : (
        hint && <span className="mt-1 block text-xs text-zinc-500">{hint}</span>
      )}
    </label>
  );
}

export default function EmptyState({ emoji = "🫙", title, subtitle, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 px-6 py-12 text-center">
      <div className="mb-3 text-5xl">{emoji}</div>
      <h3 className="font-desi text-xl font-bold text-white">{title}</h3>
      {subtitle && <p className="mt-1 max-w-sm text-sm text-zinc-400">{subtitle}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

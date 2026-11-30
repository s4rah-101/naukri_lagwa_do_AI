export default function StatCard({ label, value, hint, icon: Icon, emoji }) {
  return (
    <div className="desi-card rounded-2xl border border-white/10 bg-surface/90 p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-zinc-400">{label}</p>
        {Icon ? <Icon size={18} className="text-orange-400" /> : emoji && <span className="text-lg">{emoji}</span>}
      </div>
      <p className="mt-2 text-3xl font-black tracking-tight text-white">{value}</p>
      {hint && <p className="mt-1 text-xs text-zinc-500">{hint}</p>}
    </div>
  );
}

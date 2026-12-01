/** Shared themed tooltip for Recharts: text uses ink tokens, the colour swatch carries identity. */
export default function ChartTooltip({ active, payload, label, unit = "", labelFormatter }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-white/10 bg-base-2/95 px-3 py-2 text-xs shadow-xl">
      {label !== undefined && <p className="mb-1 font-semibold text-zinc-100">{labelFormatter ? labelFormatter(label) : label}</p>}
      {payload.map((p) => (
        <p key={p.dataKey} className="flex items-center gap-2 text-zinc-300">
          <span className="h-2.5 w-2.5 rounded-sm" style={{ background: p.color || p.payload?.fill }} />
          <span>{p.name}:</span>
          <span className="font-semibold text-white">
            {p.value ?? "–"}
            {unit}
          </span>
        </p>
      ))}
    </div>
  );
}

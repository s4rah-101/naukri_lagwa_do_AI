const COLORS = {
  React: "bg-blue-100 text-blue-700",
  Python: "bg-green-100 text-green-700",
  FastAPI: "bg-orange-100 text-orange-700",
  LLM: "bg-purple-100 text-purple-700",
  MongoDB: "bg-emerald-100 text-emerald-700",
};

export default function SkillChip({ skill }) {
  return (
    <span
      className={`px-4 py-2 rounded-full text-sm font-semibold ${
        COLORS[skill] || "bg-slate-100"
      }`}
    >
      {skill}
    </span>
  );
}
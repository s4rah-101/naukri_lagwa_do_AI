import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { CHART } from "../../constants/colors";
import ChartTooltip from "./ChartTooltip";

// mirrors backend ranking_service.WEIGHTS
const PARTS = [
  { key: "skills", name: "Skill match (40%)", weight: 0.4 },
  { key: "semantic", name: "Semantic fit (25%)", weight: 0.25 },
  { key: "experience", name: "Experience (15%)", weight: 0.15 },
  { key: "quality", name: "Resume quality (20%)", weight: 0.2 },
];

/** Stacked bars: how each candidate's overall match score is built. */
export default function MatchChart({ candidates, nameOf }) {
  const data = candidates.slice(0, 10).map((c) => {
    const row = { name: nameOf(c) };
    PARTS.forEach((p) => (row[p.key] = Math.round(c.match.components[p.key] * p.weight)));
    return row;
  });
  return (
    <div className="w-full" style={{ height: 70 + data.length * 34 }}>
      <ResponsiveContainer>
        <BarChart data={data} layout="vertical" margin={{ left: 8, right: 16, top: 0, bottom: 0 }} barCategoryGap={8}>
          <CartesianGrid horizontal={false} stroke={CHART.grid} />
          <XAxis type="number" domain={[0, 100]} tick={{ fill: CHART.axis, fontSize: 11 }} axisLine={false} tickLine={false} />
          <YAxis type="category" dataKey="name" width={120} tick={{ fill: CHART.muted, fontSize: 12 }} axisLine={false} tickLine={false} />
          <Tooltip cursor={{ fill: "rgba(255,255,255,0.03)" }} content={<ChartTooltip unit=" pts" />} />
          <Legend verticalAlign="top" height={36} iconType="square" itemSorter={null} wrapperStyle={{ fontSize: 12, color: CHART.muted }} />
          {PARTS.map((p, i) => (
            <Bar
              key={p.key}
              dataKey={p.key}
              name={p.name}
              stackId="m"
              fill={CHART.series[i]}
              stroke={CHART.surface}
              strokeWidth={2}
              radius={i === PARTS.length - 1 ? [0, 4, 4, 0] : 0}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

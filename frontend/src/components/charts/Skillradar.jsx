import { PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer, Tooltip } from "recharts";
import { CHART } from "../../constants/colors";
import ChartTooltip from "./ChartTooltip";

/** Radar of 0-100 values. data: [{ axis, value }] */
export default function SkillRadar({ data, name = "Score", height = 280 }) {
  return (
    <div className="w-full" style={{ height }}>
      <ResponsiveContainer>
        <RadarChart data={data} outerRadius="72%">
          <PolarGrid stroke={CHART.grid} />
          <PolarAngleAxis dataKey="axis" tick={{ fill: CHART.muted, fontSize: 11 }} />
          <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
          <Tooltip content={<ChartTooltip unit="%" />} />
          <Radar name={name} dataKey="value" stroke={CHART.single} strokeWidth={2} fill={CHART.single} fillOpacity={0.22} dot={{ r: 4, fill: CHART.single }} />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}

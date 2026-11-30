import { motion } from "framer-motion";
import { Activity, AlertTriangle, Brain, Database, FileStack, Gauge, Lightbulb, MapPin, Scale, Sparkles, Target, Trash2, TrendingUp, Users } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { toast } from "sonner";
import StatCard from "../../components/cards/StatCard";
import ChartTooltip from "../../components/charts/ChartTooltip";
import SkillRadar from "../../components/charts/Skillradar";
import EmptyState from "../../components/common/EmptyState";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import Spinner from "../../components/ui/Spinner";
import { RECOMMENDATION, TIERS } from "../../constants/app";
import { CHART } from "../../constants/colors";
import { errorMessage } from "../../services/api";
import { adminApi } from "../../services/recruiter";

const axisProps = { tick: { fill: CHART.axis, fontSize: 11 }, axisLine: false, tickLine: false };
const shortDate = (d) => new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short" });

function HBar({ data, dataKey, nameKey, name, unit = "", height }) {
  return (
    <div style={{ height: height ?? 40 + data.length * 30 }}>
      <ResponsiveContainer>
        <BarChart data={data} layout="vertical" margin={{ left: 0, right: 44, top: 0, bottom: 0 }} barCategoryGap={6}>
          <XAxis type="number" hide />
          <YAxis type="category" dataKey={nameKey} width={150} tick={{ fill: CHART.muted, fontSize: 12 }} axisLine={false} tickLine={false} />
          <Tooltip cursor={{ fill: "rgba(255,255,255,0.03)" }} content={<ChartTooltip unit={unit} />} />
          <Bar dataKey={dataKey} name={name} fill={CHART.single} radius={[0, 4, 4, 0]}>
            <LabelList dataKey={dataKey} position="right" fill={CHART.text} fontSize={11} formatter={(v) => `${v}${unit}`} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Segmented bar for status-coloured categories: always labelled, never colour-alone. */
function StatusSplit({ items }) {
  const total = items.reduce((s, i) => s + i.count, 0) || 1;
  return (
    <div>
      <div className="flex h-4 w-full gap-0.5 overflow-hidden rounded-full">
        {items.map((i) =>
          i.count ? <div key={i.label} title={`${i.label}: ${i.count}`} style={{ width: `${(100 * i.count) / total}%`, background: i.color }} /> : null,
        )}
      </div>
      <ul className="mt-4 space-y-2 text-sm">
        {items.map((i) => (
          <li key={i.label} className="flex items-center gap-2 text-zinc-300">
            <span className="h-3 w-3 shrink-0 rounded-sm" style={{ background: i.color }} />
            <span className="flex-1 truncate">
              {i.icon} {i.label}
            </span>
            <span className="font-semibold text-white">{i.count}</span>
            <span className="w-10 text-right text-xs text-zinc-500">{Math.round((100 * i.count) / total)}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function PlacementCell() {
  const [data, setData] = useState(null);
  const [system, setSystem] = useState(null);
  const [includeDemo, setIncludeDemo] = useState(true);
  const [busy, setBusy] = useState("");

  const load = useCallback(() => {
    adminApi.overview(includeDemo).then(setData).catch((err) => toast.error(errorMessage(err)));
  }, [includeDemo]);

  useEffect(load, [load]);
  useEffect(() => {
    adminApi.system().then(setSystem).catch(() => {});
  }, []);

  const seed = async () => {
    setBusy("seed");
    try {
      const r = await adminApi.seed(80);
      toast.success(`${r.analyses} demo resumes + ${r.jobs} demo jobs ready! 🎉`);
      load();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy("");
    }
  };

  const clear = async () => {
    setBusy("clear");
    try {
      await adminApi.clearSeed();
      toast.success("Demo data removed");
      load();
    } finally {
      setBusy("");
    }
  };

  if (!data) {
    return (
      <div className="flex justify-center py-24 text-orange-400">
        <Spinner size={32} />
      </div>
    );
  }
  const t = data.totals;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-desi text-3xl text-white">Placement Cell report</h2>
          <p className="text-zinc-400">Insights from every analysed resume and every job.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-sm text-zinc-300">
            <input type="checkbox" checked={includeDemo} onChange={(e) => setIncludeDemo(e.target.checked)} className="accent-orange-500" />
            Include demo data
          </label>
          <Button variant="secondary" onClick={seed} loading={busy === "seed"}>
            <Sparkles size={16} /> Seed demo data
          </Button>
          <Button variant="danger" onClick={clear} loading={busy === "clear"} aria-label="Clear demo data">
            <Trash2 size={16} />
          </Button>
        </div>
      </div>

      {t.resumes === 0 ? (
        <EmptyState
          emoji="📭"
          title="No data yet"
          subtitle="Wait for candidates to upload resumes, or seed demo data (synthetic resumes, real pipeline)."
          action={<Button onClick={seed} loading={busy === "seed"}>Seed demo data ✨</Button>}
        />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatCard label="Resumes analysed" value={t.resumes} hint={`${t.candidate_analyses} candidate · ${t.screened} recruiter`} icon={FileStack} />
            <StatCard label="Average ATS" value={t.avg_ats} hint="out of 100" icon={Gauge} />
            <StatCard label="Shortlist-ready" value={`${t.shortlist_ready_pct}%`} hint="ATS score 70+" icon={Target} />
            <StatCard label="Users" value={Object.values(t.users).reduce((a, b) => a + b, 0)} hint={Object.entries(t.users).map(([k, v]) => `${v} ${k}`).join(" · ")} icon={Users} />
          </div>

          <Card title="Today's headlines" subtitle="Auto-generated from the aggregates" icon={Lightbulb}>
            <ul className="grid gap-3 md:grid-cols-2">
              {data.insights.map((s, i) => (
                <motion.li
                  key={s}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.08 }}
                  className="rounded-xl border border-orange-500/15 bg-orange-500/5 p-3 text-sm text-zinc-200"
                >
                  {s}
                </motion.li>
              ))}
            </ul>
          </Card>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card title="ATS score distribution" subtitle="How many resumes fall in each band" icon={Activity}>
              <div className="h-64">
                <ResponsiveContainer>
                  <BarChart data={data.score_distribution} margin={{ left: -16, right: 8, top: 16 }}>
                    <CartesianGrid vertical={false} stroke={CHART.grid} />
                    <XAxis dataKey="bucket" {...axisProps} />
                    <YAxis allowDecimals={false} {...axisProps} />
                    <Tooltip cursor={{ fill: "rgba(255,255,255,0.03)" }} content={<ChartTooltip />} />
                    <Bar dataKey="count" name="Resumes" fill={CHART.single} radius={[4, 4, 0, 0]}>
                      <LabelList dataKey="count" position="top" fill={CHART.text} fontSize={11} />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card title="ATS trend (last 30 days)" subtitle="Daily average score" icon={TrendingUp}>
              <div className="h-64">
                <ResponsiveContainer>
                  <LineChart data={data.trend} margin={{ left: -16, right: 12, top: 16 }}>
                    <CartesianGrid vertical={false} stroke={CHART.grid} />
                    <XAxis dataKey="date" tickFormatter={shortDate} minTickGap={24} {...axisProps} />
                    <YAxis domain={[0, 100]} {...axisProps} />
                    <Tooltip cursor={{ stroke: CHART.axis, strokeDasharray: "3 3" }} content={<ChartTooltip labelFormatter={shortDate} />} />
                    <Line type="monotone" dataKey="avg" name="Avg ATS" stroke={CHART.single} strokeWidth={2} dot={false} activeDot={{ r: 5 }} connectNulls />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card title="What the market wants" subtitle="Skill demand (% of JDs) vs supply (% of resumes): biggest gaps first" icon={Scale}>
              {data.demand_gap.length ? (
                <div style={{ height: 80 + data.demand_gap.length * 44 }}>
                  <ResponsiveContainer>
                    <BarChart data={data.demand_gap} layout="vertical" margin={{ left: 0, right: 40 }} barGap={2} barCategoryGap={10}>
                      <CartesianGrid horizontal={false} stroke={CHART.grid} />
                      <XAxis type="number" domain={[0, 100]} unit="%" {...axisProps} />
                      <YAxis type="category" dataKey="skill" width={130} tick={{ fill: CHART.muted, fontSize: 12 }} axisLine={false} tickLine={false} />
                      <Tooltip cursor={{ fill: "rgba(255,255,255,0.03)" }} content={<ChartTooltip unit="%" />} />
                      <Legend verticalAlign="top" height={32} iconType="square" itemSorter={null} wrapperStyle={{ fontSize: 12 }} />
                      <Bar dataKey="demand" name="Demand (JDs)" fill={CHART.series[0]} radius={[0, 4, 4, 0]} />
                      <Bar dataKey="supply" name="Supply (resumes)" fill={CHART.series[1]} radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <EmptyState emoji="📋" title="No job descriptions yet" subtitle="Demand appears once recruiters post jobs." />
              )}
            </Card>

            <Card title="Sabse common resume galtiyan" subtitle="% of resumes with each issue" icon={AlertTriangle}>
              <HBar data={data.weaknesses} dataKey="pct" nameKey="label" name="Resumes" unit="%" />
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <Card title="Top skills (supply)" subtitle="Most common skills across resumes" icon={Brain} className="lg:col-span-1">
              <HBar data={data.top_skills.slice(0, 10)} dataKey="count" nameKey="skill" name="Resumes" />
            </Card>
            <Card title="ATS dimension health" subtitle="Average % of max, all resumes" icon={Gauge}>
              <SkillRadar data={data.dimensions.map((d) => ({ axis: d.dimension, value: d.avg }))} name="Avg" height={300} />
            </Card>
            <div className="space-y-6">
              <Card title="Verdict tiers">
                <StatusSplit items={data.tiers.map((x) => ({ label: TIERS[x.tier].label, icon: TIERS[x.tier].icon, color: TIERS[x.tier].color, count: x.count }))} />
              </Card>
              <Card title="Recruiter recommendations">
                <StatusSplit items={data.recommendations.map((x) => ({ label: x.label, icon: RECOMMENDATION[x.label].icon, color: RECOMMENDATION[x.label].color, count: x.count }))} />
              </Card>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card title="Target roles" subtitle="Detected or chosen role per resume" icon={Target}>
              <HBar data={data.roles} dataKey="count" nameKey="role" name="Resumes" />
            </Card>
            <Card title="Cities" subtitle="Where the talent is" icon={MapPin}>
              <HBar data={data.cities} dataKey="count" nameKey="city" name="Resumes" />
            </Card>
          </div>
        </>
      )}

      {system && (
        <Card title="System status" icon={Database}>
          <div className="flex flex-wrap gap-2">
            <Badge tone={system.llm.enabled ? "green" : "yellow"}>LLM: {system.llm.enabled ? system.llm.model : "disabled (heuristic engine)"}</Badge>
            <Badge tone="blue">Embeddings: {system.embeddings}</Badge>
            <Badge>Store: {system.store}</Badge>
            <Badge>LLM calls: {system.llm.calls} · failures: {system.llm.failures}</Badge>
          </div>
          {system.llm.last_error && <p className="mt-3 font-mono text-xs text-red-300">Last LLM error: {system.llm.last_error}</p>}
        </Card>
      )}
    </div>
  );
}

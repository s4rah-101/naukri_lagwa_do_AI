import {
  CheckCircle2,
  Sparkles,
  FileText,
  TrendingUp,
} from "lucide-react";

export default function DashboardPreview() {
  return (
    <div className="relative w-full">

      {/* Glow */}
      <div className="absolute inset-0 rounded-3xl bg-orange-500/20 blur-3xl" />

      <div
className="desi-card 
w-full
rounded-3xl
border border-white/10
bg-surface/90
backdrop-blur-xl
p-8
shadow-2xl
"
>

        {/* Header */}
        <div className="flex items-center justify-between mb-6">

          <div>
            <p className="text-sm text-zinc-400">
              Resume Intelligence
            </p>

            <h2 className="text-2xl font-bold text-white">
              AI Analysis
            </h2>
          </div>

          <div className="w-28 h-28 rounded-full border-[8px] border-orange-500 flex flex-col items-center justify-center">

            <h1 className="text-4xl font-bold text-white">
              94%
            </h1>

            <p className="text-sm text-zinc-400">
              ATS
            </p>

          </div>

        </div>

        {/* Resume Quality */}

        <div className="space-y-5">

          <Metric
            title="Resume Quality"
            value="92%"
            width="92%"
          />

          <Metric
            title="Keyword Match"
            value="88%"
            width="88%"
          />

          <Metric
            title="Interview Ready"
            value="81%"
            width="81%"
          />

        </div>

        {/* Skills */}

        <div className="mt-8">

          <div className="flex items-center gap-2 mb-4">

            <Sparkles
              size={18}
              className="text-orange-400"
            />

            <h3 className="font-semibold text-white">
              Skills Detected
            </h3>

          </div>

          <div className="flex flex-wrap gap-2">

            {[
              "React",
              "Node.js",
              "MongoDB",
              "FastAPI",
              "Python",
              "TensorFlow",
              "Git",
              "Docker",
            ].map((skill) => (
              <span
                key={skill}
                className="px-3 py-1 rounded-full bg-white/5 border border-white/10 text-sm text-zinc-300"
              >
                {skill}
              </span>
            ))}

          </div>

        </div>

        {/* Suggestions */}

        <div className="mt-8">

          <div className="flex items-center gap-2 mb-4">

            <FileText
              size={18}
              className="text-orange-400"
            />

            <h3 className="text-white font-semibold">
              AI Suggestions
            </h3>

          </div>

          <div className="space-y-3">

            <Suggestion>
              Add measurable project achievements.
            </Suggestion>

            <Suggestion>
              Increase ATS keyword density.
            </Suggestion>

            <Suggestion>
              Mention deployment links.
            </Suggestion>

            <Suggestion>
              Add impact metrics.
            </Suggestion>

          </div>

        </div>

        {/* Weekly Progress */}

        <div className="mt-8">

          <div className="flex items-center gap-2 mb-4">

            <TrendingUp
              size={18}
              className="text-orange-400"
            />

            <h3 className="text-white font-semibold">
              Weekly Resume Score
            </h3>

          </div>

          <div className="flex items-end justify-between h-36">

            {[40, 55, 48, 70, 82, 90, 94].map((v, i) => (

              <div
                key={i}
                className="w-7 rounded-t-xl bg-linear-to-t from-orange-600 to-orange-400"
                style={{
                  height: `${v}%`,
                }}
              />

            ))}

          </div>

        </div>

      </div>

    </div>
  );
}

function Metric({ title, value, width }) {
  return (
    <div>

      <div className="flex justify-between text-sm text-zinc-300 mb-2">

        <span>{title}</span>

        <span>{value}</span>

      </div>

      <div className="h-3 rounded-full bg-zinc-800 overflow-hidden">

        <div
          className="h-full rounded-full bg-linear-to-r from-orange-500 to-orange-400"
          style={{ width }}
        />

      </div>

    </div>
  );
}

function Suggestion({ children }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-4 py-3">

      <CheckCircle2
        size={18}
        className="text-green-400"
      />

      <span className="text-zinc-300 text-sm">
        {children}
      </span>

    </div>
  );
}
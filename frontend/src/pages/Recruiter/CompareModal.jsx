import clsx from "clsx";
import { motion } from "framer-motion";
import { Crown } from "lucide-react";
import Badge from "../../components/ui/Badge";
import Modal from "../../components/ui/Modal";
import Spinner from "../../components/ui/Spinner";

export default function CompareModal({ open, onClose, result, nameOf }) {
  return (
    <Modal open={open} onClose={onClose} title="Compare candidates" wide>
      {!result ? (
        <div className="flex flex-col items-center gap-3 py-16 text-zinc-400">
          <Spinner size={28} className="text-orange-400" />
          Comparing candidates side by side…
        </div>
      ) : (
        <div className="space-y-6">
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="rounded-2xl border border-yellow-500/30 bg-linear-to-r from-yellow-500/10 to-orange-500/10 p-5"
          >
            <p className="flex items-center gap-2 font-desi text-2xl font-bold text-yellow-200">
              <Crown size={22} /> {nameOf(result.candidates[result.winner_index])}
            </p>
            <p className="mt-2 text-zinc-200">{result.verdict}</p>
            <Badge tone={result.engine?.includes("heuristic") ? "yellow" : "green"} className="mt-3">
              ⚙️ {result.engine}
            </Badge>
          </motion.div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-sm">
              <thead>
                <tr className="border-b border-white/10 text-left text-zinc-400">
                  <th className="py-2 pr-4 font-medium">Dimension</th>
                  {result.candidates.map((c, i) => (
                    <th key={c.id} className={clsx("py-2 pr-4 font-semibold", i === result.winner_index ? "text-yellow-200" : "text-white")}>
                      {i === result.winner_index && "👑 "}
                      {nameOf(c)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {result.rows.map((r) => (
                  <tr key={r.dimension} className="border-b border-white/5">
                    <td className="py-2.5 pr-4 text-zinc-400">{r.dimension}</td>
                    {r.values.map((v, i) => (
                      <td key={i} className={clsx("py-2.5 pr-4", i === r.best_index ? "font-semibold text-green-300" : "text-zinc-200")}>
                        {v} {i === r.best_index && "✓"}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="space-y-2">
            {result.pick_if.map((p) => (
              <li key={p} className="rounded-xl border border-white/10 bg-white/[0.03] p-3 text-sm text-zinc-300">
                👉 {p}
              </li>
            ))}
          </ul>
        </div>
      )}
    </Modal>
  );
}

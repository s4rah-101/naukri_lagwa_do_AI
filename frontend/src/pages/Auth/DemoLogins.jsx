import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "../../context/AuthContext";
import { HOME_BY_ROLE } from "../../constants/routes";
import { errorMessage } from "../../services/api";

const DEMOS = [
  { role: "candidate", emoji: "🎓", label: "Candidate" },
  { role: "recruiter", emoji: "💼", label: "Recruiter" },
  { role: "admin", emoji: "📊", label: "Placement Cell" },
];

export default function DemoLogins() {
  const { demoLogin } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState("");

  const go = async (role) => {
    setBusy(role);
    try {
      const user = await demoLogin(role);
      toast.success(`स्वागत है, ${user.name}!`);
      navigate(HOME_BY_ROLE[user.role]);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy("");
    }
  };

  return (
    <div>
      <div className="my-6 flex items-center gap-3 text-xs uppercase tracking-wider text-zinc-500">
        <span className="h-px flex-1 bg-white/10" /> or try a demo account <span className="h-px flex-1 bg-white/10" />
      </div>
      <div className="grid grid-cols-3 gap-2">
        {DEMOS.map((d) => (
          <button
            key={d.role}
            onClick={() => go(d.role)}
            disabled={Boolean(busy)}
            className="rounded-xl border border-white/10 bg-white/5 px-2 py-3 text-center transition hover:border-orange-500/40 hover:bg-orange-500/10 disabled:opacity-50"
          >
            <span className="block text-2xl">{busy === d.role ? "⏳" : d.emoji}</span>
            <span className="mt-1 block text-xs font-medium text-zinc-300">{d.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

import clsx from "clsx";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "../../context/AuthContext";
import { HOME_BY_ROLE, PORTALS } from "../../constants/routes";
import { errorMessage } from "../../services/api";

/** One-click demo accounts. Pass `roles` to offer only some portals (the login page offers just the chosen one). */
export default function DemoLogins({ roles }) {
  const { demoLogin } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState("");
  const demos = PORTALS.filter((p) => !roles || roles.includes(p.role));
  const single = demos.length === 1;

  const go = async (role) => {
    setBusy(role);
    try {
      const user = await demoLogin(role);
      toast.success(`स्वागत है, ${user.name}!`);
      navigate(HOME_BY_ROLE[role]);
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
      <div className={clsx("grid gap-2", single ? "grid-cols-1" : "grid-cols-3")}>
        {demos.map((d) => (
          <button
            key={d.role}
            onClick={() => go(d.role)}
            disabled={Boolean(busy)}
            className={clsx(
              "rounded-xl border border-white/10 bg-white/5 px-2 py-3 text-center transition hover:border-orange-500/40 hover:bg-orange-500/10 disabled:opacity-50",
              single && "flex items-center justify-center gap-2",
            )}
          >
            <span className={clsx(single ? "text-xl" : "block text-2xl")}>{busy === d.role ? "⏳" : d.emoji}</span>
            <span className={clsx("text-xs font-medium text-zinc-300", !single && "mt-1 block", single && "text-sm")}>
              {single ? `Explore the demo ${d.label} account` : d.label}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

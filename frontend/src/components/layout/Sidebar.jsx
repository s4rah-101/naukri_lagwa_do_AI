import clsx from "clsx";
import { BarChart3, Briefcase, FileSearch, LogOut } from "lucide-react";
import { NavLink } from "react-router-dom";
import Logo from "../common/Logo";
import { useAuth } from "../../context/AuthContext";
import { ROUTES } from "../../constants/routes";

const NAV = [
  { to: ROUTES.candidate, label: "Candidate Portal", hint: "Analyse your resume", icon: FileSearch, roles: ["candidate", "admin"] },
  { to: ROUTES.recruiter, label: "Recruiter Portal", hint: "Rank candidates", icon: Briefcase, roles: ["recruiter", "admin"] },
  { to: ROUTES.placementCell, label: "Placement Cell", hint: "Analytics & insights", icon: BarChart3, roles: ["admin"] },
];

export default function Sidebar({ open, onClose }) {
  const { user, logout } = useAuth();
  const items = NAV.filter((n) => n.roles.includes(user?.role));

  return (
    <>
      {open && <div className="fixed inset-0 z-40 bg-black/60 lg:hidden" onClick={onClose} />}
      <aside
        className={clsx(
          "fixed inset-y-0 left-0 z-50 flex w-72 flex-col overflow-hidden border-r border-gold/15 bg-base-2/95 p-5 backdrop-blur-xl transition-transform lg:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="jaali pointer-events-none absolute inset-0 opacity-[0.05]" />
        <div className="relative">
          <Logo />
        </div>
        <div className="ornament relative mt-6 opacity-70" />
        <nav className="relative mt-6 flex-1 space-y-1.5">
          {items.map(({ to, label, hint, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={onClose}
              className={({ isActive }) =>
                clsx(
                  "group relative flex items-center gap-3 overflow-hidden rounded-xl px-3 py-3 transition-all duration-300",
                  isActive
                    ? "bg-linear-to-r from-orange-500/20 via-purple-500/10 to-transparent text-white ring-1 ring-gold/30 before:absolute before:inset-y-2 before:left-0 before:w-1 before:rounded-full before:bg-linear-to-b before:from-yellow-400 before:to-orange-500"
                    : "text-zinc-400 hover:translate-x-1 hover:bg-white/5 hover:text-white",
                )
              }
            >
              <Icon size={20} className="shrink-0 text-orange-400 transition-transform duration-300 group-hover:scale-110" />
              <span>
                <span className="block font-medium">{label}</span>
                <span className="block text-xs text-zinc-500">{hint}</span>
              </span>
            </NavLink>
          ))}
        </nav>

        <div className="desi-card desi-border relative rounded-2xl border border-gold/25 bg-surface/60 p-4 text-sm text-zinc-300">
          <p className="text-sm font-semibold text-orange-300">
            Tip of the day · <span lang="hi" className="font-deva text-gold">सुझाव</span>
          </p>
          <p className="mt-1 text-zinc-400">Put a number in every bullet. Recruiters decide in about 7 seconds.</p>
        </div>

        <div className="desi-card relative mt-4 flex items-center gap-3 rounded-xl border border-gold/15 bg-surface/50 p-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-linear-to-br from-orange-500 to-purple-600 font-desi text-lg text-white ring-2 ring-gold/40">
            {user?.name?.[0] ?? "?"}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-white">{user?.name}</p>
            <p className="text-xs capitalize text-zinc-500">{user?.role}</p>
          </div>
          <button onClick={logout} aria-label="Logout" className="rounded-lg p-2 text-zinc-400 hover:bg-white/5 hover:text-red-400">
            <LogOut size={18} />
          </button>
        </div>
      </aside>
    </>
  );
}

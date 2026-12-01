import { motion } from "framer-motion";
import { ArrowLeft, ChevronRight } from "lucide-react";
import { useForm } from "react-hook-form";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import Button from "../../components/ui/Button";
import Input from "../../components/ui/Input";
import { useAuth } from "../../context/AuthContext";
import { HOME_BY_ROLE, PORTALS } from "../../constants/routes";
import AuthLayout from "../../layouts/AuthLayout";
import { errorMessage } from "../../services/api";
import DemoLogins from "./DemoLogins";

/** Two steps: pick the portal (kept in ?as= so Back works), then sign in to it. */
export default function Login() {
  const [params, setParams] = useSearchParams();
  const { state } = useLocation();
  const portal = PORTALS.find((p) => p.role === params.get("as"));
  // keep `state.from` (set by ProtectedRoute) across the step change
  const go = (next) => setParams(next, { state });

  if (!portal) {
    return (
      <AuthLayout title="Who's signing in?" subtitle="Pick your portal and we'll take you straight to your dashboard.">
        <PortalChoice onPick={(role) => go({ as: role })} />
        <p className="mt-6 text-center text-sm text-zinc-400">
          New here?{" "}
          <Link to="/register" className="font-medium text-orange-400 hover:text-orange-300">
            Create an account
          </Link>
        </p>
      </AuthLayout>
    );
  }
  return <LoginForm key={portal.role} portal={portal} onBack={() => go({})} />;
}

function PortalChoice({ onPick }) {
  return (
    <div className="space-y-3" role="list">
      {PORTALS.map((p, i) => (
        <motion.button
          key={p.role}
          type="button"
          role="listitem"
          onClick={() => onPick(p.role)}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 + i * 0.08 }}
          whileHover={{ x: 4 }}
          className="group flex w-full items-center gap-4 rounded-2xl border border-white/10 bg-white/5 p-4 text-left transition-colors hover:border-orange-500/50 hover:bg-orange-500/10"
        >
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-surface-2 text-2xl ring-1 ring-gold/25">{p.emoji}</span>
          <span className="min-w-0 flex-1">
            <span className="block font-semibold text-white">I'm signing in as {p.role === "admin" ? "the" : "a"} {p.label}</span>
            <span className="block text-sm text-zinc-400">{p.blurb}</span>
          </span>
          <ChevronRight size={20} className="shrink-0 text-zinc-500 transition group-hover:translate-x-1 group-hover:text-orange-400" />
        </motion.button>
      ))}
    </div>
  );
}

function LoginForm({ portal, onBack }) {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const home = HOME_BY_ROLE[portal.role];
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm();

  const onSubmit = async ({ email, password }) => {
    try {
      const user = await login(email, password, portal.role);
      toast.success(`Welcome back, ${user.name}!`);
      // only return to the page that bounced them here if it belongs to the portal they chose
      const from = location.state?.from;
      navigate(from?.startsWith(home) ? from : home, { replace: true });
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  return (
    <AuthLayout title={`${portal.label} sign in`} subtitle={portal.blurb}>
      <button type="button" onClick={onBack} className="mb-4 inline-flex items-center gap-1.5 rounded-full border border-gold/25 bg-gold/10 px-3 py-1 text-sm text-zinc-200 hover:border-gold/50">
        <ArrowLeft size={14} /> {portal.emoji} {portal.label} · change
      </button>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <Input
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          error={errors.email?.message}
          {...register("email", { required: "Please enter your email" })}
        />
        <Input
          label="Password"
          type="password"
          autoComplete="current-password"
          placeholder="••••••••"
          error={errors.password?.message}
          {...register("password", { required: "Please enter your password" })}
        />
        <Button type="submit" loading={isSubmitting} className="w-full">
          Log in to the {portal.label} portal
        </Button>
      </form>
      <DemoLogins roles={[portal.role]} />
      <p className="mt-6 text-center text-sm text-zinc-400">
        {portal.canRegister ? (
          <>
            New here?{" "}
            <Link to={`/register?as=${portal.role}`} className="font-medium text-orange-400 hover:text-orange-300">
              Create a {portal.label.toLowerCase()} account
            </Link>
          </>
        ) : (
          "Placement Cell accounts are set up by your institute's admin."
        )}
      </p>
    </AuthLayout>
  );
}

import clsx from "clsx";
import { useForm } from "react-hook-form";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import Button from "../../components/ui/Button";
import Input from "../../components/ui/Input";
import { useAuth } from "../../context/AuthContext";
import { HOME_BY_ROLE } from "../../constants/routes";
import AuthLayout from "../../layouts/AuthLayout";
import { errorMessage } from "../../services/api";
import DemoLogins from "./DemoLogins";

const ROLES = [
  { id: "candidate", emoji: "🎓", title: "I'm looking for a job", sub: "Candidate" },
  { id: "recruiter", emoji: "💼", title: "I'm hiring", sub: "Recruiter" },
];

export default function Register() {
  const { register: signUp } = useAuth();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({ defaultValues: { role: ROLES.some((r) => r.id === params.get("as")) ? params.get("as") : "candidate" } });
  const role = watch("role");

  const onSubmit = async (data) => {
    try {
      const user = await signUp(data);
      toast.success(`Account created. स्वागत है, ${user.name}!`);
      navigate(HOME_BY_ROLE[user.role], { replace: true });
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  return (
    <AuthLayout title="Let's get started" subtitle="It takes about 30 seconds.">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Account type">
          {ROLES.map((r) => (
            <button
              type="button"
              key={r.id}
              role="radio"
              aria-checked={role === r.id}
              onClick={() => setValue("role", r.id)}
              className={clsx(
                "rounded-xl border p-3 text-left transition",
                role === r.id ? "border-orange-500/60 bg-orange-500/10" : "border-white/10 bg-white/5 hover:border-white/20",
              )}
            >
              <span className="text-2xl">{r.emoji}</span>
              <span className="mt-1 block text-sm font-semibold text-white">{r.sub}</span>
              <span className="block text-xs text-zinc-400">{r.title}</span>
            </button>
          ))}
        </div>
        <Input label="Name" placeholder="Your name" error={errors.name?.message} {...register("name", { required: "Please enter your name", minLength: { value: 2, message: "Name looks too short" } })} />
        <Input
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          error={errors.email?.message}
          {...register("email", { required: "Please enter your email", pattern: { value: /^[^@\s]+@[^@\s]+\.[^@\s]+$/, message: "Enter a valid email" } })}
        />
        <Input
          label="Password"
          type="password"
          autoComplete="new-password"
          placeholder="At least 6 characters"
          error={errors.password?.message}
          {...register("password", { required: "Please choose a password", minLength: { value: 6, message: "At least 6 characters" } })}
        />
        <Button type="submit" loading={isSubmitting} className="w-full">
          Create account
        </Button>
      </form>
      <DemoLogins />
      <p className="mt-6 text-center text-sm text-zinc-400">
        Already have an account?{" "}
        <Link to={`/login?as=${role}`} className="font-medium text-orange-400 hover:text-orange-300">
          Log in
        </Link>
      </p>
    </AuthLayout>
  );
}

import clsx from "clsx";
import Spinner from "./Spinner";

const styles = {
  primary:
    "shimmer bg-linear-to-r from-orange-500 to-orange-600 text-paper shadow-lg shadow-orange-600/30 ring-1 ring-gold/30 hover:shadow-orange-500/50 hover:-translate-y-0.5",
  secondary: "shimmer border border-gold/25 bg-white/5 hover:bg-gold/10 hover:border-gold/45 text-white",
  ghost: "text-zinc-300 hover:text-white hover:bg-white/5",
  danger: "border border-red-500/30 bg-red-500/10 text-red-300 hover:bg-red-500/20",
};

const sizes = {
  sm: "px-3 py-1.5 text-sm rounded-lg",
  md: "px-5 py-2.5 rounded-xl",
  lg: "px-8 py-4 text-lg rounded-xl",
};

export default function Button({
  children,
  variant = "primary",
  size = "md",
  loading = false,
  disabled,
  className,
  type = "button",
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={clsx(
        "inline-flex items-center justify-center gap-2 font-semibold transition-all duration-200 active:scale-[0.97] disabled:opacity-50 disabled:pointer-events-none",
        styles[variant],
        sizes[size],
        className,
      )}
      {...props}
    >
      {loading && <Spinner size={16} />}
      {children}
    </button>
  );
}

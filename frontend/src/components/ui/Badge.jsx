import clsx from "clsx";

const tones = {
  neutral: "bg-white/5 border-white/10 text-zinc-300",
  orange: "bg-orange-500/10 border-orange-500/25 text-orange-300",
  green: "bg-green-500/10 border-green-500/25 text-green-300",
  red: "bg-red-500/10 border-red-500/25 text-red-300",
  blue: "bg-blue-500/10 border-blue-500/25 text-blue-300",
  yellow: "bg-yellow-500/10 border-yellow-500/25 text-yellow-200",
};

export default function Badge({ children, text, tone = "neutral", color, className }) {
  // `color` lets status badges use the reserved status hex with a tinted background
  const style = color ? { color, borderColor: `${color}55`, backgroundColor: `${color}1a` } : undefined;
  return (
    <span
      style={style}
      className={clsx(
        "inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium",
        !color && tones[tone],
        className,
      )}
    >
      {children ?? text}
    </span>
  );
}

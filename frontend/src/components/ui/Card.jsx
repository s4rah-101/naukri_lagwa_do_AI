import clsx from "clsx";
import { useRef } from "react";
import useReveal from "../desi/useReveal";

export default function Card({ children, className, title, subtitle, icon: Icon, action }) {
  const ref = useRef(null);
  useReveal(ref);
  return (
    <section ref={ref} className={clsx("desi-card rounded-2xl border bg-surface/85 p-5 backdrop-blur-sm sm:p-6", className)}>
      {(title || action) && (
        <header className="mb-5 flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            {Icon && (
              <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-orange-500/20 to-purple-500/15 text-orange-300 ring-1 ring-gold/25">
                <Icon size={18} />
              </div>
            )}
            <div>
              <h3 className="font-semibold text-white">{title}</h3>
              {subtitle && <p className="mt-0.5 text-sm text-zinc-400">{subtitle}</p>}
            </div>
          </div>
          {action}
        </header>
      )}
      {children}
    </section>
  );
}

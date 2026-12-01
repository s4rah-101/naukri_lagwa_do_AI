import { useRef } from "react";
import Logo from "../components/common/Logo";
import Sunburst from "../components/bombay/Sunburst";
import Skyline from "../components/desi/Skyline";
import { gsap, useMotion } from "../components/desi/gsap";

export default function AuthLayout({ title, subtitle, children }) {
  const card = useRef(null);

  useMotion(() => {
    gsap.from(card.current, { y: 40, rotationX: -12, autoAlpha: 0, duration: 0.9, ease: "power3.out", transformPerspective: 800 });
  }, []);

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 pb-48 pt-12">
      <div className="jaali absolute inset-0 opacity-[0.05]" />
      <Sunburst size={760} className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 opacity-[0.08]" />
      <Skyline className="absolute inset-x-0 bottom-0 h-56 w-full opacity-90" />
      <div className="absolute -left-20 -top-20 h-[420px] w-[420px] rounded-full bg-orange-500/10 blur-[140px]" />
      <div className="absolute -right-20 top-1/3 h-[420px] w-[420px] rounded-full bg-purple-500/10 blur-[150px]" />

      <div className="relative w-full max-w-md">
        <div className="mb-8 flex justify-center">
          <Logo />
        </div>
        <div ref={card} className="desi-card rounded-3xl border bg-surface/90 p-6 shadow-2xl shadow-black/50 backdrop-blur-xl sm:p-8">
          <h2 className="font-desi text-3xl text-white">{title}</h2>
          {subtitle && <p className="mt-1 text-zinc-400">{subtitle}</p>}
          <div className="ornament mt-4 opacity-60" />
          <div className="mt-4">{children}</div>
        </div>
      </div>
    </div>
  );
}

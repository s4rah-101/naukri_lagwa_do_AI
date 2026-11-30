import { ArrowRight, CheckCircle2, PlayCircle } from "lucide-react";
import { useRef } from "react";
import { Link } from "react-router-dom";
import Mandala from "../desi/Mandala";
import Skyline from "../desi/Skyline";
import Uncle from "../desi/Uncle";
import { gsap, SplitText, useMotion } from "../desi/gsap";
import DashboardPreview from "./DashboardPreview";

const features = ["Explainable ATS score", "Line-by-line rewrites", "Projects that close skill gaps", "Interview practice"];

export default function Hero() {
  const root = useRef(null);

  useMotion(() => {
    const q = gsap.utils.selector(root);
    const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
    tl.from(q("[data-badge]"), { y: -16, autoAlpha: 0, duration: 0.6 });

    // must return its own tween: SplitText reverts whatever onSplit returns when fonts load and it re-splits
    SplitText.create(q("[data-split]"), {
      type: "words",
      autoSplit: true,
      onSplit: (self) => gsap.from(self.words, { yPercent: 60, autoAlpha: 0, stagger: 0.07, duration: 0.8, delay: 0.2, ease: "power3.out" }),
    });
    // gradient text can't be split (per-word transforms break background-clip:text), so it sweeps in instead
    tl.fromTo(q("[data-sweep]"), { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: 0.9, ease: "power2.inOut" }, 0.45);

    tl.from(q("[data-copy]"), { y: 18, autoAlpha: 0, duration: 0.6 }, 0.7)
      .from(q("[data-cta] > *"), { y: 18, autoAlpha: 0, stagger: 0.1, duration: 0.5 }, 0.85)
      .from(q("[data-feature]"), { x: -12, autoAlpha: 0, stagger: 0.07, duration: 0.4 }, 1)
      .from(q("[data-preview]"), { y: 50, autoAlpha: 0, duration: 1 }, 0.4)
      .from(q("[data-uncle]"), { x: 60, autoAlpha: 0, duration: 0.8, ease: "back.out(1.4)" }, 1.1)
      .from(q("[data-bubble]"), { scale: 0.6, autoAlpha: 0, transformOrigin: "100% 100%", duration: 0.5, ease: "back.out(2)" }, 1.6);

    gsap.to(q("[data-mandala]"), { rotation: 90, ease: "none", scrollTrigger: { trigger: root.current, start: "top top", end: "bottom top", scrub: 1 } });
    gsap.to(q("[data-preview]"), { yPercent: -6, ease: "none", scrollTrigger: { trigger: root.current, start: "top top", end: "bottom top", scrub: 1 } });
  }, []);

  return (
    <section ref={root} className="relative overflow-hidden pt-20">
      <div className="jaali absolute inset-0 opacity-[0.035] [mask-image:linear-gradient(to_bottom,black_50%,transparent)]" />
      <div className="absolute left-0 top-0 h-[520px] w-[520px] rounded-full bg-orange-500/10 blur-[140px]" />
      <div className="absolute right-0 top-1/3 h-[520px] w-[520px] rounded-full bg-purple-500/10 blur-[150px]" />
      <div data-mandala className="absolute -left-48 top-16 opacity-[0.1]">
        <Mandala size={640} speed={0.5} />
      </div>

      <div className="relative z-10 mx-auto max-w-7xl px-4 pb-56 pt-20 sm:px-8">
        <div className="grid grid-cols-1 items-center gap-16 lg:grid-cols-[1.05fr_0.95fr]">
          <div>
            <span
              data-badge
              className="mb-6 inline-flex items-center gap-2 rounded-full border border-gold/25 bg-surface/70 px-4 py-2 text-sm text-zinc-300"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-green-400" />
              Built for Indian job seekers ·{" "}
              <span lang="hi" className="font-deva text-gold">
                भारत
              </span>
            </span>

            <h1 className="font-desi text-5xl leading-[1.08] text-white lg:text-7xl">
              <span data-split className="block">
                Land interviews,
              </span>
              <span data-sweep className="text-kesar-gradient block pb-2 italic">
                not rejections.
              </span>
            </h1>

            <p data-copy className="mt-7 max-w-xl text-lg leading-8 text-zinc-300">
              Upload your resume and a team of AI agents scores it the way an ATS would, rewrites your weakest lines, suggests projects that
              close your skill gaps, and builds a plan you can start this week.
            </p>

            {/* GSAP animates the wrappers; CSS hover transitions live on the inner links so the two never fight */}
            <div data-cta className="mt-10 flex flex-wrap gap-4">
              <div>
                <Link
                  to="/register"
                  className="shimmer flex items-center gap-3 rounded-xl bg-linear-to-r from-orange-500 to-orange-600 px-7 py-3.5 font-semibold text-white shadow-lg shadow-orange-500/25 transition hover:-translate-y-0.5 hover:shadow-orange-500/40"
                >
                  Analyse my resume
                  <ArrowRight size={20} />
                </Link>
              </div>
              <div>
                <a
                  href="#how"
                  className="flex items-center gap-3 rounded-xl border border-gold/25 px-7 py-3.5 text-white transition hover:border-gold/50 hover:bg-white/5"
                >
                  <PlayCircle size={20} />
                  See how it works
                </a>
              </div>
            </div>

            <div className="mt-10 grid grid-cols-2 gap-4">
              {features.map((item) => (
                <div data-feature key={item}>
                  <div className="flex items-center gap-3 transition-transform hover:translate-x-1">
                    <CheckCircle2 className="shrink-0 text-green-400" size={20} />
                    <span className="text-zinc-300">{item}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="relative">
            <div data-preview className="flex w-full justify-center lg:justify-end">
              <div className="w-full max-w-[500px]">
                <DashboardPreview />
              </div>
            </div>
            {/* Ramesh Uncle peeks out from behind the report */}
            <div data-uncle className="absolute -bottom-24 -right-4 hidden items-end gap-2 md:flex lg:-right-10">
              <div
                data-bubble
                className="mb-24 max-w-[200px] rounded-2xl rounded-br-sm border border-gold/25 bg-surface/95 px-4 py-3 text-sm text-zinc-200 shadow-xl"
              >
                <span lang="hi" className="font-deva text-gold">
                  नमस्ते!
                </span>{" "}
                I'm Ramesh Uncle. Show me your resume, I'll tell you what recruiters see.
              </div>
              <Uncle size={150} waveKey={1} />
            </div>
          </div>
        </div>
      </div>

      <Skyline className="absolute inset-x-0 bottom-0 h-52 w-full" />
    </section>
  );
}

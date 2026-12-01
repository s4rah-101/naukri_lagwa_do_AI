import { ArrowRight, PlayCircle } from "lucide-react";
import { useRef } from "react";
import { Link } from "react-router-dom";
import BombayStreet from "../bombay/BombayStreet";
import Sunburst from "../bombay/Sunburst";
import { gsap, SplitText, useMotion } from "../desi/gsap";

const features = ["Explainable ATS score", "Line-by-line rewrites", "Projects that close skill gaps", "Interview practice"];

function Cloud({ className, w = 160 }) {
  return (
    <svg data-cloud viewBox="0 0 160 50" width={w} className={className} aria-hidden="true">
      <path d="M20 44 Q4 44 6 32 Q8 20 24 24 Q28 8 48 10 Q62 -2 80 8 Q98 0 108 16 Q126 10 134 24 Q154 22 154 36 Q154 44 140 44Z" fill="#fff6e6" fillOpacity=".75" />
    </svg>
  );
}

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
      onSplit: (self) => gsap.from(self.words, { yPercent: 70, autoAlpha: 0, stagger: 0.08, duration: 0.8, delay: 0.15, ease: "back.out(1.6)" }),
    });

    tl.from(q("[data-copy]"), { y: 18, autoAlpha: 0, duration: 0.6 }, 0.6)
      .from(q("[data-cta] > *"), { y: 18, autoAlpha: 0, stagger: 0.1, duration: 0.5 }, 0.75)
      .from(q("[data-feature]"), { y: 10, autoAlpha: 0, stagger: 0.06, duration: 0.4 }, 0.9)
      .from(q("[data-sun]"), { y: 120, autoAlpha: 0, duration: 1.4, ease: "power2.out" }, 0)
      .from(q("[data-street]"), { y: 60, autoAlpha: 0, duration: 1 }, 0.3);

    q("[data-cloud]").forEach((c, i) => gsap.to(c, { x: i % 2 ? -140 : 160, duration: 40 + i * 12, ease: "sine.inOut", yoyo: true, repeat: -1 }));
    // the sun sets as you scroll away
    gsap.to(q("[data-sun]"), { y: 160, ease: "none", scrollTrigger: { trigger: root.current, start: "top top", end: "bottom top", scrub: 1 } });
  }, []);

  return (
    <section
      ref={root}
      className="relative overflow-hidden pt-20"
      style={{ background: "linear-gradient(180deg, #f7e3c0 0%, #f5cf9a 38%, #efab76 70%, #e48d63 100%)" }}
    >
      <div data-sun className="pointer-events-none absolute right-[6%] top-24 hidden md:block">
        <div className="relative h-80 w-80">
          <Sunburst size={320} color="#fff1d6" speed={0.6} className="absolute inset-0 opacity-80" />
          <div className="absolute inset-[22%] rounded-full bg-[#fff3dc] shadow-[0_0_80px_30px_rgba(255,236,200,.65)]" />
        </div>
      </div>
      <Cloud className="absolute left-[8%] top-28 opacity-80" />
      <Cloud className="absolute left-[46%] top-16 opacity-60" w={120} />
      <Cloud className="absolute right-[24%] top-[46%] hidden opacity-70 lg:block" w={190} />

      <div className="relative z-10 mx-auto max-w-7xl px-4 pt-14 sm:px-8 lg:pt-20">
        <div className="max-w-2xl">
          <span
            data-badge
            className="inline-flex items-center gap-2 rounded-full border-2 border-ink bg-paper px-4 py-1.5 font-sign text-[17px] text-ink shadow-[3px_3px_0_#1e1a17]"
          >
            ★ Bombay-style career advice ·{" "}
            <span lang="hi" className="font-deva normal-case text-orange-500">
              मुंबई
            </span>
          </span>

          <h1 data-split className="mt-6 font-desi text-5xl leading-[1.05] text-ink sm:text-6xl lg:text-7xl">
            Land interviews, not rejections.
          </h1>

          <p data-copy className="mt-6 max-w-xl text-lg leading-8 text-[#3a322c]">
            Upload your resume and a team of AI agents scores it the way an ATS would, rewrites your weakest lines, suggests projects that
            close your skill gaps, and builds a plan you can start this week. Faster than a cutting chai.
          </p>

          {/* GSAP animates the wrappers; CSS hover transitions live on the inner links so the two never fight */}
          <div data-cta className="mt-9 flex flex-wrap gap-4">
            <div>
              <Link
                to="/register"
                className="group relative flex items-center gap-3 overflow-hidden rounded-xl border-2 border-ink bg-taxi py-3.5 pl-9 pr-7 font-semibold text-ink shadow-[4px_4px_0_#1e1a17] transition hover:-translate-y-0.5 hover:shadow-[6px_6px_0_#1e1a17] active:translate-y-0.5 active:shadow-[2px_2px_0_#1e1a17]"
              >
                <span className="checker absolute inset-y-0 left-0 w-4" />
                Analyse my resume
                <ArrowRight size={20} className="transition-transform group-hover:translate-x-1" />
              </Link>
            </div>
            <div>
              <a
                href="#how"
                className="flex items-center gap-3 rounded-xl border-2 border-ink bg-paper/70 px-7 py-3.5 font-medium text-ink transition hover:bg-paper"
              >
                <PlayCircle size={20} />
                See how it works
              </a>
            </div>
          </div>

          <ul className="mt-8 flex flex-wrap gap-2">
            {features.map((item) => (
              <li data-feature key={item} className="rounded-full bg-ink/85 px-3 py-1 text-sm text-paper">
                {item}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div data-street className="relative -mt-6 sm:-mt-16 lg:-mt-28">
        <BombayStreet className="h-[clamp(320px,42vw,620px)] w-full" />
      </div>
      <p className="absolute bottom-2 right-4 font-sign text-xs text-paper/70">Tip: honk at the traffic, and say hi to Ramesh Uncle</p>
    </section>
  );
}

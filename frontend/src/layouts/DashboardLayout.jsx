import { useRef, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Sunburst from "../components/bombay/Sunburst";
import { gsap, useMotion } from "../components/desi/gsap";
import Sidebar from "../components/layout/Sidebar";
import Topbar from "../components/layout/Topbar";

const TITLES = [
  ["/candidate/analysis", "Your resume report", "ATS score, fixes, projects, roadmap and interview prep in one place"],
  ["/candidate", "Candidate Portal", "Upload a resume and let the AI agents do the rest"],
  ["/recruiter/jobs", "Candidate ranking", "Ranked candidates, notes, comparisons and talent-pool search"],
  ["/recruiter", "Recruiter Portal", "One JD, many resumes, one ranked shortlist"],
  ["/placement-cell", "Placement Cell", "Skill demand, resume weaknesses and hiring trends"],
];

export default function DashboardLayout() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const [, title, subtitle] = TITLES.find(([p]) => pathname.startsWith(p)) ?? ["", "Dashboard", ""];
  const main = useRef(null);

  // page-enter: a soft rise each time the route changes
  useMotion(() => {
    gsap.fromTo(main.current, { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 0.55, ease: "power3.out", clearProps: "all" });
  }, [pathname]);

  return (
    <div className="relative min-h-screen">
      <div className="jaali pointer-events-none fixed inset-0 opacity-[0.035]" />
      <Sunburst size={720} className="fixed -bottom-72 -right-72 opacity-[0.07]" />
      <Sidebar open={open} onClose={() => setOpen(false)} />
      <div className="relative lg:pl-72">
        <Topbar onMenu={() => setOpen(true)} title={title} subtitle={subtitle} />
        <main ref={main} className="mx-auto max-w-7xl px-4 pb-28 pt-8 sm:px-8 sm:pt-10">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

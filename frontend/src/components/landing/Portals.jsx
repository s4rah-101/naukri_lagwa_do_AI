import { motion } from "framer-motion";
import { BarChart3, Briefcase, GraduationCap } from "lucide-react";
import { Link } from "react-router-dom";

const PORTALS = [
  {
    icon: GraduationCap,
    tag: "Candidate Portal",
    title: "Your resume, examined",
    points: ["ATS score with 7 explainable dimensions", "Before → after bullet rewrites", "Personalised interview Qs + live mock interview", "6-month career roadmap with free resources"],
    emoji: "🎓",
  },
  {
    icon: Briefcase,
    tag: "Recruiter Portal",
    title: "Talent Auction 🏏",
    points: ["1 JD, 25 resumes, ranked in seconds", "Hybrid score: skills + semantic + experience + quality", "AI recruiter notes & side-by-side compare", "Ask the talent pool anything (RAG) + blind screening"],
    emoji: "💼",
  },
  {
    icon: BarChart3,
    tag: "Placement Cell",
    title: "Analytics that matter",
    points: ["Skill demand vs supply gap", "Most common resume mistakes", "ATS score distribution & trends", "Auto-generated hiring insights"],
    emoji: "📊",
  },
];

export default function Portals() {
  return (
    <section id="portals" className="relative py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-8">
        <p className="text-center text-sm font-semibold uppercase tracking-widest text-orange-400">Three portals, one platform</p>
        <h2 className="mt-3 text-center font-desi text-4xl text-white sm:text-5xl">From candidates to placement cells</h2>
        <div className="ornament mx-auto mt-4 max-w-xs" />
        <div className="mt-14 grid gap-6 md:grid-cols-3">
          {PORTALS.map((p, i) => (
            <motion.div
              key={p.tag}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.12 }}
              whileHover={{ y: -6 }}
              className="desi-card group relative overflow-hidden rounded-3xl border border-white/10 bg-surface p-7"
            >
              <div className="absolute -right-6 -top-6 text-8xl opacity-10 transition group-hover:opacity-20">{p.emoji}</div>
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-linear-to-br from-orange-500/25 to-purple-500/20 text-orange-300 ring-1 ring-gold/30 transition-transform duration-500 group-hover:rotate-[360deg]">
                <p.icon size={24} />
              </div>
              <p className="mt-5 text-sm font-semibold text-orange-300">{p.tag}</p>
              <h3 className="mt-1 font-desi text-2xl font-bold text-white">{p.title}</h3>
              <ul className="mt-5 space-y-2.5 text-sm text-zinc-400">
                {p.points.map((pt) => (
                  <li key={pt} className="flex gap-2">
                    <span className="text-gold">✦</span> {pt}
                  </li>
                ))}
              </ul>
            </motion.div>
          ))}
        </div>
        <div className="mt-10 text-center">
          <Link to="/login" className="text-orange-400 hover:text-orange-300">
            One-click demo accounts on the login page let you try all three →
          </Link>
        </div>
      </div>
    </section>
  );
}

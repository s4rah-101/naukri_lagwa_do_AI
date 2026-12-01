import { motion } from "framer-motion";
import { Link } from "react-router-dom";

const FEATURES = [
  { emoji: "👩‍🍳", title: "Mom Mode", text: "\"All those years of education and only 2 numbers on your resume?\" A roast, and solid advice." },
  { emoji: "👨‍🦳", title: "The Sharma Ji's son meter", text: "Your score vs the platform's top 10%. Finally, a comparison that helps." },
  { emoji: "🏏", title: "Talent Auction", text: "Recruiters see a ranked leaderboard with cricket-style one-liners for every candidate." },
  { emoji: "🪙", title: "Side-by-side compare", text: "Compare up to 4 candidates on skills, match and experience, then lock in your pick." },
  { emoji: "🚀", title: "Startup Founder mock interview", text: "HR Uncle, HSR-Layout Founder or Big Tech Panel. Pick your interviewer." },
  { emoji: "🙈", title: "Blind screening", text: "Hide names & contact details to keep shortlisting fair. Only skills count." },
  { emoji: "🧾", title: "Old-format detector", text: "Flags Father's Name, DOB, Marital Status & 'I hereby declare'. Goodbye, 2005-style resume." },
  { emoji: "🔧", title: "Bullet Fixer", text: "Paste 'Responsible for…' and get 3 ATS-ready rewrites." },
];

const TICKER = ["Interview-ready 🎉", "नौकरी", "Shortlisted 👍", "Offer letter loading… 📨", "शाबाश", "Notice period? 90 days 😭", "Expected CTC? 💰", "आगे बढ़ो", "Every bullet needs a number"];

export default function DesiFeatures() {
  return (
    <section id="features" className="relative pb-44 pt-24">
      <div className="overflow-hidden border-y border-gold/25 bg-linear-to-r from-orange-500/10 via-purple-500/10 to-orange-500/10 py-3">
        <div className="flex w-max animate-marquee gap-10 whitespace-nowrap font-desi text-xl text-orange-200">
          {[...TICKER, ...TICKER].map((t, i) => (
            <span key={i} className="flex items-center gap-10">{t}<span className="text-gold/60">✦</span></span>
          ))}
        </div>
      </div>

      <div className="mx-auto mt-20 max-w-7xl px-4 sm:px-8">
        <p className="text-center text-sm font-semibold uppercase tracking-widest text-orange-400">A little Indian flavour</p>
        <h2 className="mt-3 text-center font-desi text-4xl text-white sm:text-5xl">Serious AI. Fun experience.</h2>
        <div className="ornament mx-auto mt-4 max-w-xs" />
        <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: (i % 4) * 0.08 }}
              whileHover={{ rotate: i % 2 ? 1 : -1, y: -4 }}
              className="desi-card rounded-2xl border border-white/10 bg-surface p-5"
            >
              <span className="text-4xl">{f.emoji}</span>
              <h3 className="mt-3 font-semibold text-white">{f.title}</h3>
              <p className="mt-1 text-sm text-zinc-400">{f.text}</p>
            </motion.div>
          ))}
        </div>
      </div>

      <div id="tech" className="mx-auto mt-24 max-w-5xl px-4 sm:px-8">
        <div className="desi-border desi-card rounded-3xl border bg-surface/50 p-8 text-center sm:p-12">
          <h2 className="font-desi text-3xl text-white sm:text-4xl">Under the hood 🛠️</h2>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            {["FastAPI", "LangGraph", "LangChain", "Gemini", "RAG", "ChromaDB", "Sentence-Transformers (MiniLM)", "MongoDB / JSON store", "React 19", "Tailwind v4", "Recharts", "Framer Motion", "GSAP"].map((t) => (
              <span key={t} className="rounded-full border border-gold/20 bg-black/40 px-4 py-1.5 text-sm text-zinc-300 transition hover:border-gold/50 hover:text-orange-200">
                {t}
              </span>
            ))}
          </div>
          <Link
            to="/register"
            className="mt-10 inline-block rounded-xl shimmer bg-linear-to-r from-orange-500 to-orange-600 ring-1 ring-gold/40 px-8 py-4 font-semibold text-paper shadow-lg shadow-orange-500/30 transition hover:scale-105"
          >
            Analyse my resume
          </Link>
        </div>
      </div>
    </section>
  );
}

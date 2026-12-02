import clsx from "clsx";
import { motion } from "framer-motion";
import { Check, Copy, Download, FileText, Highlighter, Lightbulb, Printer, Trash2, Wand2 } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import Card from "../../../components/ui/Card";

// Plain class names (not Tailwind) so the same styles work in the print window.
const PAPER_CSS = `
.ir-paper{background:#fff;color:#1f2328;font-family:Calibri,Carlito,Arial,sans-serif;font-size:13.5px;line-height:1.45;padding:36px 40px;border-radius:6px}
.ir-paper h1{font-size:24px;font-weight:700;letter-spacing:.02em;margin:0;color:#111}
.ir-paper .ir-headline{font-size:14px;color:#9a3412;font-weight:600;margin-top:2px}
.ir-paper .ir-contact{font-size:12.5px;color:#444;margin-top:4px;overflow-wrap:anywhere}
.ir-paper h2{font-size:12.5px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#111;border-bottom:1.5px solid #9a3412;padding-bottom:2px;margin:16px 0 6px}
.ir-paper p{margin:0}
.ir-paper ul{margin:2px 0 6px;padding-left:18px}
.ir-paper li{margin:2px 0}
.ir-paper .ir-entry{margin-top:6px}
.ir-paper .ir-entry-h{font-weight:600}
.ir-paper .ir-skill b{font-weight:600}
.ir-paper .ir-tag{display:none}
.ir-hl .ir-chg{background:#dcfce7;box-shadow:0 0 0 2px #dcfce7;border-radius:2px}
.ir-hl .ir-sug{outline:1.5px dashed #d97706;outline-offset:2px;border-radius:2px;background:#fffbeb}
.ir-hl .ir-ph{color:#b45309;font-weight:600}
.ir-hl .ir-tag{display:inline-block;font-size:10px;font-weight:700;color:#b45309;background:#fef3c7;border-radius:4px;padding:0 5px;margin-left:6px;vertical-align:1px}
@media (max-width:640px){.ir-paper{padding:22px 18px;font-size:13px}}
`;

function Text({ children }) {
  // highlight [placeholders] the candidate must replace with real facts
  return String(children)
    .split(/(\[[^\]]+\])/g)
    .map((part, i) => (part.startsWith("[") && part.endsWith("]") ? <span key={i} className="ir-ph">{part}</span> : part));
}

function Section({ s }) {
  if (s.kind === "text") return <p className="ir-chg"><Text>{s.text}</Text></p>;
  if (s.kind === "skills") {
    return s.groups.map((g) => (
      <p key={g.label} className={clsx("ir-skill", g.suggested && "ir-sug")}>
        <b>{g.label}:</b> {g.items.join(", ")}
        {g.suggested && <span className="ir-tag">ADD ONLY IF TRUE</span>}
      </p>
    ));
  }
  if (s.kind === "entries") {
    return s.entries.map((e, i) => (
      <div key={`${e.heading}-${i}`} className={clsx("ir-entry", e.suggested && "ir-sug")}>
        {e.heading && (
          <p className="ir-entry-h">
            <Text>{e.heading}</Text>
            {e.suggested && <span className="ir-tag">BUILD FIRST</span>}
          </p>
        )}
        <ul>
          {e.bullets.map((b) => (
            <li key={b.text} className={b.changed && !e.suggested ? "ir-chg" : undefined} title={b.changed && b.original ? `Was: ${b.original}` : undefined}>
              <Text>{b.text}</Text>
            </li>
          ))}
        </ul>
      </div>
    ));
  }
  return s.lines.map((l) => (
    <p key={l.text} className={l.suggested ? "ir-sug" : undefined}>
      <Text>{l.text}</Text>
      {l.suggested && <span className="ir-tag">SUGGESTED</span>}
    </p>
  ));
}

function Paper({ ideal, highlight, paperRef }) {
  const { header, sections } = ideal;
  return (
    <div ref={paperRef} className={clsx("ir-paper shadow-2xl shadow-black/40", highlight && "ir-hl")}>
      <h1>{header.name}</h1>
      <p className="ir-headline">{header.headline}</p>
      <p className="ir-contact">
        {header.contact.map((c, i) => (
          <span key={c}>
            {i > 0 && "  |  "}
            <Text>{c}</Text>
          </span>
        ))}
      </p>
      {sections.map((s) => (
        <section key={s.title}>
          <h2>{s.title}</h2>
          <Section s={s} />
        </section>
      ))}
    </div>
  );
}

function ToolButton({ icon: Icon, label, onClick, active }) {
  return (
    <button
      onClick={onClick}
      className={clsx(
        "inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors",
        active ? "border-orange-400/50 bg-orange-500/15 text-orange-200" : "border-white/10 text-zinc-300 hover:bg-white/5 hover:text-white",
      )}
    >
      <Icon size={14} /> {label}
    </button>
  );
}

const fileName = (ideal) => `${(ideal.header.name || "Resume").replace(/[^\w]+/g, "_")}_${ideal.target_role.replace(/[^\w]+/g, "_")}_ideal`;

/** "Your Ideal Resume": the candidate's own resume with every fix from the report applied. */
export default function IdealResumeTab({ data }) {
  const ideal = data.ideal_resume;
  const [highlight, setHighlight] = useState(true);
  const [copied, setCopied] = useState(false);
  const paperRef = useRef(null);

  const copy = () =>
    navigator.clipboard.writeText(ideal.plain_text).then(() => {
      setCopied(true);
      toast.success("Resume text copied");
      setTimeout(() => setCopied(false), 1500);
    });

  const download = () => {
    const url = URL.createObjectURL(new Blob([ideal.plain_text], { type: "text/plain;charset=utf-8" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: `${fileName(ideal)}.txt` });
    a.click();
    URL.revokeObjectURL(url);
  };

  const print = () => {
    const win = window.open("", "_blank");
    if (!win) return toast.error("Allow pop-ups to print or save as PDF");
    const html = paperRef.current.innerHTML;
    win.document.write(
      `<!doctype html><html><head><meta charset="utf-8"><title>${fileName(ideal)}</title><style>${PAPER_CSS}` +
        `@page{margin:12mm}body{margin:0}.ir-paper{padding:0}</style></head><body><div class="ir-paper">${html}</div></body></html>`,
    );
    win.document.close();
    win.focus();
    win.print();
  };

  return (
    <div className="space-y-6">
      <style>{PAPER_CSS}</style>
      <Card
        title="Your Ideal Resume"
        subtitle="Your own resume with every fix from this report applied. Use it as a reference: replace each [placeholder] with your real details, and add the dashed items only once they are true."
        icon={Wand2}
      >
        <div className="flex flex-wrap gap-2">
          <ToolButton icon={Highlighter} label={highlight ? "Hide changes" : "Show changes"} onClick={() => setHighlight((h) => !h)} active={highlight} />
          <ToolButton icon={copied ? Check : Copy} label="Copy text" onClick={copy} />
          <ToolButton icon={Download} label="Download .txt" onClick={download} />
          <ToolButton icon={Printer} label="Print / Save PDF" onClick={print} />
        </div>
        {highlight && (
          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-zinc-400">
            <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-sm bg-green-200" /> Rewritten by the report (hover a bullet to see the original)</span>
            <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-sm border border-dashed border-amber-500 bg-amber-50" /> Suggested: add once it is true</span>
            <span className="flex items-center gap-1.5"><span className="font-bold text-amber-500">[X]</span> Fill in your real details</span>
          </div>
        )}
      </Card>

      <div className="grid gap-6 lg:grid-cols-[1.55fr_1fr]">
        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="min-w-0">
          <Paper ideal={ideal} highlight={highlight} paperRef={paperRef} />
        </motion.div>

        <div className="space-y-6">
          <Card title="What changed and why" icon={FileText}>
            <ol className="space-y-3">
              {ideal.changes.map((c, i) => (
                <li key={`${c.section}-${i}`} className="rounded-xl border border-white/10 bg-black/30 p-3">
                  <p className="text-xs font-semibold uppercase tracking-wider text-orange-300">{c.section}</p>
                  <p className="mt-1 text-sm text-zinc-100">{c.what}</p>
                  <p className="mt-1 text-xs text-zinc-500">{c.why}</p>
                </li>
              ))}
            </ol>
          </Card>

          {ideal.removed.length > 0 && (
            <Card title="Taken out" icon={Trash2}>
              <ul className="space-y-2 text-sm text-zinc-300">
                {ideal.removed.map((r) => (
                  <li key={r} className="flex gap-2">
                    <span className="text-red-400">✗</span> {r}
                  </li>
                ))}
              </ul>
            </Card>
          )}

          <Card title="Formatting checklist" icon={Lightbulb}>
            <ul className="space-y-2 text-sm text-zinc-300">
              {ideal.tips.map((t) => (
                <li key={t} className="flex gap-2">
                  <span className="text-green-400">✓</span> {t}
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}

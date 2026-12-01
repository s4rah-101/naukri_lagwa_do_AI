import clsx from "clsx";
import { FileText, UploadCloud, X } from "lucide-react";
import { useRef, useState } from "react";
import Sunburst from "../bombay/Sunburst";

const ACCEPT = ".pdf,.docx,.txt";
const MAX_MB = 5;

export default function UploadBox({ files, onChange, multiple = false, hint }) {
  const input = useRef(null);
  const [drag, setDrag] = useState(false);
  const [error, setError] = useState("");

  const accept = (list) => {
    const picked = Array.from(list);
    const bad = picked.find((f) => !/\.(pdf|docx|txt)$/i.test(f.name) || f.size > MAX_MB * 1024 * 1024);
    setError(bad ? `${bad.name}: only PDF, DOCX or TXT, up to ${MAX_MB}MB` : "");
    const ok = picked.filter((f) => f !== bad);
    onChange(multiple ? [...files, ...ok] : ok.slice(0, 1));
  };

  return (
    <div>
      <button
        type="button"
        onClick={() => input.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          accept(e.dataTransfer.files);
        }}
        className={clsx(
          "group relative flex w-full flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-all duration-300",
          drag ? "scale-[1.01] border-orange-400 bg-orange-500/10" : "border-gold/30 bg-black/30 hover:border-orange-400/70 hover:bg-orange-500/5",
        )}
      >
        <span className="desi-border pointer-events-none absolute inset-0 opacity-40" />
        <span className="relative mb-3 flex h-20 w-20 items-center justify-center">
          <Sunburst size={80} speed={drag ? 8 : 2} className="absolute inset-0 opacity-60 transition-opacity group-hover:opacity-100" />
          <UploadCloud size={30} className="relative text-orange-300 transition-transform duration-300 group-hover:-translate-y-1" />
        </span>
        <p className="relative font-semibold text-white">
          {multiple ? "Drop resumes here" : "Drop your resume here"} <span className="text-zinc-400">or click to browse</span>
        </p>
        <p className="relative mt-1 text-sm text-zinc-500">{hint || `PDF, DOCX or TXT · up to ${MAX_MB}MB`}</p>
      </button>
      <input
        ref={input}
        type="file"
        accept={ACCEPT}
        multiple={multiple}
        hidden
        onChange={(e) => {
          accept(e.target.files);
          e.target.value = "";
        }}
      />
      {error && <p className="mt-2 text-sm text-red-400">{error}</p>}
      {files.length > 0 && (
        <ul className="mt-3 max-h-48 space-y-2 overflow-y-auto">
          {files.map((f, i) => (
            <li key={`${f.name}-${i}`} className="flex items-center gap-3 rounded-xl border border-gold/20 bg-white/5 px-3 py-2 text-sm">
              <FileText size={16} className="shrink-0 text-orange-400" />
              <span className="min-w-0 flex-1 truncate text-zinc-200">{f.name}</span>
              <span className="text-xs text-zinc-500">{(f.size / 1024).toFixed(0)} KB</span>
              <button
                type="button"
                aria-label={`Remove ${f.name}`}
                onClick={() => onChange(files.filter((_, j) => j !== i))}
                className="text-zinc-500 hover:text-red-400"
              >
                <X size={16} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

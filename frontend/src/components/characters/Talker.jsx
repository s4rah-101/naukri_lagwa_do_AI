import clsx from "clsx";
import { useState } from "react";
import { CHARACTERS, useTypewriter } from "./cast";
import HrPro from "./HrPro";

/** A persona character with a speech bubble that types out `text`. Click the character to make them gesture. */
export default function Talker({ persona, text, name, size = 120, gestureKey = 0, onPoke, children, className }) {
  const Character = CHARACTERS[persona] ?? HrPro;
  const [typed, typing] = useTypewriter(text);
  const [pokes, setPokes] = useState(0);

  return (
    <div className={clsx("flex items-end gap-3", className)}>
      <button
        type="button"
        onClick={() => {
          setPokes((p) => p + 1);
          onPoke?.();
        }}
        aria-label={`Poke ${name ?? "the character"}`}
        className="shrink-0 cursor-pointer rounded-2xl transition-transform active:scale-95"
      >
        <Character size={size} talking={typing} gestureKey={gestureKey + pokes} />
      </button>
      <div className="relative mb-6 min-w-0 flex-1 rounded-2xl rounded-bl-sm border border-gold/25 bg-surface/90 px-4 py-3 text-sm text-zinc-100 shadow-lg">
        {name && <p className="mb-1 text-xs font-semibold text-orange-300">{name}</p>}
        <p className="min-h-[2.5rem] leading-relaxed">“{typed}”</p>
        {children}
      </div>
    </div>
  );
}

import { useEffect, useState } from "react";
import { MOTION_OK } from "../desi/gsap";
import HrPro from "./HrPro";
import Mentor from "./Mentor";
import Mom from "./Mom";
import SharmaJi from "./SharmaJi";

export const CHARACTERS = { hr_didi: HrPro, mummy: Mom, sharma_ji: SharmaJi, bhaiya: Mentor };

// what each persona says when you pick them (English, with the odd real Hindi word)
export const INTROS = {
  hr_didi: ["I'll read it the way a recruiter does: seven seconds, then a decision.", "Clear impact, clean format, right keywords. Let's check all three."],
  mummy: ["Show me this resume, बेटा. The relatives will see it later anyway.", "If it's not perfect, I'm calling your father."],
  sharma_ji: ["My son's resume scored 98. Let's see what yours does.", "Did I mention he's at Google? 40 LPA. Anyway, upload."],
  bhaiya: ["Relax. We'll make it referral-worthy, one bullet at a time.", "I've cracked this interview. I'll tell you what actually matters."],
};

/** Types `text` out, returning [typed, isTyping]. Respects reduced motion. */
export function useTypewriter(text, speed = 22) {
  const [typed, setTyped] = useState("");
  useEffect(() => {
    if (!text) return setTyped("");
    if (!window.matchMedia(MOTION_OK).matches) return setTyped(text);
    let n = 0;
    setTyped("");
    const t = setInterval(() => {
      n += 2;
      setTyped(text.slice(0, n));
      if (n >= text.length) clearInterval(t);
    }, speed);
    return () => clearInterval(t);
  }, [text, speed]);
  return [typed, typed.length < (text?.length ?? 0)];
}

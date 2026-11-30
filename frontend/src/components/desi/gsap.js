import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";

gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText);

export const MOTION_OK = "(prefers-reduced-motion: no-preference)";

/** Runs `setup` only when the visitor hasn't asked for reduced motion; reverted on unmount. */
export function useMotion(setup, deps = []) {
  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add(MOTION_OK, setup);
    return () => mm.revert();
  }, deps);
}

export { gsap, ScrollTrigger, SplitText, useGSAP };

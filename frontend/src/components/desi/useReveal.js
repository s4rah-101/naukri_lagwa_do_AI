import { gsap, MOTION_OK, useGSAP } from "./gsap";

/**
 * Fades + lifts an element in the first time it scrolls into view.
 * Uses IntersectionObserver (not ScrollTrigger) so it also works inside modals and scroll containers.
 */
export default function useReveal(ref, { y = 22, delay = 0 } = {}) {
  useGSAP(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined" || !window.matchMedia(MOTION_OK).matches) return;
    gsap.set(el, { autoAlpha: 0, y });
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        io.disconnect();
        gsap.to(el, { autoAlpha: 1, y: 0, duration: 0.7, delay, ease: "power3.out", clearProps: "transform,opacity,visibility" });
      },
      { rootMargin: "0px 0px -6% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, { scope: ref });
}

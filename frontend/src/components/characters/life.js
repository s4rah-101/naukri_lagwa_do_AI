import { gsap, MOTION_OK, useGSAP } from "../desi/gsap";

/*
  Shared drawing parts + animation hook for the illustrated cast.
  Every character is drawn in a 200×220 viewBox with the head centred at (100, 78),
  so the same "bust" crop and the same animation hook work for all of them.

  Animation hooks into data attributes:
    [data-body]     idle bob            [data-eye]   blinks
    [data-mouth]    opens while talking [data-gesture] rotates about its data-origin="x y" on each gesture
    [data-steam]    rises and fades
*/

export const VIEWBOX = { full: "0 0 200 220", bust: "32 22 150 150" };

export function useCharacterLife(root, { talking, gestureKey, gesture = "wave" }) {
  const ok = () => window.matchMedia(MOTION_OK).matches;

  useGSAP(
    () => {
      if (!ok()) return;
      const q = gsap.utils.selector(root);
      gsap.to(q("[data-body]"), { y: -2.5, duration: 2.2 + Math.random(), ease: "sine.inOut", yoyo: true, repeat: -1 });
      gsap
        .timeline({ repeat: -1, repeatDelay: 2 + Math.random() * 2 })
        .to(q("[data-eye]"), { scaleY: 0.1, transformOrigin: "50% 50%", duration: 0.07 })
        .to(q("[data-eye]"), { scaleY: 1, duration: 0.09 });
      q("[data-steam]").forEach((s, i) =>
        gsap.fromTo(s, { y: 0, autoAlpha: 0.6 }, { y: -9, autoAlpha: 0, duration: 1.8, delay: i * 0.6, repeat: -1, ease: "sine.out" }),
      );
    },
    { scope: root },
  );

  useGSAP(
    () => {
      if (!talking || !ok()) return;
      gsap.to(gsap.utils.selector(root)("[data-mouth]"), {
        scaleY: 2.2,
        transformOrigin: "50% 30%",
        duration: 0.11,
        yoyo: true,
        repeat: -1,
        ease: "sine.inOut",
      });
    },
    { scope: root, dependencies: [talking], revertOnUpdate: true },
  );

  useGSAP(
    () => {
      if (!gestureKey || !ok()) return;
      const el = root.current.querySelector("[data-gesture]");
      if (!el) return;
      const svgOrigin = el.dataset.origin;
      const tl = gsap.timeline();
      if (gesture === "wag") {
        tl.to(el, { rotation: -12, svgOrigin, duration: 0.12 }).to(el, { rotation: 12, svgOrigin, duration: 0.14, yoyo: true, repeat: 5 }).to(el, { rotation: 0, svgOrigin, duration: 0.15 });
      } else if (gesture === "show") {
        tl.to(el, { rotation: -16, y: -6, svgOrigin, duration: 0.3, ease: "back.out(2)" }).to(el, { rotation: 0, y: 0, svgOrigin, duration: 0.4, delay: 1 });
      } else if (gesture === "tap") {
        tl.to(el, { rotation: 8, svgOrigin, duration: 0.1, yoyo: true, repeat: 5 });
      } else if (gesture === "thumbs") {
        tl.to(el, { rotation: -20, scale: 1.08, svgOrigin, duration: 0.25, ease: "back.out(3)" }).to(el, { rotation: 0, scale: 1, svgOrigin, duration: 0.3, delay: 0.6 });
      } else {
        tl.to(el, { rotation: -22, svgOrigin, duration: 0.18 }).to(el, { rotation: 10, svgOrigin, duration: 0.22, yoyo: true, repeat: 3 }).to(el, { rotation: 0, svgOrigin, duration: 0.25 });
      }
      // a little hop of joy on every gesture
      gsap.fromTo(root.current.querySelector("[data-body]"), { y: 0 }, { y: -6, duration: 0.18, yoyo: true, repeat: 1, ease: "power2.out" });
    },
    { scope: root, dependencies: [gestureKey] },
  );
}

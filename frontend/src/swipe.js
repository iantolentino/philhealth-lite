// Finger swipes: left and right between the main pages, and right to go back from an inner page.
// Everything a swipe does can also be done with the menu or the Back link.
import { useLayoutEffect } from "react";
import { MAIN, mainIndex } from "./router.js";

const EDGE = 24; // the phone uses swipes from the edge for its own Back

export function useSwipe(box, { index, route, go }) {
  useLayoutEffect(() => {
    const el = box.current, main = mainIndex(route);
    const page = (i) => () => go("#/" + MAIN[i]);
    const next = main >= 0 && main < MAIN.length - 1 && page(main + 1);
    const prev = main > 0 ? page(main - 1) : main < 0 && (() => el.querySelector("[data-back]")?.click());
    let from = null, sliding = false;

    const clear = () => { el.style.transform = el.style.transition = ""; document.documentElement.classList.remove("swiping"); };
    const settle = () => { el.style.transition = "transform .2s"; el.style.transform = ""; setTimeout(clear, 200); };
    const start = (e) => {
      const touch = e.touches[0];
      const free = e.touches.length === 1 && !(window.visualViewport?.scale > 1.01) && touch.clientX > EDGE && touch.clientX < window.innerWidth - EDGE && !e.target.closest("input, select");
      if (sliding) settle();
      sliding = false;
      from = free ? { x: touch.clientX, y: touch.clientY, at: e.timeStamp } : null;
    };
    const move = (e) => {
      if (!from) return;
      const x = e.touches[0].clientX - from.x, y = e.touches[0].clientY - from.y;
      if (!sliding) {
        if (Math.abs(x) < 10 && Math.abs(y) < 10) return;
        if (Math.abs(x) < Math.abs(y) * 1.5 || !e.cancelable) { from = null; return; } // scrolling up or down
        sliding = true;
        document.documentElement.classList.add("swiping");
      }
      e.preventDefault();
      // The page follows the finger, and pulls back when there is nothing on that side
      el.style.transform = `translateX(${(x < 0 ? next : prev) ? x : x / 5}px)`;
    };
    const end = (e) => {
      if (!sliding) return;
      sliding = false;
      const x = e.changedTouches[0].clientX - from.x, fast = Math.abs(x) / (e.timeStamp - from.at) > 0.4;
      const act = x < 0 ? next : prev;
      if (e.type === "touchend" && act && (Math.abs(x) > window.innerWidth / 4 || (fast && Math.abs(x) > 40))) act(); else settle();
    };
    el.addEventListener("touchstart", start, { passive: true });
    el.addEventListener("touchmove", move, { passive: false });
    el.addEventListener("touchend", end);
    el.addEventListener("touchcancel", end);
    return () => {
      clear();
      el.removeEventListener("touchstart", start);
      el.removeEventListener("touchmove", move);
      el.removeEventListener("touchend", end);
      el.removeEventListener("touchcancel", end);
    };
    // A new page means new neighbours
  }, [box, index, route, go]);
}

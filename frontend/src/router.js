// Addresses, going back, and which way a page slides.
// Addresses stay after the # (like #/sakit/dengue), so old links still work and any static host can serve the app.
import { createContext, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";

// The main pages from left to right, in the same order as the menu
export const MAIN = ["", "walang-sakit", "benepisyo", "gamot", "ospital", "gabay"];
const PARENT = { sakit: "", "mga-sakit": "", listahan: "", "sss-pagibig": "gabay", pinagmulan: "gabay" };
// Addresses of the first version of this app
const OLD = { who: "gabay?buksan=sino", register: "gabay?buksan=rehistro", contribution: "gabay?buksan=hulog", claim: "gabay?buksan=claim", faq: "gabay", links: "gabay?buksan=tawag", benefits: "benepisyo", illnesses: "mga-sakit", yakap: "benepisyo/yakap", gov: "sss-pagibig" };

export function parse(hash) {
  const old = hash.replace(/^#/, ""), href = Object.hasOwn(OLD, old) ? "#/" + OLD[old] : hash || "#/";
  const [path, query = ""] = href.replace(/^#\/?/, "").split("?");
  let [page, id = ""] = path.split("/");
  try { id = decodeURIComponent(id); } catch { id = ""; }
  return { href, page, id, params: new URLSearchParams(query) };
}
// The place of a main page in the menu, or -1 for a page inside it (one illness, one list of hospitals)
export const mainIndex = (r) => (r.id || r.params.get("t") ? -1 : MAIN.indexOf(r.page));
export const tabIndex = (r) => MAIN.indexOf(PARENT[r.page] ?? r.page);

// Two halves of one page (not sick, sick). They change in place, without a slide.
export const halfOf = (r) => (!r.id && ["walang-sakit", "benepisyo"].includes(r.page) ? r.page : "");

// "next" slides to the left, "prev" to the right, "" does not slide
export function direction(from, to) {
  if (from.page === to.page && from.id === to.id && from.params.get("t") === to.params.get("t")) return "";
  if (halfOf(from) && halfOf(to)) return "";
  const main = mainIndex(to);
  return main >= 0 && main <= tabIndex(from) ? "prev" : "next";
}

// What each step in the history remembers: how far down the page was, and what was open or typed
const steps = new Map();
const step = (i) => { if (!steps.has(i)) steps.set(i, { y: 0, kept: {} }); return steps.get(i); };

const Router = createContext(null);
export const RouterProvider = Router.Provider;
export const useRouter = () => useContext(Router);

// Like useState, but the value is still there after going back to the page
export function useKept(key, initial) {
  const { kept } = useRouter();
  const [value, setValue] = useState(() => (Object.hasOwn(kept, key) ? kept[key] : initial));
  return [value, (next) => { kept[key] = next; setValue(next); }];
}

function slide(way, update) {
  const quiet = !way || !document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (quiet) return update();
  document.documentElement.dataset.slide = way;
  document.startViewTransition(update).ready.catch(() => { /* skipped, for example when the tab is hidden */ });
}

export function useRouterState(start) {
  const [view, setView] = useState(() => ({ index: start === undefined ? history.state?.i ?? 0 : 0, route: parse(start ?? location.hash) }));
  const now = useRef(view); // always the newest, also while a slide is about to start

  const actions = useMemo(() => {
    function show(next, way) {
      now.current = next;
      slide(way, () => flushSync(() => setView(next)));
    }
    const leave = () => { step(now.current.index).y = window.scrollY; };
    return {
      go(href, { replace = false } = {}) {
        const { index, route } = now.current, to = parse(href);
        if (to.href === route.href) return window.scrollTo(0, 0);
        if (replace) { history.replaceState({ i: index }, "", to.href); return show({ index, route: to }, ""); }
        leave();
        for (const i of steps.keys()) if (i > index) steps.delete(i);
        history.pushState({ i: index + 1 }, "", to.href);
        show({ index: index + 1, route: to }, direction(route, to));
      },
      goBack(parent) { if (now.current.index > 0) history.back(); else actions.go(parent); },
      // Writes what was typed or chosen in the address, so it can be shared and survives a reload
      note(page, values) {
        const p = new URLSearchParams(Object.entries(values).filter((x) => x[1]));
        const href = page + (String(p) ? "?" + p : "");
        now.current = { ...now.current, route: { ...now.current.route, href } };
        try { history.replaceState({ i: now.current.index }, "", href); } catch { /* Safari allows 100 changes in 30 seconds */ }
      },
      moved(e) {
        leave();
        const route = parse(location.hash), typed = e.state?.i === undefined;
        const index = typed ? now.current.index + 1 : e.state.i;
        if (typed) steps.delete(index);
        if (typed || route.href !== location.hash) history.replaceState({ i: index }, "", route.href);
        // Some phones already slide the page themselves when you swipe from the edge
        const way = e.hasUAVisualTransition ? "" : direction(now.current.route, route) && (index < now.current.index ? "prev" : "next");
        show({ index, route }, way);
      },
    };
  }, []);

  useEffect(() => {
    history.replaceState({ i: now.current.index }, "", now.current.route.href);
    history.scrollRestoration = "manual";
    const reload = () => { history.scrollRestoration = "auto"; };
    const click = (e) => {
      const link = e.target.closest?.('a[href^="#/"]');
      if (!link || e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      if ("back" in link.dataset) actions.goBack(link.getAttribute("href"));
      else actions.go(link.getAttribute("href"), { replace: "replace" in link.dataset });
    };
    document.addEventListener("click", click);
    window.addEventListener("popstate", actions.moved);
    window.addEventListener("pagehide", reload);
    return () => {
      document.removeEventListener("click", click);
      window.removeEventListener("popstate", actions.moved);
      window.removeEventListener("pagehide", reload);
    };
  }, [actions]);

  // A new page starts at the top, and going back returns to the same place. Screen readers start at the title.
  const shown = useRef(view.index);
  useLayoutEffect(() => {
    if (shown.current === view.index) return;
    shown.current = view.index;
    const { y } = step(view.index);
    if (y || !view.route.params.get("buksan")) window.scrollTo(0, y);
    document.querySelector("#view h1")?.focus({ preventScroll: true });
  }, [view]);

  return { ...view, ...actions, kept: step(view.index).kept };
}

import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { recall, remember } from "./device.js";
import { MAIN, RouterProvider, tabIndex, useRouterState } from "./router.js";
import { useSwipe } from "./swipe.js";
import { Hotline, Icon } from "./ui.jsx";
import { makeWords, Words } from "./words.js";
import { Benefit, Healthy, Sick } from "./pages/Benefits.jsx";
import FullList from "./pages/FullList.jsx";
import Home, { AllIllnesses } from "./pages/Home.jsx";
import Illness from "./pages/Illness.jsx";
import Medicines from "./pages/Medicines.jsx";
import NotFound from "./pages/NotFound.jsx";
import Places from "./pages/Places.jsx";
import { About, Guide, Sss } from "./pages/Reading.jsx";

const MENU = [["", "navSearch", "search"], ["walang-sakit", "navBenefits", "heart"], ["gamot", "navMeds", "pill"], ["ospital", "navPlaces", "hospital"], ["gabay", "navGuide", "guide"]];

function Page({ route: { page, id, params } }) {
  if (id && page === "sakit") return <Illness id={id} />;
  if (id && page === "benepisyo") return <Benefit id={id} />;
  switch (page) {
    case "": return <Home params={params} />;
    case "mga-sakit": return <AllIllnesses />;
    case "walang-sakit": return <Healthy params={params} />;
    case "benepisyo": return <Sick />;
    case "gamot": return <Medicines params={params} />;
    case "ospital": return <Places params={params} />;
    case "listahan": return <FullList params={params} />;
    case "gabay": return <Guide params={params} />;
    case "pinagmulan": return <About />;
    case "sss-pagibig": return <Sss />;
    default: return <NotFound />;
  }
}

function firstLanguage() {
  const asked = new URLSearchParams(location.search).get("lang");
  return ["tl", "en"].includes(asked) ? asked : recall("lang") === "en" ? "en" : "tl";
}

// startAt and startLang are only for the tests, which have no browser address
export default function App({ startAt, startLang }) {
  const router = useRouterState(startAt), { index, route } = router;
  const [lang, setLang] = useState(() => startLang ?? firstLanguage());
  const words = useMemo(() => makeWords(lang), [lang]), { t } = words;
  const main = useRef(null), tab = tabIndex(route);
  useSwipe(main, router);

  useLayoutEffect(() => {
    document.documentElement.lang = lang === "en" ? "en" : "fil";
    document.querySelector('meta[name="description"]').content = t("siteDesc");
  }, [lang, t]);
  const choose = (next) => {
    setLang(next);
    remember("lang", next);
    if (location.search) history.replaceState(history.state, "", location.pathname + location.hash); // a shared ?lang= link must not undo this choice
  };
  const choice = (id, htmlLang, name) => <button type="button" data-lang={id} lang={htmlLang} aria-pressed={lang === id} onClick={() => choose(id)}>{name}</button>;

  return <Words value={words}><RouterProvider value={router}>
    <button type="button" className="skip" onClick={() => main.current.querySelector("h1")?.focus()}>{t("skip")}</button>
    <header className="top"><div className="wrap">
      <a className="brand" href="#/">PhilHealth Lite</a>
      <nav aria-label={t("menu")}>{MENU.map(([page, name, icon]) => (
        <a key={page} href={"#/" + page} aria-current={MAIN.indexOf(page) === tab || (page === "walang-sakit" && MAIN[tab] === "benepisyo") ? "page" : undefined}><Icon name={icon} /><span>{t(name)}</span></a>
      ))}</nav>
      <div className="switch lang" role="group" aria-label={t("language")}>{choice("en", "en", "English")}{choice("tl", "fil", "Tagalog")}</div>
    </div></header>
    <main className="wrap" id="view" ref={main}><Page key={index} route={route} /></main>
    <footer><div className="wrap">
      <p><strong>{t("footNot")}</strong> <span>{t("footData")}</span></p>
      <p><span>{t("footCall")}</span> <Hotline /></p>
    </div></footer>
  </RouterProvider></Words>;
}

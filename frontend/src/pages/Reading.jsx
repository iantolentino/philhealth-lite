// Guide, sources, and SSS and Pag-IBIG. The text is in the long folder, one file per language.
import { useLayoutEffect } from "react";
import { Back } from "../ui.jsx";
import { useTitle, useWords } from "../words.js";
import AboutEn from "./long/AboutEn.jsx";
import AboutTl from "./long/AboutTl.jsx";
import GuideEn from "./long/GuideEn.jsx";
import GuideTl from "./long/GuideTl.jsx";
import SssEn from "./long/SssEn.jsx";
import SssTl from "./long/SssTl.jsx";

export function Guide({ params }) {
  const { t, en } = useWords(), wanted = params.get("buksan");
  useTitle(t("guideTitle"));
  // A link can open one question, like #/gabay?buksan=hulog
  useLayoutEffect(() => {
    const fold = wanted && document.getElementById("g-" + wanted);
    if (fold) { for (const other of document.querySelectorAll("#view details[open]")) other.open = other === fold; fold.open = true; fold.scrollIntoView({ block: "start" }); }
  }, [wanted]);
  return en ? <GuideEn /> : <GuideTl />;
}
export function About() {
  const { t, en } = useWords();
  useTitle(t("aboutTitle"));
  return <><Back to="#/gabay" />{en ? <AboutEn /> : <AboutTl />}</>;
}
export function Sss() {
  const { t, en } = useWords();
  useTitle(t("sssTitle"));
  return <><Back to="#/gabay" />{en ? <SssEn /> : <SssTl />}</>;
}

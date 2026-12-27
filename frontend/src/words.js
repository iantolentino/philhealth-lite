// The words on the screen in the chosen language, and how dates, prices and names are written.
import { createContext, useContext, useLayoutEffect } from "react";
import { peso } from "./logic.js";
import { KINDS, TEXT } from "./text.js";

const is2027 = Date.now() >= Date.parse("2027-01-01T00:00:00+08:00");

export function makeWords(lang) {
  const en = lang === "en", pick = (pair) => pair[en ? 1 : 0];
  const t = (key, values = {}) => pick(TEXT[key]).replace(/\{(\w)\}/g, (_, k) => values[k]);
  const range = (amounts) => {
    const low = Math.min(...amounts), high = Math.max(...amounts);
    return low === high ? peso(low) : `${peso(low)} – ${peso(high)}`;
  };
  return {
    lang, en, pick, t, range, is2027,
    tr: (item, key) => (en && item.en[key]) || item[key],
    kindName: (k) => (KINDS[k] ? pick(KINDS[k]) : k),
    number: (n) => n.toLocaleString("en-PH"),
    longDate: (iso) => new Date(iso + "T00:00:00+08:00").toLocaleDateString(en ? "en-PH" : "fil-PH", { year: "numeric", month: "long", day: "numeric", timeZone: "Asia/Manila" }),
    medStart: (m) => (m.waiting ? t("waitNotice") : m.since2027 && !is2027 ? t("from2027") : ""),
  };
}

export const Words = createContext(null);
export const useWords = () => useContext(Words);

export function useTitle(name) {
  const { t } = useWords();
  useLayoutEffect(() => { document.title = name ? name + " | PhilHealth Lite" : t("siteTitle"); });
}

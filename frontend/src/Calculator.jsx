// Works out the monthly contribution. What people typed stays while the app is open, and is never saved.
import { useState } from "react";
import { contribution, peso } from "./logic.js";
import { useWords } from "./words.js";

let typed = { type: "employed", income: "" };

export default function Calculator({ who, income: incomeLabel, hint, options }) {
  const { t } = useWords();
  const [{ type, income }, setValues] = useState(typed);
  const change = (part) => { typed = { ...typed, ...part }; setValues(typed); };
  const amount = income.replace(/[₱,\s]/g, ""), r = contribution(type, amount);
  return <>
    <div className="filters">
      <div><label htmlFor="ctype">{who}</label><select id="ctype" value={type} onChange={(e) => change({ type: e.target.value })}>{Object.entries(options).map(([k, name]) => <option key={k} value={k}>{name}</option>)}</select></div>
      <div><label htmlFor="cincome">{incomeLabel}</label><input id="cincome" type="text" inputMode="decimal" autoComplete="off" maxLength={15} placeholder={hint} value={income} onChange={(e) => change({ income: e.target.value })} /></div>
    </div>
    <div className="result" aria-live="polite">
      {r ? <><p className="big">{peso(r.member)} <span>{t("cMonth")}</span></p><p>{type !== "self" && t("cEmployer", { a: peso(r.employer) }) + " "}{t("cYear", { a: peso(r.year) })}</p></> : <p>{t(amount ? "cBad" : "cAsk")}</p>}
    </div>
  </>;
}

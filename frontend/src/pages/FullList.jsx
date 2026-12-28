// The whole official list, for people who want to study it
import { useDeferredValue, useMemo, useState } from "react";
import { useData } from "../data.js";
import { correctRates, csv, filterRates, peso } from "../logic.js";
import { useKept, useRouter } from "../router.js";
import { Back, Fixed, Head, Hotline, Loading, MoreButton, Out, Sources } from "../ui.jsx";
import { useTitle, useWords } from "../words.js";

const PAGE = 20;
const KINDS = ["kIllness", "kProcedure", "kPackage"], ORDERS = ["high", "low", "name"];

export default function FullList({ params }) {
  const { t } = useWords(), { note } = useRouter();
  const { data, failed, retry } = useData("rates");
  const given = (name, allowed) => (allowed.includes(params.get(name)) ? params.get(name) : "");
  const [asked, setAsked] = useState({ q: params.get("q") || "", kind: given("uri", ["0", "1", "2"]), sort: given("ayos", ORDERS) });
  const [shown, setShown] = useKept("shown", PAGE);
  const wanted = useDeferredValue(asked); // typing stays quick while 9,210 rows are searched
  const change = (part) => {
    const next = { ...asked, ...part };
    setAsked(next);
    setShown(PAGE);
    note("#/listahan", { q: next.q.trim(), uri: next.kind, ayos: next.sort });
  };
  useTitle(t("fullTitle"));
  return <><Back to="#/" /><Head title={t("fullTitle")} lead={t("fullLead")} />
    <div className="filters">
      <div><label htmlFor="lq">{t("fullSearch")}</label><input id="lq" type="search" maxLength={80} autoComplete="off" enterKeyHint="search" value={asked.q} onChange={(e) => change({ q: e.target.value })} /></div>
      <div><label htmlFor="lk">{t("kind")}</label><select id="lk" value={asked.kind} onChange={(e) => change({ kind: e.target.value })}><option value="">{t("all")}</option>{KINDS.map((k, i) => <option key={k} value={i}>{t(k)}</option>)}</select></div>
      <div><label htmlFor="ls">{t("order")}</label><select id="ls" value={asked.sort} onChange={(e) => change({ sort: e.target.value })}><option value="">{t("asListed")}</option><option value="high">{t("high")}</option><option value="low">{t("low")}</option><option value="name">{t("az")}</option></select></div>
    </div>
    {data ? <Found data={data} wanted={wanted} shown={shown} grow={() => setShown(shown + 40)} /> : <Loading failed={failed} retry={retry} />}
  </>;
}

function Found({ data, wanted, shown, grow }) {
  const { t, number } = useWords();
  const { hits, fixed } = useMemo(() => {
    const plain = filterRates(data.rows, data.groups, wanted), q = !plain.length && wanted.q.trim() ? correctRates(data.rows, data.groups, wanted.q) : "";
    const again = q ? filterRates(data.rows, data.groups, { ...wanted, q }) : [];
    return again.length ? { hits: again, fixed: q } : { hits: plain, fixed: "" };
  }, [data, wanted]);
  const save = () => download("philhealth-list.csv", [["Code", "Name", "Group", "Type", "Amount (PHP)", "Infirmary amount (PHP)", "Effective from or source"], ...hits.map((r) => [r[0], r[1], data.groups[r[5]], ["Illness", "Procedure", "Special package"][r[4]], r[2] || "", r[3] || "", r[6]])]);
  return <div>
    <Fixed q={wanted.q.trim()} fixed={fixed} />
    <p className="found" role="status">{t("ofTotal", { n: number(hits.length), t: number(data.rows.length) })}</p>
    {hits.length ? <>
      <p><button type="button" className="button" onClick={save}>{t(hits.length === data.rows.length ? "csvAll" : "csvSome")}</button></p>
      <ul className="cards rates">{hits.slice(0, shown).map((r, i) => <Rate key={i + r[0]} r={r} />)}</ul>
      <MoreButton left={hits.length - shown} items=".cards > li" shown={shown} grow={grow} />
    </> : <div className="state"><p>{t("fullNone")}</p><p>{t("callHotline")} <Hotline /></p></div>}
    <Sources list={["https://www.philhealth.gov.ph/circulars/2024/PC2024-0037.pdf"]} />
    <p className="sub"><Out href="https://www.philhealth.gov.ph/services/acr/">{t("acr")}</Out></p>
  </div>;
}

function Rate({ r: [code, name, amount, small, kind, , since] }) {
  const { t } = useWords();
  const [first, ...also] = name.split("; ");
  const facts = [t(KINDS[kind]), code !== "Z" && `${t("code")} ${code}`, /^\w+ \d+, \d{4}$/.test(since) && t("since", { d: since })].filter(Boolean).join(" · ");
  return <li tabIndex={-1}>
    <div><h2>{first}</h2>{also.length > 0 && <p className="sub">{t("alsoCalled", { x: also.join("; ") })}</p>}<p className="sub">{facts}</p></div>
    <p className="price">{amount ? peso(amount) : t("noListed")}{small > 0 && <span className="sub">{t("inInfirmary", { a: peso(small) })}</span>}</p>
  </li>;
}

function download(name, rows) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv(rows)], { type: "text/csv;charset=utf-8" }));
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}

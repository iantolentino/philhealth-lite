// Hospitals, clinics and pharmacies: first what, then where
import { useEffect, useMemo, useRef, useState } from "react";
import { useData } from "../data.js";
import { recall, remember } from "../device.js";
import { busiest, findPlaces } from "../logic.js";
import { useKept, useRouter } from "../router.js";
import { Back, Fold, Head, Icon, Loading, MoreButton, Out, Tile, Tiles } from "../ui.jsx";
import { useTitle, useWords } from "../words.js";

const MAIN = { hosp: "hospital", yakap: "check", gamot: "pill", maternity: "heart", dialysis: "drop", dental: "check" };
const MORE = ["z", "cancer", "cancercare", "prenatal", "preglab", "ultrasound", "postnatal", "family", "ambulance", "surgery", "eye", "bite", "tb", "hiv", "mental", "mental2", "rehab", "sam", "rhd", "malaria", "covidtest", "covidcare", "drugrehab"];
export const PLACES = [...Object.keys(MAIN), ...MORE];
const KIND_LABEL = { hosp: "sizeLabel", z: "zLabel", rehab: "rehabLabel" };
const NO_SECTOR = ["prenatal"]; // PhilHealth's list does not say public or private
const PAGE = 12, SMALL_LIST = 60;

export default function Places({ params }) {
  return PLACES.includes(params.get("t")) ? <Finder type={params.get("t")} params={params} /> : <Kinds />;
}

function Kinds() {
  const { t } = useWords();
  const tiles = (ids) => <Tiles>{ids.map((id) => <Tile key={id} href={"#/ospital?t=" + id} title={t(id)} sub={t(id + "Sub")} icon={MAIN[id]} />)}</Tiles>;
  useTitle(t("placesTitle"));
  return <><Head title={t("placesTitle")} lead={t("placesLead")} />{tiles(Object.keys(MAIN))}<section><h2>{t("placesMore")}</h2>{tiles(MORE)}</section></>;
}

function Finder({ type, params }) {
  const { t, kindName } = useWords(), { note } = useRouter();
  const { data: list, failed, retry } = useData("providers/" + type);
  const [asked, setAsked] = useState({ q: params.get("q") ?? recall("place"), x: params.get("x") || "", s: ["G", "P"].includes(params.get("s")) ? params.get("s") : "" });
  const [shown, setShown] = useKept("shown", PAGE);
  const [everything, setEverything] = useKept("everything", false);
  const box = useRef(null);
  const quick = useMemo(() => (list ? busiest(list, 6) : []), [list]);
  const kinds = useMemo(() => (list && KIND_LABEL[type] ? [...new Set(list.rows.map((r) => r[6].split("|")[0]))].sort() : []), [list, type]);
  const kind = kinds.includes(asked.x) ? asked.x : "", place = asked.q.trim();
  const result = useMemo(() => list && findPlaces(list, place, kind, asked.s), [list, place, kind, asked.s]);
  const change = (part) => {
    const next = { ...asked, ...part };
    setAsked(next);
    setShown(PAGE);
    note("#/ospital", { t: type, q: next.q.trim(), x: next.x, s: next.s });
  };
  // A place is remembered for the next list. The name of a hospital is not.
  useEffect(() => { if (result && (!place || result.area)) remember("place", place); }, [result, place]);
  useTitle(t(type));
  return <><Back to="#/ospital" /><Head title={t(type)} lead={t(type + "Sub")} />
    <div className="ask"><label htmlFor="fq">{t("whereAreYou")}</label>
      <input ref={box} id="fq" type="search" maxLength={80} autoComplete="off" enterKeyHint="search" placeholder={t("whereHint")} value={asked.q} onChange={(e) => change({ q: e.target.value })} />
      {quick.length > 0 && <div><p className="sub" id="quicktext">{t("orPick")}</p><div className="chips" role="group" aria-labelledby="quicktext">{quick.map((n) => <button key={n} type="button" className="chip" aria-pressed={n.toLowerCase() === place.toLowerCase()} onClick={() => change({ q: n })}>{n}</button>)}</div></div>}
    </div>
    {!NO_SECTOR.includes(type) && <Fold keep="filters" open={Boolean(params.get("s") || params.get("x"))} title={t("moreFilters")}><div className="filters">
      {KIND_LABEL[type] && <div><label htmlFor="fx">{t(KIND_LABEL[type])}</label><select id="fx" value={kind} onChange={(e) => change({ x: e.target.value })}><option value="">{t("all")}</option>{kinds.map((k) => <option key={k} value={k}>{kindName(k)}</option>)}</select></div>}
      <div><label htmlFor="fs">{t("sector")}</label><select id="fs" value={asked.s} onChange={(e) => change({ s: e.target.value })}><option value="">{t("both")}</option><option value="G">{t("pub")}</option><option value="P">{t("priv")}</option></select></div>
    </div></Fold>}
    {list
      ? <Found list={list} hits={result.rows} place={place} everything={everything} shown={shown} grow={() => setShown(shown + PAGE * 2)} showAll={() => { setEverything(true); change({ q: "" }); box.current.focus(); }} />
      : <Loading failed={failed} retry={retry} />}
  </>;
}

function Found({ list, hits, place, everything, shown, grow, showAll }) {
  const { t, number, longDate } = useWords();
  const all = <button type="button" className="button" onClick={showAll}>{t("tryAll")}</button>;
  const official = <p className="sub">{t("listOf", { d: longDate(list.asOf) })}. <Out href={list.src}>{t("officialList")}</Out></p>;
  if (!place && !everything && hits.length > SMALL_LIST) return <div><div className="state callout" role="status"><p>{t("pickFirst", { n: number(hits.length) })}</p>{all}</div>{official}</div>;
  if (!hits.length) return <div><div className="state" role="status"><p>{t("noPlace")}</p>{place && all}</div>{official}</div>;
  return <div>
    <p className="found" role="status">{t("found", { n: number(hits.length) })}</p><p className="note">{t("callFirst")}</p>
    <ul className="cards">{hits.slice(0, shown).map((r) => <Facility key={list.rows.indexOf(r)} r={r} province={list.provs[r[3]][0]} />)}</ul>
    <MoreButton left={hits.length - shown} items=".cards > li" shown={shown} grow={grow} />{official}
  </div>;
}

function Facility({ r, province }) {
  const { t, kindName } = useWords();
  const [name, street, town, , phone, sector, extra] = r, [kind, beds] = extra.split("|");
  const where = [street, town, province].filter((x, i, a) => x && a.indexOf(x) === i).join(", ");
  const about = [sector === "G" ? t("publicShort") : sector === "P" ? t("priv") : "", kindName(kind), beds ? t("beds", { n: beds }) : ""].filter(Boolean).join(" · ");
  const phones = phone.split(/\s*\/\s*/).filter(Boolean);
  return <li tabIndex={-1}><h2>{name}</h2><p>{where}</p><p className="sub">{about}</p><p className="actions">
    {phones.length ? phones.map((p, i) => <Phone key={i} p={p} />) : <span className="sub">{t("noPhone")}</span>}
    <Out className="button" href={"https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(`${name}, ${town}, ${province}`)}><Icon name="pin" />{t("map")}</Out>
  </p></li>;
}

function Phone({ p }) {
  const { t } = useWords();
  const digits = p.replace(/(loc|ext|local).*/i, "").replace(/\D/g, "");
  return digits.length >= 7 && digits.length <= 12 ? <a className="button" href={"tel:" + digits} aria-label={t("call", { p })}><Icon name="phone" />{p}</a> : <span className="sub">{p}</span>;
}

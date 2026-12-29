// Hospitals, clinics and pharmacies: first what, then where
import { useEffect, useMemo, useRef, useState } from "react";
import { TOPICS, useData } from "../data.js";
import { recall, remember } from "../device.js";
import { findNames, findPlaces, findTown, inPlace, inRegion, isTopic, label, onlyIn, onlyPlace, plain, REGIONS, regionOf, saysFacility, search } from "../logic.js";
import { useKept, useRouter } from "../router.js";
import { Back, Fixed, Head, Icon, Loading, MoreButton, Out, Tile, Tiles } from "../ui.jsx";
import { useTitle, useWords } from "../words.js";

const MAIN = { hosp: "hospital", yakap: "check", gamot: "pill", maternity: "heart", dialysis: "drop", dental: "check" };
const MORE = ["z", "cancer", "cancercare", "prenatal", "preglab", "ultrasound", "postnatal", "family", "ambulance", "surgery", "eye", "bite", "tb", "hiv", "mental", "mental2", "rehab", "sam", "rhd", "malaria", "covidtest", "covidcare", "drugrehab"];
export const PLACES = [...Object.keys(MAIN), ...MORE];
const KIND_LABEL = { hosp: "sizeLabel", z: "zLabel", rehab: "rehabLabel" };
const NO_SECTOR = ["prenatal"]; // PhilHealth's list does not say public or private
const PAGE = 12, FIRST = 5, SMALL_LIST = 60;

export default function Places({ params }) {
  return PLACES.includes(params.get("t")) ? <Finder type={params.get("t")} params={params} /> : <Kinds params={params} />;
}

const regionIn = (params) => (REGIONS.some((r) => r[0] === params.get("r")) ? params.get("r") : "");
const RegionOptions = ({ list, first }) => <><option value="">{first}</option>{REGIONS.filter((r) => !list || list.provs.some((p) => regionOf(p) === r[0])).map(([id, name]) => <option key={id} value={id}>{name}</option>)}</>;

// The search box for a place, with the regions beside it. `list` limits the regions to the ones that have something.
function Where({ box, list, q, region, onPlace, onRegion }) {
  const { t } = useWords();
  return <div className="ask">
    <div><label htmlFor="fq">{t("whereAreYou")}</label><input ref={box} id="fq" type="search" maxLength={80} autoComplete="off" enterKeyHint="search" placeholder={t("whereHint")} value={q} onChange={(e) => onPlace(e.target.value)} /></div>
    <div><label htmlFor="fr">{t("region")}</label><select id="fr" value={region} onChange={(e) => onRegion(e.target.value)}><RegionOptions list={list} first={t("allRegions")} /></select></div>
  </div>;
}

const link = (params) => "#/ospital?" + new URLSearchParams(Object.entries(params).filter((x) => x[1]));

// Hospitals, clinics and pharmacies that have the typed name. `found` comes from findNames. Each one opens its address and phone number.
export function Named({ index, found, q }) {
  const { t, number } = useWords(), [shown, setShown] = useState(FIRST);
  const times = useMemo(() => found.rows.reduce((m, r) => m.set(plain(r[0]), (m.get(plain(r[0])) || 0) + 1), new Map()), [found]);
  return <section><h2>{t("placesNamed")}</h2><Fixed q={q} fixed={found.fixed} />
    <p className="found" role="status">{t("found", { n: number(found.rows.length) })}</p>
    <Tiles>{found.rows.slice(0, shown).map((r) => {
      const [town, province] = index.places[r[1]], on = r[2].map((n) => index.types[n]), id = PLACES.find((x) => on.includes(x));
      // Branches of one drugstore have the same name, so the place is added
      return <Tile key={r[0] + r[1]} href={link({ t: id, q: times.get(plain(r[0])) > 1 ? `${r[0]}, ${label({ town, province })}` : r[0] })} title={r[0]} sub={`${t(id)} · ${label({ town, province })}`} icon={MAIN[id] || "pin"} />;
    })}</Tiles>
    <MoreButton left={found.rows.length - shown} items=".tiles > li a" shown={shown} grow={() => setShown(shown + PAGE)} /></section>;
}

// What is in the place people typed or the region they chose: one button for each kind of hospital, clinic or pharmacy, with how many.
// `town` comes from findTown. `short` shows only the main ones, for the first page.
export function Here({ index, town, region, q, onPick, short, children }) {
  const { t, number } = useWords(), place = town?.place, name = place ? label(place) : region && REGIONS.find((r) => r[0] === region)[1];
  const { here, around } = useMemo(() => (place ? inPlace(index, place) : region ? { here: inRegion(index, region) } : {}), [index, place, region]);
  const to = (id) => link(place ? { t: id, q: name, at: "1" } : { t: id, r: region });
  const tile = (id) => <Tile key={id} href={to(id)} title={t(id)} sub={t("countHere", { n: number(here[id]) }) + " · " + t(id + "Sub")} icon={MAIN[id]} />;
  // Nothing in this town? Then show how many the province has.
  const far = (id) => place.town && around[id] && <Tile key={id} href={link({ t: id, q: place.province, at: "1" })} title={t(id)} sub={t("noneHere", { n: number(around[id]), p: place.province })} icon={MAIN[id]} />;
  const others = town?.others.length > 0 && <section><h2>{t(place ? "otherPlace" : "whichPlace", { q })}</h2><div className="chips">{town.others.map((o) => <button key={o} type="button" className="chip" onClick={() => onPick(o)}>{o}</button>)}</div></section>;
  if (!name || (town && !place)) return <>{others}{children}</>;
  const more = MORE.filter((id) => here[id]);
  return <>
    <section><h2>{t("inPlace", { p: name })}</h2><p>{t("inPlaceSub")}</p><Tiles>{Object.keys(MAIN).map((id) => (here[id] ? tile(id) : place && far(id)))}</Tiles>
      {short && more.length > 0 && <a className="button wide" href={link({ q: name })}>{t("allInPlace", { p: name })}</a>}</section>
    {others}{children}
    {!short && more.length > 0 && <section><h2>{t("moreInPlace", { p: name })}</h2><Tiles>{more.map(tile)}</Tiles></section>}
  </>;
}

// Type a place to see what is there, or choose what you need first
function Kinds({ params }) {
  const { t, number } = useWords(), { note } = useRouter();
  const [asked, setAsked] = useState({ q: params.get("q") || "", r: regionIn(params) }), place = asked.q.trim();
  const { data: index, failed, retry } = useData("places");
  const town = useMemo(() => (index && place ? findTown(index, place, asked.r) : null), [index, place, asked.r]);
  // Not a place we know? It can be the name of a hospital, or an illness.
  const unsure = Boolean(index && place && (!town || town.fixed)), names = useData("names");
  const named = useMemo(() => (index && names.data && place ? findNames(index, names.data, place, asked.r) : null), [index, names.data, place, asked.r]);
  const topic = useMemo(() => { const word = unsure && (search(TOPICS, place).fixed || place); return word && isTopic(TOPICS, word) ? word : ""; }, [unsure, place]);
  const sure = Boolean(named?.rows.length && !named.fixed); // a name spelled right
  const region = town && !(town.fixed && sure) ? town.region : named?.rows.length ? named.region : asked.r;
  const change = (next) => { setAsked(next); note("#/ospital", { q: next.q.trim(), r: next.r }); };
  const onRegion = (r) => change({ r, q: r && index && place && findTown(index, place, r)?.region !== r ? "" : asked.q });
  const list = named?.rows.length > 0 && <Named key={place + asked.r} index={index} found={named} q={place} />;
  const here = (after) => <Here index={index} town={town} region={place ? "" : asked.r} q={place} onPick={(q) => change({ q, r: "" })}>{after}</Here>;
  const answer = () => {
    if (!index) return <Loading failed={failed} retry={retry} />;
    if (!unsure) return !place || onlyPlace(town, place) || !sure ? here(sure && list) : <>{list}{here()}</>;
    const illness = topic && <section><h2>{t("notPlace")}</h2><Tiles><Tile href={"#/?q=" + encodeURIComponent(topic)} title={t("seeTopic", { q: topic })} icon="search" /></Tiles></section>;
    if (sure) return <>{list}{illness}</>;
    if (illness) return illness;
    if (!named) return <Loading failed={names.failed} retry={names.retry} />;
    if (list && saysFacility(place)) return list;
    if (town) return <><Fixed q={place} fixed={town.fixed} />{here()}</>;
    return list || <p className="state" role="status">{t(saysFacility(place) ? "noName" : "noPlace")}</p>;
  };
  const tiles = (ids) => <Tiles>{ids.map((id) => <Tile key={id} href={link({ t: id })} title={t(id)} sub={t(id + "Sub")} icon={MAIN[id]} />)}</Tiles>;
  useTitle(t("placesTitle"));
  return <><Head title={t("placesTitle")} lead={t("placesLead")} />
    <Where q={asked.q} region={region} onPlace={(q) => change({ q, r: region })} onRegion={onRegion} />
    <div aria-live="polite">{(place || asked.r) && answer()}</div>
    {!place && !asked.r && <><section><h2>{t("placesNeed")}</h2>{tiles(Object.keys(MAIN))}</section><section><h2>{t("placesMore")}</h2>{tiles(MORE)}</section></>}</>;
}

function Finder({ type, params }) {
  const { t, kindName } = useWords(), { note } = useRouter();
  const { data: list, failed, retry } = useData("providers/" + type);
  const linked = params.has("q") || params.has("r"); // a place in the address wins over the remembered one
  const [asked, setAsked] = useState({ q: linked ? params.get("q") || "" : recall("place"), r: linked ? regionIn(params) : recall("region"), at: params.get("at") === "1", x: params.get("x") || "", s: ["G", "P"].includes(params.get("s")) ? params.get("s") : "" });
  const [shown, setShown] = useKept("shown", PAGE);
  const [everything, setEverything] = useKept("everything", false);
  const box = useRef(null);
  const kinds = useMemo(() => (list && KIND_LABEL[type] ? [...new Set(list.rows.map((r) => r[6].split("|")[0]))].sort() : []), [list, type]);
  const kind = kinds.includes(asked.x) ? asked.x : "", place = asked.q.trim();
  // `at`: people tapped this exact place, so the list has only what is there. Typing searches everywhere again.
  const at = asked.at && Boolean(place);
  const result = useMemo(() => list && (at ? findPlaces(onlyIn(list, place), "", kind, asked.s) : findPlaces(list, place, kind, asked.s, asked.r)), [list, place, at, kind, asked.s, asked.r]);
  const region = result ? result.region : asked.r;
  const change = (part) => {
    const next = { ...asked, r: region, ...("q" in part ? { at: false } : {}), ...part };
    setAsked(next);
    setShown(PAGE);
    note("#/ospital", { t: type, q: next.q.trim(), at: next.at ? "1" : "", r: next.r, x: next.x, s: next.s });
  };
  // Choosing a region clears a typed place that is somewhere else
  const onRegion = (r) => {
    change({ r, q: r && list && place && findPlaces(list, place, "", "", r).region !== r ? "" : asked.q });
    document.getElementById("fr").focus();
  };
  // A place is remembered for the next list. The name of a hospital is not.
  useEffect(() => { if (result && (!place || at || result.area)) { remember("place", result.fixed || place); remember("region", result.region); } }, [result, place, at]);
  useTitle(t(type));
  return <><Back to="#/ospital" /><Head title={t(type)} />
    <Where box={box} list={list} q={asked.q} region={region} onPlace={(q) => change({ q })} onRegion={onRegion} />
    {!NO_SECTOR.includes(type) && <div className="filters pair">
      {KIND_LABEL[type] && <div><label htmlFor="fx">{t(KIND_LABEL[type])}</label><select id="fx" value={kind} onChange={(e) => change({ x: e.target.value })}><option value="">{t("all")}</option>{kinds.map((k) => <option key={k} value={k}>{kindName(k)}</option>)}</select></div>}
      <div><label htmlFor="fs">{t("sector")}</label><select id="fs" value={asked.s} onChange={(e) => change({ s: e.target.value })}><option value="">{t("both")}</option><option value="G">{t("pub")}</option><option value="P">{t("priv")}</option></select></div>
    </div>}
    {list
      ? <Found list={list} hits={result.rows} fixed={result.fixed} sized={type === "hosp"} place={place} region={region} onRegion={onRegion} everything={everything} shown={shown} grow={() => setShown(shown + PAGE * 2)} showAll={() => { setEverything(true); change({ q: "", r: "" }); box.current.focus(); }} />
      : <Loading failed={failed} retry={retry} />}
  </>;
}

function Found({ list, hits, fixed, sized, place, region, onRegion, everything, shown, grow, showAll }) {
  const { t, number, longDate } = useWords();
  const all = <button type="button" className="button" onClick={showAll}>{t("tryAll")}</button>;
  const official = <p className="sub">{t("listOf", { d: longDate(list.asOf) })}. <Out href={list.src}>{t("officialList")}</Out></p>;
  if (!place && !region && !everything && hits.length > SMALL_LIST) return <div><div className="state callout" role="status"><p>{t("pickFirst", { n: number(hits.length) })}</p><p className="actions"><select className="button main" aria-label={t("chooseRegion")} value="" onChange={(e) => onRegion(e.target.value)}><RegionOptions list={list} first={t("chooseRegion")} /></select>{all}</p></div>{official}</div>;
  if (!hits.length) return <div><div className="state" role="status"><p>{t("noPlace")}</p>{(place || region) && all}</div>{official}</div>;
  return <div>
    <Fixed q={place} fixed={fixed} />
    <p className="found" role="status">{t("found", { n: number(hits.length) })}</p>{sized && hits.length > 1 && <p className="sub">{t("bigFirst")}</p>}<p className="note">{t("callFirst")}</p>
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

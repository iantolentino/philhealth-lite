import { useMemo, useRef, useState } from "react";
import { conditions, TOPICS, useData } from "../data.js";
import { findTown, isTopic, search } from "../logic.js";
import { useRouter } from "../router.js";
import { Back, BenefitTiles, Fixed, Fold, Head, Hotline, Medicine, Tile, Tiles } from "../ui.jsx";
import { useTitle, useWords } from "../words.js";
import { Here } from "./Places.jsx";

const COMMON = { altapresyon: ["Altapresyon", "High blood"], diabetes: ["Diabetes", "Diabetes"], dengue: ["Dengue", "Dengue"], pulmonya: ["Pulmonya", "Pneumonia"], kidney: ["Dialysis", "Dialysis"], panganganak: ["Panganganak", "Childbirth"], "breast-cancer": ["Breast cancer", "Breast cancer"] };

export default function Home({ params }) {
  const { t } = useWords(), { note } = useRouter();
  const [q, setQ] = useState(params.get("q") || "");
  const input = useRef(null), results = useRef(null);
  const change = (next) => { setQ(next); note("#/", { q: next.trim() }); };
  useTitle("");
  return <>
    <div className="hero"><Head title={t("homeTitle")} />
      <form className="search" role="search" onSubmit={(e) => { e.preventDefault(); input.current.blur(); results.current.scrollIntoView({ block: "start" }); }}>
        <div className="search-line">
          <input ref={input} id="q" type="search" aria-label={t("searchLabel")} autoComplete="off" maxLength={80} enterKeyHint="search" placeholder={t("searchHint")} value={q} onChange={(e) => change(e.target.value)} />
          <button className="button main" type="submit">{t("searchButton")}</button>
        </div>
      </form>
    </div>
    <div ref={results} aria-live="polite">{q.trim() ? <Results q={q.trim()} onPick={change} /> : <Start />}</div>
  </>;
}

function Start() {
  const { t, pick } = useWords();
  return <>
    <section><h2>{t("common")}</h2><div className="chips common" role="group" aria-label={t("common")}>{Object.entries(COMMON).map(([id, name]) => <a key={id} className="chip" href={"#/sakit/" + id}>{pick(name)}</a>)}</div></section>
    <section><h2>{t("start")}</h2><Tiles>
      <Tile href="#/walang-sakit" title={t("tileHealthy")} sub={t("tileHealthySub")} icon="heart" />
      <Tile href="#/benepisyo" title={t("tileSick")} sub={t("tileSickSub")} icon="hospital" />
      <Tile href="#/gamot" title={t("tileMeds")} sub={t("tileMedsSub")} icon="pill" />
      <Tile href="#/ospital" title={t("tilePlaces")} sub={t("tilePlacesSub")} icon="pin" />
      <Tile href="#/gabay" title={t("tileGuide")} sub={t("tileGuideSub")} icon="guide" />
      <Tile href="#/mga-sakit" title={t("allIllness", { n: conditions.length })} sub={t("allIllnessSub")} icon="list" />
    </Tiles></section>
  </>;
}

function Results({ q, onPick }) {
  const { t, tr, range } = useWords();
  const { fixed, parts } = useMemo(() => search(TOPICS, q), [q]);
  // A town, city or province: show what is there. When it is also an illness, like "bato", the illness comes first.
  const { data: index } = useData("places");
  const town = useMemo(() => {
    const found = index && findTown(index, q);
    return found && (found.exact || !parts.length || (fixed && !found.fixed)) ? found : null;
  }, [index, q, parts, fixed]);
  const here = town && <Here index={index} town={town} q={q} onPick={onPick} short />;
  const all = <a className="button" href={"#/listahan?q=" + encodeURIComponent(q)}>{t("searchFull")}</a>;
  if (town && !isTopic(TOPICS, q)) return <><Fixed q={q} fixed={town.fixed} />{here}<section><p>{t("notHere")}</p>{all}</section></>;
  if (!parts.length) return <div className="state"><h2>{t("noResult", { q })}</h2><p>{t("noResultText")}</p>{all}<p>{t("callHotline")} <Hotline /></p></div>;
  const show = {
    illnesses: (list) => <section key="ill"><h2>{t("rIllness")}</h2><Tiles>{list.slice(0, 8).map((c) => <Tile key={c.id} href={"#/sakit/" + c.id} title={tr(c, "name")} sub={c.rows.length ? `${t("pays")}: ${range(c.rows.map((r) => r[1]))}` : t("onlyConsult")} />)}</Tiles></section>,
    benefits: (list) => <section key="ben"><h2>{t("rBenefits")}</h2><BenefitTiles list={list.slice(0, 4)} /></section>,
    medicines: (list) => <section key="med"><h2>{t("rMeds")}</h2><div className="folds">{list.slice(0, 6).map((m) => <Medicine key={m.name} m={m} />)}</div></section>,
  };
  return <>
    <Fixed q={q} fixed={fixed} />
    {parts.map((p) => show[p.kind](p.items))}
    {here}
    <section><p>{t("notHere")}</p>{all}</section>
  </>;
}

export function AllIllnesses() {
  const { t, tr } = useWords();
  useTitle(t("illnessTitle"));
  const groups = [...new Map(conditions.map((c) => [c.cat, tr(c, "cat")]))].sort((a, b) => a[1].localeCompare(b[1]));
  return <><Back to="#/" /><Head title={t("illnessTitle")} lead={t("illnessLead")} />
    <div className="folds">{groups.map(([cat, name]) => {
      const list = conditions.filter((c) => c.cat === cat).sort((a, b) => tr(a, "name").localeCompare(tr(b, "name")));
      return <Fold key={cat} keep={cat} title={<span><strong>{name}</strong> <span className="count">{list.length}</span></span>}><ul className="links">{list.map((c) => <li key={c.id}><a href={"#/sakit/" + c.id}>{tr(c, "name")}</a></li>)}</ul></Fold>;
    })}</div></>;
}

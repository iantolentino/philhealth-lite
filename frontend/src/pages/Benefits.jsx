import { benefits, byId, conditions } from "../data.js";
import { Back, BenefitTiles, Head, IllnessLinks, PlaceTiles, Sources } from "../ui.jsx";
import { useTitle, useWords } from "../words.js";
import NotFound from "./NotFound.jsx";

const WHO = [["lahat", "all"], ["bata", "child"], ["babae", "woman"], ["buntis", "pregnant"], ["50", "fifty"]];

function Tabs({ healthy }) {
  const { t } = useWords();
  return <div className="switch" role="group" aria-label={t("benefitTabs")}>
    <a href="#/walang-sakit" aria-current={healthy || undefined}>{t("tabHealthy")}</a><a href="#/benepisyo" aria-current={!healthy || undefined}>{t("tabSick")}</a>
  </div>;
}

export function Healthy({ params }) {
  const { t } = useWords();
  const who = WHO.some((w) => w[0] === params.get("para")) ? params.get("para") : "lahat";
  useTitle(t("healthyTitle"));
  return <><Tabs healthy /><Head title={t("healthyTitle")} lead={t("healthyLead")} />
    <h2 className="small">{t("forWho")}</h2>
    <div className="chips" role="group" aria-label={t("forWho")}>{WHO.map(([k, name]) => <a key={k} className="chip" data-replace="" href={"#/walang-sakit?para=" + k} aria-current={k === who || undefined}>{t(name)}</a>)}</div>
    <BenefitTiles list={benefits.filter((b) => b.healthy && (who === "lahat" || b.who.includes(who)))} />
    <section><p>{t("notMember")}</p><a className="button" href="#/gabay?buksan=rehistro">{t("howRegister")}</a></section>
  </>;
}

export function Sick() {
  const { t } = useWords();
  useTitle(t("sickTitle"));
  return <><Tabs /><Head title={t("sickTitle")} lead={t("sickLead")} /><p><a className="button main" href="#/">{t("searchIllness")}</a></p><BenefitTiles list={benefits.filter((b) => !b.healthy)} /></>;
}

export function Benefit({ id }) {
  const b = byId(benefits, id);
  return b ? <Page b={b} /> : <NotFound />;
}

function Page({ b }) {
  const { t, tr } = useWords();
  const forWhat = conditions.filter((c) => c.ben.includes(b.id)), items = (list) => list.map((x) => <li key={x}>{x}</li>);
  useTitle(tr(b, "name"));
  return <><Back to={b.healthy ? "#/walang-sakit" : "#/benepisyo"} />
    <div className="answer-card"><Head title={tr(b, "name")} /><p className="verdict">{tr(b, "sum")}</p></div>
    <section><h2>{t("whatGet")}</h2><ul className="plain">{items(tr(b, "what"))}</ul>{b.note && <p className="note">{tr(b, "note")}</p>}</section>
    <section><h2>{t("howUse")}</h2><ol className="steps">{items(tr(b, "how"))}</ol></section>
    <section><h2>{t("whereGo")}</h2><PlaceTiles ids={b.go} /></section>
    {b.id === "gamot" && <section><a className="button main" href="#/gamot">{t("seeMeds")}</a></section>}
    {forWhat.length > 0 && forWhat.length < 25 && <section><h2>{t("usedFor")}</h2><p><IllnessLinks list={forWhat} /></p></section>}
    <Sources list={b.src} />
  </>;
}

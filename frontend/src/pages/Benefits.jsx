import { benefits, byId, conditions } from "../data.js";
import { useRouter } from "../router.js";
import { Back, BenefitTiles, Head, IllnessLinks, PlaceTiles, Sources } from "../ui.jsx";
import { useTitle, useWords } from "../words.js";
import NotFound from "./NotFound.jsx";

const WHO = [["lahat", "all"], ["bata", "child"], ["buntis", "pregnant"], ["50", "fifty"]];
// The filters of the "sick" page: the first ones are buttons, the others are in the list
export const SICK = [["lahat", "all"], ["bata", "child"], ["gamot", "navMeds"]];
export const SICK_MORE = [["ospital", "kHospital"], ["bato", "kKidney"], ["kanser-puso", "kCancer"], ["impeksyon", "kInfection"], ["therapy", "kTherapy"], ["isip", "kMind"]];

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
  return <><Tabs healthy /><Head title={t("healthyTitle")} />
    <div className="chips who" role="group" aria-label={t("forWho")}>{WHO.map(([k, name]) => <a key={k} className="chip" data-replace="" href={"#/walang-sakit?para=" + k} aria-current={k === who || undefined}>{t(name)}</a>)}</div>
    <BenefitTiles list={benefits.filter((b) => b.healthy && (who === "lahat" || b.who.includes(who)))} />
  </>;
}

export function Sick({ params }) {
  const { t } = useWords(), { go } = useRouter();
  const kind = [...SICK, ...SICK_MORE].some((k) => k[0] === params.get("uri")) ? params.get("uri") : "lahat", more = SICK_MORE.some((k) => k[0] === kind);
  const at = (k) => "#/benepisyo" + (k === "lahat" ? "" : "?uri=" + k);
  useTitle(t("sickTitle"));
  return <><Tabs /><Head title={t("sickTitle")} />
    <div className="chips who one-row" role="group" aria-label={t("benefitTabs")}>
      {SICK.map(([k, name]) => <a key={k} className="chip" data-replace="" href={at(k)} aria-current={k === kind || undefined}>{t(name)}</a>)}
      <select className="chip" data-on={more || undefined} aria-label={t("moreKinds")} value={more ? kind : ""} onChange={(e) => go(at(e.target.value || "lahat"), { replace: true })}>
        <option value="">{t("moreKinds")}</option>{SICK_MORE.map(([k, name]) => <option key={k} value={k}>{t(name)}</option>)}
      </select>
    </div>
    {more && <h2>{t(SICK_MORE.find((k) => k[0] === kind)[1])}</h2>}
    <BenefitTiles list={benefits.filter((b) => !b.healthy && (kind === "lahat" || b.kind.includes(kind)))} />
  </>;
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
    <div className="answer-card"><div className="top-part"><Head title={tr(b, "name")} /></div><div className="low-part"><p className="says">{tr(b, "sum")}</p></div></div>
    <section><h2>{t("whatGet")}</h2><ul className="plain">{items(tr(b, "what"))}</ul>{b.note && <p className="note">{tr(b, "note")}</p>}</section>
    <section><h2>{t("howUse")}</h2><ol className="steps">{items(tr(b, "how"))}</ol></section>
    <section><h2>{t("whereGo")}</h2><PlaceTiles ids={b.go} /></section>
    {b.id === "gamot" && <section><a className="button main" href="#/gamot">{t("seeMeds")}</a></section>}
    {forWhat.length > 0 && forWhat.length < 25 && <section><h2>{t("usedFor")}</h2><p><IllnessLinks list={forWhat} /></p></section>}
    <Sources list={b.src} />
  </>;
}

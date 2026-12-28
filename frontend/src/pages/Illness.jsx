import { flushSync } from "react-dom";
import { benefits, byId, conditions, medicineNamed } from "../data.js";
import { peso } from "../logic.js";
import { useKept } from "../router.js";
import { Back, BenefitTiles, Fold, Head, Icon, Medicine, PlaceTiles, Sources } from "../ui.jsx";
import { useTitle, useWords } from "../words.js";
import NotFound from "./NotFound.jsx";

const FEW = 5; // medicines shown before "show all"
const CIRCULARS = "https://www.philhealth.gov.ph/circulars/2026/";

export default function Illness({ id }) {
  const c = byId(conditions, id);
  return c ? <Page c={c} /> : <NotFound />;
}

function Page({ c }) {
  const { t, tr, en, range } = useWords();
  const amounts = c.rows.map((r) => r[1]), labels = en ? c.en.rows : c.rows.map((r) => r[0]), count = c.med.length + c.med2.length;
  const jumps = [["where", t("whereGo")], count > 0 && ["meds", `${t("navMeds")} (${count})`], c.ben.length > 0 && ["more", t("otherBenefits")]].filter(Boolean);
  const jump = (to) => { const part = document.getElementById(to); part.scrollIntoView({ block: "start" }); part.querySelector("h2").focus({ preventScroll: true }); };
  useTitle(tr(c, "name"));
  return <>
    <Back to="#/" />
    <div className="answer-card">
      <div className="top-part"><Head title={tr(c, "name")} />
        <p className="verdict"><Icon name="check" />{t(amounts.length ? "covered" : count ? "coveredMeds" : "coveredConsult")}</p>
      </div>
      <div className="low-part">{amounts.length
        ? <><p className="pays"><span>{t("pays")}</span> <strong>{range(amounts)}</strong>{new Set(amounts).size > 1 && <> <span>{t("depends")}</span></>}</p><p className="sub">{t("notCash")}</p></>
        : <p>{t("noAmount")}</p>}
      </div>
    </div>
    {c.note && <p className="note">{tr(c, "note")}</p>}
    <div className="chips jumps" role="group" aria-label={t("jump")}>{jumps.map(([to, text]) => <button key={to} type="button" className="chip" onClick={() => jump(to)}>{text}</button>)}</div>
    {amounts.length > 0 && <section><h2>{t("howMuch")}</h2>
      <table className="amounts"><thead><tr><th scope="col">{t("forWhat")}</th><th scope="col">{t("amount")}</th></tr></thead>
        <tbody>{c.rows.map(([, amount, small, code], i) => <tr key={i}><th scope="row">{labels[i]}{code !== "Z" && <span className="sub">{t("code")} {code}</span>}</th><td>{peso(amount)}{small > 0 && <span className="sub">{t("inInfirmary", { a: peso(small) })}</span>}</td></tr>)}</tbody></table>
      <Fold keep="bill" group="" title={t("readBill")}><p>{t("readBillText")}</p>{c.rows.some((r) => r[2]) && <p>{t("infirmaryText")}</p>}</Fold></section>}
    <section id="where"><h2 tabIndex={-1}>{t("whereGo")}</h2><PlaceTiles ids={c.go} pack={c.z} /></section>
    {count > 0 && <Medicines c={c} count={count} />}
    {c.ben.length > 0 && <section id="more"><h2 tabIndex={-1}>{t("otherBenefits")}</h2><BenefitTiles list={c.ben.map((x) => byId(benefits, x))} /></section>}
    <Sources list={[...new Set([...c.src, ...(c.med.length ? [CIRCULARS + "PC2026-0007.pdf"] : []), ...(count ? [CIRCULARS + "PC2026-0022.pdf"] : [])])]} />
  </>;
}

function Medicines({ c, count }) {
  const { t } = useWords();
  const [all, setAll] = useKept("all medicines", false);
  const official = all ? c.med : c.med.slice(0, FEW), other = all ? c.med2 : c.med2.slice(0, Math.max(0, FEW - c.med.length));
  const list = (names) => <div className="folds">{names.map((n) => <Medicine key={n} m={medicineNamed(n)} />)}</div>;
  const showAll = (e) => {
    const part = e.currentTarget.parentElement;
    flushSync(() => setAll(true));
    part.querySelectorAll(".med summary")[FEW].focus();
  };
  return <section id="meds"><h2 tabIndex={-1}>{t("medsHead")}</h2><p>{t("medsText")}</p>
    {official.length > 0 && <><h3>{t("medsOfficial")}</h3>{list(official)}</>}
    {other.length > 0 && <div><h3>{t("medsOther")}</h3><p className="sub">{t("medsOtherText")}</p>{list(other)}</div>}
    {count > FEW && !all && <button type="button" className="button wide" onClick={showAll}>{t("showAllMeds", { n: count })}</button>}
  </section>;
}

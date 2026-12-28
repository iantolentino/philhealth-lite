import { useMemo, useState } from "react";
import { medicines } from "../data.js";
import { search } from "../logic.js";
import { useKept, useRouter } from "../router.js";
import { Fixed, Head, Medicine, MoreButton, Sources } from "../ui.jsx";
import { useTitle, useWords } from "../words.js";

const PAGE = 20;
const ALL = { medicines };
const byName = [...medicines].sort((a, b) => a.name.localeCompare(b.name));

export default function Medicines({ params }) {
  const { t, tr, is2027 } = useWords(), { note } = useRouter();
  const groups = [...new Map(medicines.map((m) => [m.group, tr(m, "group")]))];
  const [q, setQ] = useState(params.get("q") || "");
  const [group, setGroup] = useState(groups.some((g) => g[0] === params.get("uri")) ? params.get("uri") : "");
  const [shown, setShown] = useKept("shown", PAGE);
  const { fixed, parts } = useMemo(() => search(ALL, q), [q]);
  const list = useMemo(() => (q.trim() ? parts[0]?.items || [] : byName).filter((m) => !group || m.group === group), [q, parts, group]);
  const change = (nextQ, nextGroup) => { setQ(nextQ); setGroup(nextGroup); setShown(PAGE); note("#/gamot", { q: nextQ.trim(), uri: nextGroup }); };
  useTitle(t("medsTitle"));
  return <><Head title={t("medsTitle")} />
    <p className="note">{t(is2027 ? "medsLeadNow" : "medsLeadSoon")}</p>
    <p className="actions"><a className="button" href="#/benepisyo/gamot">{t("howMeds")}</a><a className="button" href="#/ospital?t=gamot">{t("findPharmacy")}</a></p>
    <div className="filters">
      <div><label htmlFor="mq">{t("medSearch")}</label><input id="mq" type="search" maxLength={80} autoComplete="off" enterKeyHint="search" value={q} onChange={(e) => change(e.target.value, group)} /></div>
      <div><label htmlFor="mg">{t("medType")}</label><select id="mg" value={group} onChange={(e) => change(q, e.target.value)}><option value="">{t("all")}</option>{groups.map(([k, name]) => <option key={k} value={k}>{name}</option>)}</select></div>
    </div>
    <Fixed q={q.trim()} fixed={fixed} />
    <p className="found" role="status">{t("medCount", { n: list.length })}</p>
    <div>{list.length
      ? <><div className="folds">{list.slice(0, shown).map((m) => <Medicine key={m.name + (list.length === 1)} m={m} only={list.length === 1} />)}</div><MoreButton left={list.length - shown} items=".med" shown={shown} grow={() => setShown(shown + 40)} /></>
      : <div className="state"><p>{t("medNone")}</p></div>}</div>
    <p className="sub">{t("medFoot")}</p>
    <Sources list={["https://www.philhealth.gov.ph/circulars/2026/PC2026-0022.pdf", "https://www.philhealth.gov.ph/circulars/2026/PC2026-0007.pdf"]} />
  </>;
}

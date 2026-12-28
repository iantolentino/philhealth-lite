// Small pieces used on many pages
import { flushSync } from "react-dom";
import { conditions } from "./data.js";
import { peso } from "./logic.js";
import { useKept } from "./router.js";
import { useWords } from "./words.js";

export const Icon = ({ name }) => <svg className="icon" aria-hidden="true"><use href={"#i-" + name} /></svg>;
export const Hotline = () => <a href="tel:+63286622588">(02) 8662-2588</a>;
export const Out = ({ href, children, ...rest }) => <a href={href} target="_blank" rel="noopener noreferrer" {...rest}>{children}</a>;
export const Head = ({ title, lead }) => <><h1 tabIndex={-1}>{title}</h1>{lead && <p className="lead">{lead}</p>}</>;
export function Back({ to }) {
  const { t } = useWords();
  return <p className="back"><a href={to} data-back=""><Icon name="back" />{t("back")}</a></p>;
}

export const Tiles = ({ children }) => <ul className="tiles">{children}</ul>;
export const Tile = ({ href, title, sub, icon }) => (
  <li><a className="tile" href={href}>{icon && <Icon name={icon} />}<span><strong>{title}</strong>{sub && <span className="sub">{sub}</span>}</span><Icon name="next" /></a></li>
);
// Where to go: one tile for each kind of hospital, clinic or pharmacy
export function PlaceTiles({ ids, pack }) {
  const { t } = useWords();
  return <Tiles>{ids.map((id) => <Tile key={id} href={"#/ospital?t=" + id + (id === "z" && pack ? "&x=" + encodeURIComponent(pack) : "")} title={t(id)} sub={t(id + "Sub")} icon="pin" />)}</Tiles>;
}
export function BenefitTiles({ list }) {
  const { tr } = useWords();
  return <Tiles>{list.map((b) => <Tile key={b.id} href={"#/benepisyo/" + b.id} title={tr(b, "name")} sub={tr(b, "sum")} />)}</Tiles>;
}
export function IllnessLinks({ list }) {
  const { tr } = useWords();
  return list.map((c, i) => <span key={c.id}>{i > 0 && ", "}<a href={"#/sakit/" + c.id}>{tr(c, "name")}</a></span>);
}

// A part that opens and closes. It stays open when the language changes or when people come back to the page.
// Opening one closes the others in the same group. The tapped title stays where it is on the screen.
const TIME = 240;
function move(details, opening) {
  const inside = details.lastElementChild, quick = !inside.animate || matchMedia("(prefers-reduced-motion: reduce)").matches;
  const from = details.open ? inside.offsetHeight : 0;
  inside.getAnimations?.().forEach((a) => a.cancel());
  if (opening) details.open = true;
  details.toggleAttribute("data-closing", !opening);
  const done = () => { if (!opening) { details.open = false; details.removeAttribute("data-closing"); } };
  if (quick) return done();
  const size = (h) => ({ height: h + "px", opacity: h ? 1 : 0, overflow: "hidden" });
  inside.animate([size(from), size(opening ? inside.scrollHeight : 0)], { duration: TIME, easing: "ease-out" }).onfinish = done;
}
function hold(el) {
  const top = el.getBoundingClientRect().top, start = performance.now();
  const step = () => {
    const off = el.getBoundingClientRect().top - top;
    if (Math.abs(off) >= 1) window.scrollBy(0, off);
    if (performance.now() - start < TIME + 60) requestAnimationFrame(step);
  };
  step();
}
export function Fold({ id, keep = id, open: atFirst = false, group = "list", className = "fold", title, children }) {
  const [open, setOpen] = useKept("fold:" + keep, atFirst);
  const tap = (e) => {
    e.preventDefault();
    const own = e.currentTarget.parentElement, opening = !own.open || own.hasAttribute("data-closing");
    if (opening && group) for (const other of document.querySelectorAll(`#view details[open][data-group="${group}"]`)) if (other !== own) move(other, false);
    move(own, opening);
    hold(e.currentTarget);
  };
  return <details id={id} className={className} data-group={group || undefined} open={open} onToggle={(e) => setOpen(e.currentTarget.open)}><summary onClick={tap}>{title}</summary><div className="inside">{children}</div></details>;
}

export function Sources({ list }) {
  const { t } = useWords();
  const name = (url) => {
    const m = url.match(/(PA|PC|circ)[-_]?(\d{4})[-_](\d{4})/);
    return m ? `PhilHealth ${m[1] === "PA" ? "Advisory" : "Circular"} ${m[2]}-${m[3]}` : t("srcBenefits");
  };
  return <Fold keep="sources" group="" className="fold sources" title={t("sources")}><ul className="plain">{list.map((u) => <li key={u}><Out href={u}>{name(u)}</Out></li>)}</ul></Fold>;
}

export function Medicine({ m, only = false }) {
  const { t, tr, range, medStart } = useWords();
  const start = medStart(m), forWhat = conditions.filter((c) => c.med.includes(m.name) || c.med2.includes(m.name));
  return (
    <Fold keep={m.name + (only ? " only" : "")} open={only} className="fold med" title={<span><strong>{m.name}</strong><span className="sub">{t("use", { u: tr(m, "use") })}</span>{start && <span className="tag">{start}</span>}</span>}>
      <table><caption>{t("medCaption")}</caption><tbody>{m.preps.map(([prep, fee], i) => <tr key={i}><th scope="row">{prep}</th><td>{fee ? peso(fee) : t("noPrice")}</td></tr>)}</tbody></table>
      {forWhat.length > 0 && <p>{t("related")} <IllnessLinks list={forWhat} /></p>}
    </Fold>
  );
}

// Shows the next items, then moves the keyboard to the first new one
export function MoreButton({ left, items, shown, grow }) {
  const { t, number } = useWords();
  if (left <= 0) return null;
  const more = (e) => {
    const list = e.currentTarget.parentElement;
    flushSync(grow);
    const first = list.querySelectorAll(items)[shown];
    (first?.querySelector("summary") || first)?.focus();
  };
  return <button type="button" className="button wide" onClick={more}>{t("showMore", { n: number(left) })}</button>;
}

// Says what was searched instead when a word was typed wrong
export function Fixed({ q, fixed }) {
  const { t } = useWords();
  return fixed ? <p className="fixed" role="status">{t("fixedTo", { q, f: fixed })}</p> : null;
}

export function Loading({ failed, retry }) {
  const { t } = useWords();
  return failed
    ? <div className="state" role="alert"><p>{t("failed")}</p><button type="button" className="button" onClick={retry}>{t("retry")}</button></div>
    : <div className="bones" role="status"><span className="unseen">{t("loading")}</span>{[1, 2, 3, 4].map((n) => <div key={n} aria-hidden="true"><i /><i /><i /></div>)}</div>;
}

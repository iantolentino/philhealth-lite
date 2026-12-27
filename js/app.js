// Pages of PhilHealth Lite. Data comes from data/*.js, words from js/text.js, search rules from js/logic.js.
(function () {
  "use strict";
  const { conditions, benefits, medicines } = window.PHL_APP;
  const { peso, searchConditions, searchBenefits, searchMedicines, filterRates, contribution, csv, findPlaces, busiest } = window.PHL;
  const TEXT = window.PHL_TEXT, KINDS = window.PHL_KINDS;
  const view = document.getElementById("view");
  const $ = (id) => document.getElementById(id);
  const byId = (list, id) => list.find((x) => x.id === id);

  // Everything put in the page goes through esc(), including what people type
  const esc = (v) => String(v).replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
  const icon = (name) => `<svg class="icon" aria-hidden="true"><use href="#i-${name}"></use></svg>`;

  // ---------- Things remembered on this device only. Private windows may refuse, and that is fine.
  const remember = (key, value) => { try { localStorage.setItem("phl-" + key, value); } catch (e) { /* not saved */ } };
  const recall = (key) => { try { return localStorage.getItem("phl-" + key) || ""; } catch (e) { return ""; } };

  // ---------- Language
  let lang = ["tl", "en"].includes(new URLSearchParams(location.search).get("lang")) ? new URLSearchParams(location.search).get("lang") : recall("lang") === "en" ? "en" : "tl";
  const fill = (text, values) => text.replace(/\{(\w)\}/g, (_, k) => values[k]);
  const t = (key, values = {}) => fill(TEXT[key][lang === "en" ? 1 : 0], values);
  const tr = (item, key) => (lang === "en" && item.en[key]) || item[key];
  const kindName = (k) => (KINDS[k] ? KINDS[k][lang === "en" ? 1 : 0] : k);
  const number = (n) => n.toLocaleString("en-PH");
  const longDate = (iso) => new Date(iso + "T00:00:00+08:00").toLocaleDateString(lang === "en" ? "en-PH" : "fil-PH", { year: "numeric", month: "long", day: "numeric", timeZone: "Asia/Manila" });
  const is2027 = Date.now() >= Date.parse("2027-01-01T00:00:00+08:00");

  const MAIN_PLACES = ["hosp", "yakap", "gamot", "maternity", "dialysis", "dental"];
  const MORE_PLACES = ["z", "cancer", "eye", "tb", "bite", "hiv", "mental", "mental2", "family", "surgery", "rehab", "sam", "malaria", "rhd", "drugrehab"];
  const PLACES = [...MAIN_PLACES, ...MORE_PLACES];
  const PLACE_ICON = { hosp: "hospital", yakap: "check", gamot: "pill", maternity: "heart", dialysis: "drop", dental: "check" };
  const EXTRA_LABEL = { hosp: "sizeLabel", z: "zLabel", rehab: "rehabLabel" };

  // ---------- Loading the big lists only when needed
  const loading = {};
  function load(file) {
    loading[file] = loading[file] || new Promise((done, fail) => {
      const s = document.createElement("script");
      s.src = "data/" + file + ".js";
      s.onload = done;
      s.onerror = () => { delete loading[file]; s.remove(); fail(new Error(file)); };
      document.head.append(s);
    });
    return loading[file];
  }
  const waiting = () => `<p class="state" role="status">${t("loading")}</p>`;
  const failed = () => `<div class="state"><p>${t("failed")}</p><button type="button" class="button" data-retry>${t("retry")}</button></div>`;

  // ---------- Small pieces
  const hotline = '<a href="tel:+63286622588">(02) 8662-2588</a>';
  const head = (title, lead) => `<h1 tabindex="-1">${esc(title)}</h1>${lead ? `<p class="lead">${lead}</p>` : ""}`;
  const back = (href) => `<p class="back"><a href="${href}" data-back>${icon("back")}${t("back")}</a></p>`;
  const tile = (href, title, sub, name) => `<li><a class="tile" href="${esc(href)}">${name ? icon(name) : ""}<span><strong>${esc(title)}</strong>${sub ? `<span class="sub">${esc(sub)}</span>` : ""}</span>${icon("next")}</a></li>`;
  const tiles = (items) => `<ul class="tiles">${items.join("")}</ul>`;
  const placeHref = (id, pack) => "#/ospital?t=" + id + (id === "z" && pack ? "&x=" + encodeURIComponent(pack) : "");
  const places = (ids, pack) => tiles(ids.map((id) => tile(placeHref(id, pack), t(id), t(id + "Sub"), "pin")));
  const lines = (list, tag, cls) => `<${tag} class="${cls}">${list.map((x) => `<li>${esc(x)}</li>`).join("")}</${tag}>`;
  const chips = (label, items) => `<div class="chips" role="group" aria-label="${label}">${items.map(([href, text, on]) => `<a class="chip" href="${esc(href)}"${on ? ' aria-current="true"' : ""}>${esc(text)}</a>`).join("")}</div>`;
  const sources = (list) => `<details class="fold sources"><summary>${t("sources")}</summary><ul class="plain">${list.map((u) => `<li><a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(sourceName(u))}</a></li>`).join("")}</ul></details>`;
  function sourceName(url) {
    const m = url.match(/(PA|PC|circ)[-_]?(\d{4})[-_](\d{4})/);
    return m ? `PhilHealth ${m[1] === "PA" ? "Advisory" : "Circular"} ${m[2]}-${m[3]}` : t("srcBenefits");
  }
  const range = (amounts) => {
    const low = Math.min(...amounts), high = Math.max(...amounts);
    return low === high ? peso(low) : `${peso(low)} – ${peso(high)}`;
  };
  const medPrice = (m) => { const fees = m.preps.map((p) => p[1]).filter(Boolean); return fees.length ? range(fees) : t("noPrice"); };
  const medStart = (m) => (m.waiting ? t("waitNotice") : m.since2027 && !is2027 ? t("from2027") : "");
  function medRow(m, open) {
    const start = medStart(m);
    const forWhat = conditions.filter((c) => c.med.includes(m.name) || c.med2.includes(m.name));
    return `<details class="fold med" data-keep="${esc(m.name)}"${open ? " open" : ""}><summary><span><strong>${esc(m.name)}</strong><span class="sub">${esc(t("use", { u: tr(m, "use") }))}</span>${start ? `<span class="tag">${start}</span>` : ""}</span></summary>
      <table><caption>${t("medCaption")}</caption><tbody>${m.preps.map(([p, fee]) => `<tr><th scope="row">${esc(p)}</th><td>${fee ? peso(fee) : t("noPrice")}</td></tr>`).join("")}</tbody></table>
      ${forWhat.length ? `<p>${t("related")} ${forWhat.map((c) => `<a href="#/sakit/${c.id}">${esc(tr(c, "name"))}</a>`).join(", ")}</p>` : ""}</details>`;
  }
  const moreButton = (id, left) => (left > 0 ? `<button type="button" class="button wide" id="${id}">${t("showMore", { n: number(left) })}</button>` : "");
  // Shows the next items, then moves the keyboard to the first new one
  function onMore(id, box, item, shownNow, next) {
    if ($(id)) $(id).addEventListener("click", () => { next(); const el = box.querySelectorAll(item)[shownNow]; if (el) (el.querySelector("summary") || el).focus(); });
  }

  // ---------- Home and search
  const COMMON = { altapresyon: ["Altapresyon", "High blood"], diabetes: ["Diabetes", "Diabetes"], dengue: ["Dengue", "Dengue"], pulmonya: ["Pulmonya", "Pneumonia"], kidney: ["Dialysis", "Dialysis"], panganganak: ["Panganganak", "Childbirth"], "breast-cancer": ["Breast cancer", "Breast cancer"] };

  function home(params) {
    view.innerHTML = `<div class="hero">${head(t("homeTitle"), t("homeLead"))}
        <form class="search" role="search"><label for="q">${t("searchLabel")}</label>
          <div class="search-line"><input id="q" name="q" type="search" autocomplete="off" maxlength="80" enterkeyhint="search" placeholder="${t("searchHint")}" value="${esc(params.get("q") || "")}"><button class="button main" type="submit">${t("searchButton")}</button></div></form></div>
      <div id="results" aria-live="polite"></div>`;
    const input = $("q"), results = $("results");
    const show = () => { results.innerHTML = input.value.trim() ? searchResults(input.value.trim()) : homeLists(); };
    input.addEventListener("input", () => { setHash("#/", { q: input.value.trim() }); show(); });
    view.querySelector("form").addEventListener("submit", (e) => { e.preventDefault(); input.blur(); results.scrollIntoView({ block: "start" }); });
    show();
  }
  function homeLists() {
    return `<section><h2>${t("common")}</h2>${chips(t("common"), Object.entries(COMMON).map(([id, n]) => ["#/sakit/" + id, n[lang === "en" ? 1 : 0]]))}</section>
      <section><h2>${t("start")}</h2>${tiles([
        tile("#/walang-sakit", t("tileHealthy"), t("tileHealthySub"), "heart"), tile("#/benepisyo", t("tileSick"), t("tileSickSub"), "hospital"), tile("#/gamot", t("tileMeds"), t("tileMedsSub"), "pill"),
        tile("#/ospital", t("tilePlaces"), t("tilePlacesSub"), "pin"), tile("#/gabay", t("tileGuide"), t("tileGuideSub"), "guide"), tile("#/mga-sakit", t("allIllness", { n: conditions.length }), t("allIllnessSub"), "list")])}</section>`;
  }
  const conditionTile = (c) => tile("#/sakit/" + c.id, tr(c, "name"), c.rows.length ? `${t("pays")}: ${range(c.rows.map((r) => r[1]))}` : t("onlyConsult"));
  function searchResults(q) {
    const c = searchConditions(conditions, q).slice(0, 8), b = searchBenefits(benefits, q).slice(0, 4), m = searchMedicines(medicines, q).slice(0, 6);
    const all = `<a class="button" href="#/listahan?q=${encodeURIComponent(q)}">${t("searchFull")}</a>`;
    if (!c.length && !b.length && !m.length) return `<div class="state"><h2>${esc(t("noResult", { q }))}</h2><p>${t("noResultText")}</p>${all}<p>${t("callHotline")} ${hotline}</p></div>`;
    const part = (title, html) => `<section><h2>${title}</h2>${html}</section>`;
    return (c.length ? part(t("rIllness"), tiles(c.map(conditionTile))) : "") +
      (b.length ? part(t("rBenefits"), tiles(b.map((x) => tile("#/benepisyo/" + x.id, tr(x, "name"), tr(x, "sum"))))) : "") +
      (m.length ? part(t("rMeds"), `<div class="folds">${m.map((x) => medRow(x)).join("")}</div>`) : "") +
      `<section><p>${t("notHere")}</p>${all}</section>`;
  }
  function allIllnesses() {
    title(t("illnessTitle"));
    const groups = [...new Map(conditions.map((c) => [c.cat, tr(c, "cat")]))].sort((a, b) => a[1].localeCompare(b[1]));
    view.innerHTML = `${back("#/")}${head(t("illnessTitle"), t("illnessLead"))}<div class="folds">${groups.map(([cat, name], i) => {
      const list = conditions.filter((c) => c.cat === cat).sort((a, b) => tr(a, "name").localeCompare(tr(b, "name")));
      return `<details class="fold" data-keep="cat${conditions.findIndex((c) => c.cat === cat)}"><summary><span><strong>${esc(name)}</strong> <span class="count">${list.length}</span></span></summary><ul class="links">${list.map((c) => `<li><a href="#/sakit/${c.id}">${esc(tr(c, "name"))}</a></li>`).join("")}</ul></details>`;
    }).join("")}</div>`;
  }

  // ---------- One illness
  function condition(id) {
    const c = byId(conditions, id);
    if (!c) return notFound();
    title(tr(c, "name"));
    const LIMIT = 5, count = c.med.length + c.med2.length;
    const meds = (names, from) => `<div class="folds">${names.map((n, i) => { const row = medRow(byName(n)); return from + i < LIMIT ? row : row.replace("<details ", "<details hidden "); }).join("")}</div>`;
    const labels = lang === "en" ? c.en.rows : c.rows.map((r) => r[0]);
    const jumps = [["where", t("whereGo")], count ? ["meds", `${t("navMeds")} (${count})`] : 0, c.ben.length ? ["more", t("otherBenefits")] : 0].filter(Boolean);
    const otherHidden = c.med2.length && c.med.length >= LIMIT;
    view.innerHTML = `${back("#/")}<div class="answer-card">${head(tr(c, "name"))}
        <p class="verdict">${icon("check")}${c.rows.length ? t("covered") : count ? t("coveredMeds") : t("coveredConsult")}</p>
        ${c.rows.length ? `<p class="pays"><span>${t("pays")}</span> <strong>${range(c.rows.map((r) => r[1]))}</strong>${new Set(c.rows.map((r) => r[1])).size > 1 ? ` <span>${t("depends")}</span>` : ""}</p><p class="sub">${t("notCash")}</p>` : `<p>${t("noAmount")}</p>`}</div>
      ${c.note ? `<p class="note">${esc(tr(c, "note"))}</p>` : ""}
      <div class="chips jumps" role="group" aria-label="${t("jump")}">${jumps.map(([to, text]) => `<button type="button" class="chip" data-jump="${to}">${esc(text)}</button>`).join("")}</div>
      ${c.rows.length ? `<section><h2>${t("howMuch")}</h2>
        <table class="amounts"><thead><tr><th scope="col">${t("forWhat")}</th><th scope="col">${t("amount")}</th></tr></thead><tbody>${c.rows.map(([, amount, small, code], i) => `<tr><th scope="row">${esc(labels[i])}${code === "Z" ? "" : `<span class="sub">${t("code")} ${esc(code)}</span>`}</th><td>${peso(amount)}${small ? `<span class="sub">${t("inInfirmary", { a: peso(small) })}</span>` : ""}</td></tr>`).join("")}</tbody></table>
        <details class="fold"><summary>${t("readBill")}</summary><p>${t("readBillText")}</p>${c.rows.some((r) => r[2]) ? `<p>${t("infirmaryText")}</p>` : ""}</details></section>` : ""}
      <section id="where"><h2 tabindex="-1">${t("whereGo")}</h2>${places(c.go, c.z)}</section>
      ${count ? `<section id="meds"><h2 tabindex="-1">${t("medsHead")}</h2><p>${t("medsText")}</p>
        ${c.med.length ? `<h3>${t("medsOfficial")}</h3>${meds(c.med, 0)}` : ""}
        ${c.med2.length ? `<div${otherHidden ? " hidden" : ""} data-more><h3>${t("medsOther")}</h3><p class="sub">${t("medsOtherText")}</p>${meds(c.med2, c.med.length)}</div>` : ""}
        ${count > LIMIT ? `<button type="button" class="button wide" id="allmeds">${t("showAllMeds", { n: count })}</button>` : ""}</section>` : ""}
      ${c.ben.length ? `<section id="more"><h2 tabindex="-1">${t("otherBenefits")}</h2>${tiles(c.ben.map((x) => byId(benefits, x)).map((b) => tile("#/benepisyo/" + b.id, tr(b, "name"), tr(b, "sum"))))}</section>` : ""}
      ${sources([...new Set([...c.src, ...(c.med.length ? ["https://www.philhealth.gov.ph/circulars/2026/PC2026-0007.pdf"] : []), ...(count ? ["https://www.philhealth.gov.ph/circulars/2026/PC2026-0022.pdf"] : [])])])}`;
    if ($("allmeds")) $("allmeds").addEventListener("click", () => {
      const first = $("meds").querySelector("details[hidden]");
      for (const el of $("meds").querySelectorAll("[hidden]")) el.hidden = false;
      $("allmeds").remove();
      first.querySelector("summary").focus();
    });
  }
  const byName = (name) => medicines.find((m) => m.name === name);

  // ---------- Benefits
  const WHO = [["lahat", "all"], ["bata", "child"], ["babae", "woman"], ["buntis", "pregnant"], ["50", "fifty"]];
  const benefitTabs = (healthy) => `<div class="switch" role="group" aria-label="${t("benefitTabs")}"><a href="#/walang-sakit"${healthy ? ' aria-current="true"' : ""}>${t("tabHealthy")}</a><a href="#/benepisyo"${healthy ? "" : ' aria-current="true"'}>${t("tabSick")}</a></div>`;
  const benefitTiles = (list) => tiles(list.map((b) => tile("#/benepisyo/" + b.id, tr(b, "name"), tr(b, "sum"))));
  function healthy(params) {
    title(t("healthyTitle"));
    const who = WHO.some((w) => w[0] === params.get("para")) ? params.get("para") : "lahat";
    view.innerHTML = `${benefitTabs(true)}${head(t("healthyTitle"), t("healthyLead"))}
      <h2 class="small">${t("forWho")}</h2>${chips(t("forWho"), WHO.map(([k, name]) => ["#/walang-sakit?para=" + k, t(name), k === who]))}
      ${benefitTiles(benefits.filter((b) => b.healthy && (who === "lahat" || b.who.includes(who))))}
      <section><p>${t("notMember")}</p><a class="button" href="#/gabay?buksan=rehistro">${t("howRegister")}</a></section>`;
  }
  function sickBenefits() {
    title(t("sickTitle"));
    view.innerHTML = `${benefitTabs(false)}${head(t("sickTitle"), t("sickLead"))}<p><a class="button main" href="#/">${t("searchIllness")}</a></p>${benefitTiles(benefits.filter((b) => !b.healthy))}`;
  }
  function benefit(id) {
    const b = byId(benefits, id);
    if (!b) return notFound();
    title(tr(b, "name"));
    const forWhat = conditions.filter((c) => c.ben.includes(id));
    view.innerHTML = `${back(b.healthy ? "#/walang-sakit" : "#/benepisyo")}<div class="answer-card">${head(tr(b, "name"))}<p class="verdict">${esc(tr(b, "sum"))}</p></div>
      <section><h2>${t("whatGet")}</h2>${lines(tr(b, "what"), "ul", "plain")}${b.note ? `<p class="note">${esc(tr(b, "note"))}</p>` : ""}</section>
      <section><h2>${t("howUse")}</h2>${lines(tr(b, "how"), "ol", "steps")}</section>
      <section><h2>${t("whereGo")}</h2>${places(b.go)}</section>
      ${id === "gamot" ? `<section><a class="button main" href="#/gamot">${t("seeMeds")}</a></section>` : ""}
      ${forWhat.length && forWhat.length < 25 ? `<section><h2>${t("usedFor")}</h2><p>${forWhat.map((c) => `<a href="#/sakit/${c.id}">${esc(tr(c, "name"))}</a>`).join(", ")}</p></section>` : ""}${sources(b.src)}`;
  }

  // ---------- Medicines
  function meds(params) {
    title(t("medsTitle"));
    const groups = [...new Map(medicines.map((m) => [m.group, tr(m, "group")]))];
    view.innerHTML = `${head(t("medsTitle"), t(is2027 ? "medsLeadNow" : "medsLeadSoon"))}
      <p class="actions"><a class="button" href="#/benepisyo/gamot">${t("howMeds")}</a><a class="button" href="#/ospital?t=gamot">${t("findPharmacy")}</a></p>
      <div class="filters"><div><label for="mq">${t("medSearch")}</label><input id="mq" type="search" maxlength="80" autocomplete="off" enterkeyhint="search" value="${esc(params.get("q") || "")}"></div>
      <div><label for="mg">${t("medType")}</label><select id="mg"><option value="">${t("all")}</option>${groups.map(([k, name]) => `<option value="${esc(k)}">${esc(name)}</option>`).join("")}</select></div></div>
      <p class="found" id="mcount" role="status"></p><div id="mlist"></div>
      <p class="sub">${t("medFoot")}</p>${sources(["https://www.philhealth.gov.ph/circulars/2026/PC2026-0022.pdf", "https://www.philhealth.gov.ph/circulars/2026/PC2026-0007.pdf"])}`;
    const q = $("mq"), g = $("mg"), box = $("mlist");
    g.value = groups.some((x) => x[0] === params.get("uri")) ? params.get("uri") : "";
    let shown = 20;
    const show = () => {
      const list = (q.value.trim() ? searchMedicines(medicines, q.value) : [...medicines].sort((a, b) => a.name.localeCompare(b.name))).filter((m) => !g.value || m.group === g.value);
      $("mcount").textContent = t("medCount", { n: list.length });
      box.innerHTML = list.length ? `<div class="folds">${list.slice(0, shown).map((m) => medRow(m, list.length === 1)).join("")}</div>${moreButton("mmore", list.length - shown)}` : `<div class="state"><p>${t("medNone")}</p></div>`;
      onMore("mmore", box, ".med", shown, () => { shown += 40; show(); });
    };
    const refresh = () => { shown = 20; setHash("#/gamot", { q: q.value.trim(), uri: g.value }); show(); };
    q.addEventListener("input", refresh);
    g.addEventListener("change", refresh);
    show();
  }

  // ---------- Hospitals, clinics and pharmacies: first what, then where
  const PAGE = 12, SMALL_LIST = 60;
  function finder(params) {
    const type = PLACES.includes(params.get("t")) ? params.get("t") : "";
    if (!type) {
      title(t("placesTitle"));
      const list = (ids, named) => tiles(ids.map((id) => tile("#/ospital?t=" + id, t(id), t(id + "Sub"), named ? PLACE_ICON[id] : "")));
      view.innerHTML = `${head(t("placesTitle"), t("placesLead"))}${list(MAIN_PLACES, true)}<section><h2>${t("placesMore")}</h2>${list(MORE_PLACES)}</section>`;
      return;
    }
    title(t(type));
    view.innerHTML = `${back("#/ospital")}${head(t(type), esc(t(type + "Sub")))}
      <div class="ask"><label for="fq">${t("whereAreYou")}</label><input id="fq" type="search" maxlength="80" autocomplete="off" enterkeyhint="search" placeholder="${t("whereHint")}" value="${esc(params.get("q") ?? recall("place"))}">
      <div id="quick"></div></div>
      <details class="fold" data-keep="filters"${params.get("s") || params.get("x") ? " open" : ""}><summary>${t("moreFilters")}</summary><div class="filters">
      ${EXTRA_LABEL[type] ? `<div><label for="fx">${t(EXTRA_LABEL[type])}</label><select id="fx"></select></div>` : ""}
      <div><label for="fs">${t("sector")}</label><select id="fs"><option value="">${t("both")}</option><option value="G">${t("pub")}</option><option value="P">${t("priv")}</option></select></div></div></details>
      <div id="found">${waiting()}</div>`;
    const fq = $("fq"), fx = $("fx"), fs = $("fs"), box = $("found");
    fs.value = ["G", "P"].includes(params.get("s")) ? params.get("s") : "";
    let shown = PAGE, list, everything = false;
    async function open() {
      box.innerHTML = waiting();
      try { await load("providers/" + type); } catch (e) { box.innerHTML = failed(); return; }
      list = window.PHL_PROVIDERS[type];
      if (!box.isConnected) return;
      $("quick").innerHTML = `<p class="sub" id="quicktext">${t("orPick")}</p><div class="chips" role="group" aria-labelledby="quicktext">${busiest(list, 6).map((n) => `<button type="button" class="chip" data-place="${esc(n)}">${esc(n)}</button>`).join("")}</div>`;
      if (fx) {
        const kinds = [...new Set(list.rows.map((r) => r[6].split("|")[0]))].sort();
        fx.innerHTML = `<option value="">${t("all")}</option>` + kinds.map((k) => `<option value="${esc(k)}">${esc(kindName(k))}</option>`).join("");
        fx.value = kinds.includes(params.get("x")) ? params.get("x") : "";
      }
      show();
      restoreScroll();
    }
    function show() {
      const typed = fq.value.trim(), result = findPlaces(list, typed, fx ? fx.value : "", fs.value), hits = result.rows;
      if (!typed || result.area) remember("place", typed);
      for (const b of $("quick").querySelectorAll("[data-place]")) b.setAttribute("aria-pressed", String(b.dataset.place.toLowerCase() === typed.toLowerCase()));
      const official = `<p class="sub">${t("listOf", { d: longDate(list.asOf) })}. <a href="${esc(list.src)}" target="_blank" rel="noopener noreferrer">${t("officialList")}</a></p>`;
      const all = `<button type="button" class="button" id="fall">${t("tryAll")}</button>`;
      if (!typed && !everything && hits.length > SMALL_LIST) box.innerHTML = `<div class="state callout" role="status"><p>${t("pickFirst", { n: number(hits.length) })}</p>${all}</div>${official}`;
      else box.innerHTML = `${hits.length ? `<p class="found" role="status">${t("found", { n: number(hits.length) })}</p><p class="note">${t("callFirst")}</p><ul class="cards">${hits.slice(0, shown).map((r) => facility(r, list)).join("")}</ul>${moreButton("fmore", hits.length - shown)}` : `<div class="state" role="status"><p>${t("noPlace")}</p>${typed ? all : ""}</div>`}${official}`;
      onMore("fmore", box, ".cards > li", shown, () => { shown += PAGE * 2; show(); });
      if ($("fall")) $("fall").addEventListener("click", () => { fq.value = ""; everything = true; refresh(); fq.focus(); });
    }
    const refresh = () => {
      shown = PAGE;
      setHash("#/ospital", { t: type, q: fq.value.trim(), x: fx ? fx.value : "", s: fs.value });
      if (list) show();
    };
    for (const el of [fx, fs]) if (el) el.addEventListener("change", refresh);
    fq.addEventListener("input", refresh);
    $("quick").addEventListener("click", (e) => { const b = e.target.closest("[data-place]"); if (b) { fq.value = b.dataset.place; refresh(); } });
    box.addEventListener("click", (e) => { if (e.target.closest("[data-retry]")) open(); });
    open();
  }
  function facility(r, list) {
    const [name, street, town, prov, phone, sector, extra] = r, province = list.provs[prov][0];
    const where = [street, town, province].filter((x, i, a) => x && a.indexOf(x) === i).join(", ");
    const [kind, beds] = extra.split("|");
    const about = [sector === "G" ? t("publicShort") : sector === "P" ? t("priv") : "", kindName(kind), beds ? t("beds", { n: beds }) : ""].filter(Boolean).join(" · ");
    const calls = phone.split(/\s*\/\s*/).filter(Boolean).map((p) => {
      const digits = p.replace(/(loc|ext|local).*/i, "").replace(/\D/g, "");
      return digits.length >= 7 && digits.length <= 12 ? `<a class="button" href="tel:${digits}" aria-label="${esc(t("call", { p }))}">${icon("phone")}${esc(p)}</a>` : `<span class="sub">${esc(p)}</span>`;
    }).join("");
    return `<li tabindex="-1"><h2>${esc(name)}</h2><p>${esc(where)}</p><p class="sub">${esc(about)}</p><p class="actions">${calls || `<span class="sub">${t("noPhone")}</span>`}<a class="button" href="https://www.google.com/maps/search/?api=1&amp;query=${encodeURIComponent(name + ", " + town + ", " + province)}" target="_blank" rel="noopener noreferrer">${icon("pin")}${t("map")}</a></p></li>`;
  }

  // ---------- The whole official list, for people who want to study it
  function fullList(params) {
    title(t("fullTitle"));
    const KIND = [t("kIllness"), t("kProcedure"), t("kPackage")];
    view.innerHTML = `${back("#/")}${head(t("fullTitle"), t("fullLead"))}
      <div class="filters"><div><label for="lq">${t("fullSearch")}</label><input id="lq" type="search" maxlength="80" autocomplete="off" enterkeyhint="search" value="${esc(params.get("q") || "")}"></div>
      <div><label for="lk">${t("kind")}</label><select id="lk"><option value="">${t("all")}</option>${KIND.map((k, i) => `<option value="${i}">${k}</option>`).join("")}</select></div>
      <div><label for="ls">${t("order")}</label><select id="ls"><option value="">${t("asListed")}</option><option value="high">${t("high")}</option><option value="low">${t("low")}</option><option value="name">${t("az")}</option></select></div></div>
      <div id="lfound">${waiting()}</div>`;
    const lq = $("lq"), lk = $("lk"), ls = $("ls"), box = $("lfound");
    if (["0", "1", "2"].includes(params.get("uri"))) lk.value = params.get("uri");
    if (["high", "low", "name"].includes(params.get("ayos"))) ls.value = params.get("ayos");
    let shown = 20;
    async function open() {
      box.innerHTML = waiting();
      try { await load("rates"); } catch (e) { box.innerHTML = failed(); return; }
      if (box.isConnected) { show(); restoreScroll(); }
    }
    function show() {
      const R = window.PHL_RATES;
      if (!R) return;
      const hits = filterRates(R.rows, R.groups, { q: lq.value, kind: lk.value, sort: ls.value });
      box.innerHTML = `<p class="found" role="status">${t("ofTotal", { n: number(hits.length), t: number(R.rows.length) })}</p>
        ${hits.length ? `<p><button type="button" class="button" id="lcsv">${t(hits.length === R.rows.length ? "csvAll" : "csvSome")}</button></p>
        <ul class="cards rates">${hits.slice(0, shown).map((r) => { const [first, ...also] = r[1].split("; "); return `<li tabindex="-1"><div><h2>${esc(first)}</h2>${also.length ? `<p class="sub">${esc(t("alsoCalled", { x: also.join("; ") }))}</p>` : ""}<p class="sub">${KIND[r[4]]}${r[0] === "Z" ? "" : ` · ${t("code")} ` + esc(r[0])}${/^\w+ \d+, \d{4}$/.test(r[6]) ? " · " + esc(t("since", { d: r[6] })) : ""}</p></div><p class="price">${r[2] ? peso(r[2]) : t("noListed")}${r[3] ? `<span class="sub">${t("inInfirmary", { a: peso(r[3]) })}</span>` : ""}</p></li>`; }).join("")}</ul>${moreButton("lmore", hits.length - shown)}`
          : `<div class="state"><p>${t("fullNone")}</p><p>${t("callHotline")} ${hotline}</p></div>`}
        ${sources(["https://www.philhealth.gov.ph/circulars/2024/PC2024-0037.pdf"])}<p class="sub"><a href="https://www.philhealth.gov.ph/services/acr/" target="_blank" rel="noopener noreferrer">${t("acr")}</a></p>`;
      onMore("lmore", box, ".cards > li", shown, () => { shown += 40; show(); });
      if ($("lcsv")) $("lcsv").addEventListener("click", () => download("philhealth-list.csv", [["Code", "Name", "Group", "Type", "Amount (PHP)", "Infirmary amount (PHP)", "Effective from or source"], ...hits.map((r) => [r[0], r[1], R.groups[r[5]], ["Illness", "Procedure", "Special package"][r[4]], r[2] || "", r[3] || "", r[6]])]));
    }
    const refresh = () => { shown = 20; setHash("#/listahan", { q: lq.value.trim(), uri: lk.value, ayos: ls.value }); show(); };
    let timer;
    lq.addEventListener("input", () => { clearTimeout(timer); timer = setTimeout(() => lq.isConnected && refresh(), 150); });
    lk.addEventListener("change", refresh);
    ls.addEventListener("change", refresh);
    box.addEventListener("click", (e) => { if (e.target.closest("[data-retry]")) open(); });
    open();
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

  // ---------- Guide, sources, SSS: text is in index.html, one template per language
  function fromTemplate(id, name, parent) {
    title(name);
    view.innerHTML = parent ? back(parent) : "";
    view.append($(id + "-" + lang).content.cloneNode(true));
  }
  let income = "", payer = "employed";
  function guide(params) {
    fromTemplate("guide", t("guideTitle"));
    const wanted = $("g-" + params.get("buksan"));
    if (wanted) { wanted.open = true; wanted.scrollIntoView({ block: "start" }); }
    const type = $("ctype"), amount = $("cincome"), out = $("cout");
    type.value = payer;
    amount.value = income;
    const show = () => {
      payer = type.value;
      income = amount.value;
      const r = contribution(payer, income);
      if (!r) { out.innerHTML = `<p>${t(income === "" && !amount.validity.badInput ? "cAsk" : "cBad")}</p>`; return; }
      out.innerHTML = `<p class="big">${peso(r.member)} <span>${t("cMonth")}</span></p><p>${payer === "self" ? "" : t("cEmployer", { a: peso(r.employer) }) + " "}${t("cYear", { a: peso(r.year) })}</p>`;
    };
    type.addEventListener("change", show);
    amount.addEventListener("input", show);
    show();
  }
  function notFound() {
    title(t("lostTitle"));
    view.innerHTML = `${head(t("lostTitle"), t("lostText"))}<a class="button main" href="#/">${t("lostButton")}</a>`;
  }
  const title = (name) => { document.title = name ? name + " | PhilHealth Lite" : t("siteTitle"); };

  // ---------- Address, scroll position and which page to show
  const spots = new Map();
  const openFolds = () => [...view.querySelectorAll("details[open]")].map((d) => d.id || d.dataset.keep).filter(Boolean);
  const reopen = (names) => { for (const d of view.querySelectorAll("details")) if (names.includes(d.id || d.dataset.keep)) d.open = true; };
  let here = location.hash, returning = false, restoring = 0;
  function setHash(page, values) {
    const p = new URLSearchParams(Object.entries(values).filter((x) => x[1]));
    history.replaceState(null, "", page + (String(p) ? "?" + p : ""));
    here = location.hash;
  }
  // Going back returns to the same place on the page, also after a list has finished loading
  function restoreScroll() { if (restoring) window.scrollTo(0, restoring); restoring = 0; }

  const OLD = { who: "gabay?buksan=sino", register: "gabay?buksan=rehistro", contribution: "gabay?buksan=hulog", claim: "gabay?buksan=claim", faq: "gabay", links: "gabay?buksan=tawag", benefits: "benepisyo", illnesses: "mga-sakit", yakap: "benepisyo/yakap", gov: "sss-pagibig" };
  const TAB = { "": "", sakit: "", "mga-sakit": "", listahan: "", "walang-sakit": "benepisyo", benepisyo: "benepisyo", gamot: "gamot", ospital: "ospital", gabay: "gabay", "sss-pagibig": "gabay", pinagmulan: "gabay" };
  function render() {
    const [path, query = ""] = location.hash.slice(1).replace(/^\//, "").split("?");
    let [page, id] = path.split("/");
    try { id = id && decodeURIComponent(id); } catch (e) { id = ""; }
    const params = new URLSearchParams(query);
    title("");
    if (!page) home(params);
    else if (page === "sakit" && id) condition(id);
    else if (page === "mga-sakit") allIllnesses();
    else if (page === "walang-sakit") healthy(params);
    else if (page === "benepisyo") id ? benefit(id) : sickBenefits();
    else if (page === "gamot") meds(params);
    else if (page === "ospital") finder(params);
    else if (page === "listahan") fullList(params);
    else if (page === "gabay") guide(params);
    else if (page === "pinagmulan") fromTemplate("about", t("aboutTitle"), "#/gabay");
    else if (page === "sss-pagibig") fromTemplate("sss", t("sssTitle"), "#/gabay");
    else notFound();
    for (const a of document.querySelectorAll("nav a")) {
      if (a.dataset.tab === TAB[page]) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    }
    return params;
  }
  function route() {
    const old = location.hash.slice(1);
    if (old in OLD) return location.replace("#/" + OLD[old]);
    here = location.hash;
    const params = render();
    const spot = returning && spots.get(here);
    if (spot) reopen(spot.open);
    restoring = spot ? spot.y : 0;
    if (!params.get("buksan")) window.scrollTo(0, restoring);
    view.querySelector("h1")?.focus({ preventScroll: true });
    returning = false;
  }

  function applyLanguage() {
    document.documentElement.lang = lang === "en" ? "en" : "fil";
    document.querySelector('meta[name="description"]').content = t("siteDesc");
    for (const el of document.querySelectorAll("[data-t]")) el.textContent = t(el.dataset.t);
    for (const el of document.querySelectorAll("[data-label]")) el.setAttribute("aria-label", t(el.dataset.label));
    for (const b of document.querySelectorAll("[data-lang]")) b.setAttribute("aria-pressed", String(b.dataset.lang === lang));
  }
  function setLanguage(next) {
    if (next === lang) return;
    lang = next;
    remember("lang", lang);
    if (location.search) history.replaceState(null, "", location.pathname + location.hash); // a shared ?lang= link must not undo this choice
    const open = openFolds();
    restoring = window.scrollY;
    applyLanguage();
    render();
    reopen(open);
    window.scrollTo(0, restoring);
  }

  let visited = 0, clicked = false;
  document.addEventListener("click", (e) => {
    const go = e.target.closest("[data-lang]"), jump = e.target.closest("[data-jump]"), backLink = e.target.closest("[data-back]"), link = e.target.closest('a[href^="#/"]');
    if (go) return setLanguage(go.dataset.lang);
    if (jump) { const to = $(jump.dataset.jump); to.scrollIntoView({ block: "start" }); to.querySelector("h2").focus({ preventScroll: true }); return; }
    if (backLink && visited) { e.preventDefault(); history.back(); return; }
    if (link && link.getAttribute("href") !== here) { spots.set(here, { y: window.scrollY, open: openFolds() }); visited++; clicked = true; }
  });
  window.addEventListener("popstate", () => { returning = !clicked; clicked = false; });
  $("skip").addEventListener("click", () => view.querySelector("h1")?.focus());
  window.addEventListener("hashchange", route);

  applyLanguage();
  const first = location.hash.slice(1);
  if (first in OLD) location.replace("#/" + OLD[first]); else render();
})();

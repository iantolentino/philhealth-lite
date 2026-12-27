// Pages of PhilHealth Lite. Data comes from data/*.js, search rules from js/logic.js.
(function () {
  "use strict";
  const { conditions, benefits, medicines } = window.PHL_APP;
  const { peso, searchConditions, searchBenefits, searchMedicines, filterRates, contribution, csv, clean, inPlace, parentOf, placeNames } = window.PHL;
  const view = document.getElementById("view");
  const byId = (list, id) => list.find((x) => x.id === id);

  // Everything put in the page goes through esc(), including what people type
  const esc = (v) => String(v).replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
  const plural = (n) => n.toLocaleString("en-PH");
  const longDate = (iso) => new Date(iso + "T00:00:00+08:00").toLocaleDateString("fil-PH", { year: "numeric", month: "long", day: "numeric", timeZone: "Asia/Manila" });
  const is2027 = Date.now() >= Date.parse("2027-01-01T00:00:00+08:00");

  // Facility lists: name on the button, what people go there for
  const PLACES = {
    hosp: ["Ospital", "Admission, operasyon at emergency"], gamot: ["GAMOT na botika", "Libreng gamot na may reseta"], yakap: ["YAKAP clinic", "Check-up at laboratory"],
    maternity: ["Panganganak at prenatal", "Lying-in, birthing home at clinic"], dialysis: ["Dialysis center", "Hemodialysis"], z: ["Z Benefits na ospital", "Kanser, puso, transplant at iba pa"],
    cancer: ["Cancer screening", "Mammogram, ultrasound, CT scan, colonoscopy"], dental: ["Dental clinic", "Check-up at linis ng ngipin"], eye: ["Optical clinic ng bata", "Eye check-up at salamin, 0 hanggang 15 taon"],
    tb: ["TB-DOTS center", "Gamutan sa TB"], bite: ["Animal bite center", "Bakuna sa kagat ng aso o pusa"], hiv: ["HIV treatment hub", "Gamutan sa HIV"],
    mental: ["Mental health, general", "Konsulta at gamot"], mental2: ["Mental health, specialty", "Mas espesyal na gamutan"], family: ["Family planning", "Ligation, vasectomy at iba pa"],
    surgery: ["Surgery clinic", "Operasyon na hindi kailangang ma-admit"], rehab: ["Physical therapy at rehab", "Therapy, wheelchair at saklay"], sam: ["Malnutrisyon ng bata", "Therapeutic na pagkain at check-up"],
    malaria: ["Malaria clinic", "Gamutan sa malaria"], rhd: ["Rayuma sa puso", "Regular na antibiotic"], drugrehab: ["Drug rehab at detox", "Detoxification"],
  };
  const EXTRA_LABEL = { hosp: "Laki ng ospital", z: "Para saang sakit", rehab: "Uri ng serbisyo" };
  const LEVELS = { "LEVEL 1": "Level 1 (karaniwang ospital)", "LEVEL 2": "Level 2 (may ICU at espesyalista)", "LEVEL 3": "Level 3 (pinakakumpleto)", "INF/DISP": "Infirmary (maliit na ospital)" };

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
  const loadList = (id) => load("providers/" + id).then(() => window.PHL_PROVIDERS[id]);
  const loadRates = () => load("rates").then(() => window.PHL_RATES);
  const waiting = (what) => `<p class="state" role="status">Binubuksan ang ${what}…</p>`;
  const failed = '<div class="state"><p>Hindi nabuksan ang listahan. Tingnan ang internet mo, pagkatapos ay subukan ulit.</p><button type="button" class="button" data-retry>Subukan ulit</button></div>';

  // ---------- Small pieces
  const sources = (list) => `<section class="sources"><h2>Pinagmulan</h2><ul>${list.map((u) => `<li><a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(sourceName(u))}</a></li>`).join("")}</ul></section>`;
  function sourceName(url) {
    const m = url.match(/(PA|PC|circ)[-_]?(\d{4})[-_](\d{4})/);
    if (!m) return "Benefits page ng PhilHealth";
    return `PhilHealth ${m[1] === "PA" ? "Advisory" : "Circular"} ${m[2]}-${m[3]}`;
  }
  const linkRow = (href, title, text) => `<li><a class="row" href="${esc(href)}"><span><strong>${esc(title)}</strong>${text ? `<span class="sub">${esc(text)}</span>` : ""}</span></a></li>`;
  const rowList = (items) => `<ul class="rows">${items.join("")}</ul>`;
  const placeHref = (id, pack) => "#/ospital?t=" + id + (id === "z" && pack ? "&x=" + encodeURIComponent(pack) : "");
  const places = (ids, pack) => `<div class="places">${ids.map((id) => `<a class="button" href="${esc(placeHref(id, pack))}">${esc(PLACES[id][0])}</a>`).join("")}</div>`;
  const steps = (list) => `<ol class="steps">${list.map((x) => `<li>${esc(x)}</li>`).join("")}</ol>`;
  const back = (href, text) => `<p class="back"><a href="${href}">${text}</a></p>`;
  const medPrice = (m) => {
    const fees = m.preps.map((p) => p[1]).filter(Boolean);
    if (!fees.length) return "Wala pang presyo";
    const low = Math.min(...fees), high = Math.max(...fees);
    return low === high ? peso(low) : `${peso(low)} hanggang ${peso(high)}`;
  };
  const medStart = (m) => (m.waiting ? "Hihintayin pa ang anunsyo ng PhilHealth" : m.since2027 && !is2027 ? "Simula Enero 1, 2027" : "");
  function medRow(m, open) {
    const start = medStart(m);
    const forWhat = conditions.filter((c) => c.med.includes(m.name) || c.med2.includes(m.name));
    return `<details class="med"${open ? " open" : ""}><summary><span><strong>${esc(m.name)}</strong><span class="sub">Para sa: ${esc(m.use)}</span>${start ? `<span class="tag">${start}</span>` : ""}</span><span class="price">${medPrice(m)}</span></summary>
      <table><caption>Presyo na sagot ng PhilHealth sa GAMOT na botika, bawat piraso, bote o tube</caption><tbody>${m.preps.map(([p, fee]) => `<tr><th scope="row">${esc(p)}</th><td>${fee ? peso(fee) : "Wala pa"}</td></tr>`).join("")}</tbody></table>
      ${forWhat.length ? `<p>Kaugnay na sakit: ${forWhat.map((c) => `<a href="#/sakit/${c.id}">${esc(c.name)}</a>`).join(", ")}</p>` : ""}</details>`;
  }

  // ---------- Home and search
  const COMMON = ["altapresyon", "diabetes", "dengue", "pulmonya", "kidney", "panganganak", "breast-cancer"];
  const SHORT = { altapresyon: "Altapresyon", diabetes: "Diabetes", dengue: "Dengue", pulmonya: "Pulmonya", kidney: "Dialysis", panganganak: "Panganganak", "breast-cancer": "Breast cancer" };

  function home(params) {
    view.innerHTML = `<div class="hero"><h1 tabindex="-1">Ano ang sakit o kailangan mo?</h1>
        <p class="lead">Alamin kung sagot ng PhilHealth, magkano, anong gamot ang makukuha, at saan pupunta.</p>
        <form class="search" role="search"><label for="q">Sakit, operasyon o gamot</label>
          <div class="search-line"><input id="q" name="q" type="search" autocomplete="off" maxlength="80" placeholder="Hika, losartan" value="${esc(params.get("q") || "")}"><button class="button main" type="submit">Hanapin</button></div></form></div>
      <div id="results" aria-live="polite"></div>`;
    const input = document.getElementById("q");
    const results = document.getElementById("results");
    const show = () => { results.innerHTML = input.value.trim() ? searchResults(input.value.trim()) : homeLists(); };
    input.addEventListener("input", () => {
      const q = input.value.trim();
      history.replaceState(null, "", q ? "#/?q=" + encodeURIComponent(q) : "#/");
      show();
    });
    view.querySelector("form").addEventListener("submit", (e) => { e.preventDefault(); input.blur(); results.scrollIntoView({ block: "start" }); });
    show();
  }

  function homeLists() {
    const groups = [...new Set(conditions.map((c) => c.cat))].sort((a, b) => a.localeCompare(b));
    return `<section><h2>Madalas hanapin</h2><div class="chips">${COMMON.map((id) => `<a class="chip" href="#/sakit/${id}">${SHORT[id]}</a>`).join("")}</div></section>
      <section class="split"><div class="callout"><h2>Wala kang sakit? May benepisyo ka pa rin.</h2><p>Check-up, laboratory, linis ng ngipin, cancer screening at iba pa.</p><a class="button main" href="#/walang-sakit">Tingnan ang mga libre</a></div>
      <div><h2>Kapag may sakit</h2>${rowList([linkRow("#/benepisyo", "Lahat ng benepisyo ng may sakit", "Admission, emergency, dialysis, Z Benefits"), linkRow("#/gamot", "135 gamot na sagot ng PhilHealth", is2027 ? "Hanggang ₱20,000 bawat tao bawat taon" : "Hanggang ₱20,000 bawat taon simula Enero 1, 2027"), linkRow("#/ospital", "Hanapin ang ospital, clinic o botika", "Ayon sa probinsya o lungsod")])}</div></section>
      <section><h2>Mga sakit ayon sa uri</h2>${groups.map((g) => `<details class="group"><summary>${esc(g)}</summary>${rowList(conditions.filter((c) => c.cat === g).map(conditionRow))}</details>`).join("")}</section>`;
  }
  function conditionRow(c) {
    const top = c.rows[0];
    return linkRow("#/sakit/" + c.id, c.name, top ? `${top[0]}: ${peso(top[1])}` : "Sagot ang konsulta sa YAKAP clinic");
  }

  function searchResults(q) {
    const c = searchConditions(conditions, q).slice(0, 8), b = searchBenefits(benefits, q).slice(0, 4), m = searchMedicines(medicines, q).slice(0, 6);
    const all = `<a class="button" href="#/listahan?q=${encodeURIComponent(q)}">Hanapin sa buong opisyal na listahan</a>`;
    if (!c.length && !b.length && !m.length) {
      return `<div class="state"><h2>Walang nakita para sa “${esc(q)}”</h2><p>Hindi ibig sabihin nito na hindi ito sagot ng PhilHealth. Subukan ang ibang tawag dito, sa Filipino o English, o hanapin sa buong listahan ng mahigit 9,000 sakit at operasyon.</p>${all}<p>Puwede ring tumawag sa PhilHealth, 24 oras: <a href="tel:+63286622588">(02) 8662-2588</a></p></div>`;
    }
    const part = (title, html) => `<section><h2>${title}</h2>${html}</section>`;
    return (c.length ? part("Sakit at operasyon", rowList(c.map(conditionRow))) : "") +
      (b.length ? part("Benepisyo", rowList(b.map((x) => linkRow("#/benepisyo/" + x.id, x.name, x.sum)))) : "") +
      (m.length ? part("Gamot", m.map((x) => medRow(x)).join("")) : "") +
      `<section class="more"><p>Wala rito ang hinahanap mo?</p>${all}</section>`;
  }

  // ---------- One illness
  function condition(id) {
    const c = byId(conditions, id);
    if (!c) return notFound();
    title(c.name);
    const meds = (names) => names.map((n) => medRow(medicines.find((m) => m.name === n))).join("");
    const small = c.rows.some((r) => r[2]);
    const free = c.ben.map((x) => byId(benefits, x));
    view.innerHTML = `${back("#/", "Maghanap ulit")}<h1 tabindex="-1">${esc(c.name)}</h1>
      <p class="verdict">${c.rows.length ? "Sagot ng PhilHealth" : "Sagot ang konsulta" + (c.med.length || c.med2.length ? " at gamot" : "")}</p>
      ${c.note ? `<p class="note">${esc(c.note)}</p>` : ""}
      ${c.rows.length ? `<section><h2>Magkano ang sagot</h2><p>Ito ang pinakamataas na ibinabayad ng PhilHealth, at ibinabawas ito sa bill mo. Ikaw ang magbabayad ng sobra, kung mayroon. Kung nasa ward o basic na kuwarto ka, hindi ka dapat singilin ng dagdag para sa mga serbisyong sagot ng PhilHealth (RA 11223).</p>
        <table class="amounts"><thead><tr><th scope="col">Para saan</th><th scope="col">Halaga</th></tr></thead><tbody>${c.rows.map(([label, amount, sm, code]) => `<tr><th scope="row">${esc(label)}${code === "Z" ? "" : `<span class="sub">Code ${esc(code)}</span>`}</th><td>${peso(amount)}${sm ? `<span class="sub">${peso(sm)} sa infirmary</span>` : ""}</td></tr>`).join("")}</tbody></table>
        ${small ? '<p class="sub">Ang infirmary ay maliit na ospital na kaunti ang kagamitan. Mas mababa ang sagot doon.</p>' : ""}</section>`
      : '<section><h2>Magkano ang sagot</h2><p>Walang nakalistang halaga para sa admission. Karaniwang ginagamot ito nang hindi na-a-admit.</p></section>'}
      ${c.med.length || c.med2.length ? `<section><h2>Mga gamot na puwedeng makuha</h2><p>Kailangan ng reseta ng YAKAP doctor. Ang doktor ang magpapasya kung alin ang bagay sa iyo. Pindutin ang gamot para makita ang bawat klase at presyo.</p>
        ${c.med.length ? `<h3>Nakatala ng PhilHealth para sa sakit o sintomas na ito</h3>${meds(c.med)}` : ""}
        ${c.med2.length ? `<h3>Nasa listahan ng gamot at ginagamit din dito</h3><p class="sub">Wala pa ang mga ito sa talaan ng PhilHealth kung para saan ang gamot, kaya itanong muna sa doktor.</p>${meds(c.med2)}` : ""}</section>` : ""}
      <section><h2>Saan pupunta</h2>${places(c.go, c.z)}</section>
      ${free.length ? `<section><h2>Iba pang benepisyo para dito</h2>${rowList(free.map((b) => linkRow("#/benepisyo/" + b.id, b.name, b.sum)))}</section>` : ""}
      ${sources([...c.src, ...(c.med.length ? ["https://www.philhealth.gov.ph/circulars/2026/PC2026-0007.pdf"] : []), ...(c.med.length || c.med2.length ? ["https://www.philhealth.gov.ph/circulars/2026/PC2026-0022.pdf"] : [])].filter((x, i, a) => a.indexOf(x) === i))}`;
  }

  // ---------- Benefits
  const WHO = new Map([["lahat", "Lahat"], ["bata", "Bata"], ["babae", "Babae"], ["buntis", "Buntis"], ["50", "50 taong gulang pataas"]]);
  function healthy(params) {
    title("Benepisyo kahit walang sakit");
    const who = WHO.has(params.get("para")) ? params.get("para") : "lahat";
    const list = benefits.filter((b) => b.healthy && (who === "lahat" || b.who.includes(who)));
    view.innerHTML = `<h1 tabindex="-1">Oo, may benepisyo kahit wala kang sakit</h1>
      <p class="lead">Lahat ng Pilipino ay puwedeng gumamit nito, pati ang mga dependent. Magsimula sa libreng check-up. Doon manggagaling ang referral sa karamihan ng iba.</p>
      <div class="chips" role="group" aria-label="Para kanino">${[...WHO].map(([k, v]) => `<a class="chip" href="#/walang-sakit?para=${k}"${who === k ? ' aria-current="true"' : ""}>${v}</a>`).join("")}</div>
      ${rowList(list.map((b) => linkRow("#/benepisyo/" + b.id, b.name, b.sum)))}
      <section><h2>Hindi pa miyembro?</h2><p>Libre ang pagpaparehistro.</p><a class="button" href="#/gabay?buksan=rehistro">Paano magparehistro</a></section>`;
  }
  function sickBenefits() {
    title("Benepisyo kapag may sakit");
    view.innerHTML = `<h1 tabindex="-1">Benepisyo kapag may sakit</h1><p class="lead">Kung alam mo ang pangalan ng sakit, mas mabilis kung <a href="#/">hahanapin mo ito</a>.</p>
      ${rowList(benefits.filter((b) => !b.healthy).map((b) => linkRow("#/benepisyo/" + b.id, b.name, b.sum)))}
      <section><h2>Kahit walang sakit</h2><a class="button" href="#/walang-sakit">Tingnan ang mga libre</a></section>`;
  }
  function benefit(id) {
    const b = byId(benefits, id);
    if (!b) return notFound();
    title(b.name);
    const forWhat = conditions.filter((c) => c.ben.includes(id));
    view.innerHTML = `${back(b.healthy ? "#/walang-sakit" : "#/benepisyo", "Lahat ng benepisyo")}<h1 tabindex="-1">${esc(b.name)}</h1><p class="verdict">${esc(b.sum)}</p>
      <section><h2>Ano ang makukuha</h2><ul class="plain">${b.what.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>${b.note ? `<p class="note">${esc(b.note)}</p>` : ""}</section>
      <section><h2>Paano gamitin</h2>${steps(b.how)}</section>
      <section><h2>Saan pupunta</h2>${places(b.go)}</section>
      ${id === "gamot" ? '<section><h2>Listahan ng gamot</h2><a class="button" href="#/gamot">Tingnan ang 135 gamot</a></section>' : ""}
      ${forWhat.length && forWhat.length < 25 ? `<section><h2>Mga sakit na gumagamit nito</h2><p>${forWhat.map((c) => `<a href="#/sakit/${c.id}">${esc(c.name)}</a>`).join(", ")}</p></section>` : ""}${sources(b.src)}`;
  }

  // ---------- Medicines
  function meds(params) {
    title("Mga gamot na sagot ng PhilHealth");
    const groups = [...new Set(medicines.map((m) => m.group))];
    view.innerHTML = `<h1 tabindex="-1">Mga gamot na sagot ng PhilHealth</h1>
      <p class="lead">135 gamot, hanggang ₱20,000 bawat tao bawat taon${is2027 ? "" : " simula Enero 1, 2027"}. Libre ito sa GAMOT na botika kapag may reseta ng YAKAP doctor.</p>
      <p><a href="#/benepisyo/gamot">Paano kumuha ng gamot</a></p>
      <div class="filters"><div><label for="mq">Pangalan o para saan</label><input id="mq" type="search" maxlength="80" autocomplete="off" value="${esc(params.get("q") || "")}"></div>
      <div><label for="mg">Uri</label><select id="mg"><option value="">Lahat ng uri</option>${groups.map((g) => `<option>${esc(g)}</option>`).join("")}</select></div></div>
      <p class="count" id="mcount" role="status"></p><div id="mlist"></div>
      <p class="sub">Ang mga presyo ay galing sa scanned na listahan ng PhilHealth at mano-manong isinulat at sinuri. Kasama sa paghahanap ang ilang brand name, pero generic ang nasa listahan. Hindi sagot ang branded na mas mahal sa presyong ito.</p>
      ${sources(["https://www.philhealth.gov.ph/circulars/2026/PC2026-0022.pdf", "https://www.philhealth.gov.ph/circulars/2026/PC2026-0007.pdf"])}`;
    const q = document.getElementById("mq"), g = document.getElementById("mg");
    const show = () => {
      const list = (q.value.trim() ? searchMedicines(medicines, q.value) : [...medicines].sort((a, b) => a.name.localeCompare(b.name))).filter((m) => !g.value || m.group === g.value);
      document.getElementById("mcount").textContent = `${list.length} gamot`;
      document.getElementById("mlist").innerHTML = list.length ? list.map((m) => medRow(m, list.length === 1)).join("") : '<div class="state"><p>Wala sa listahan ang gamot na ito. Subukan ang generic name, na nakasulat sa kahon ng gamot. Kung wala pa rin, itanong sa doktor kung may kapalit na nasa listahan.</p></div>';
    };
    q.addEventListener("input", show);
    g.addEventListener("change", show);
    show();
  }

  // ---------- Hospitals, clinics and pharmacies
  const PAGE = 20;
  function finder(params) {
    title("Ospital, clinic at botika");
    const type = PLACES[params.get("t")] ? params.get("t") : "hosp";
    view.innerHTML = `<h1 tabindex="-1">Hanapin ang ospital, clinic o botika</h1>
      <div class="filters"><div class="wide"><label for="ft">Ano ang kailangan mo</label><select id="ft">${Object.entries(PLACES).map(([k, [n, d]]) => `<option value="${k}"${k === type ? " selected" : ""}>${esc(n)}: ${esc(d)}</option>`).join("")}</select></div>
      <div><label for="fp">Probinsya o lungsod</label><select id="fp"><option value="">Lahat</option></select></div>
      <div><label for="fq">Bayan, lungsod o pangalan</label><input id="fq" type="search" maxlength="80" autocomplete="off" value="${esc(params.get("q") || "")}"></div>
      <div id="fxbox" hidden><label for="fx" id="fxl"></label><select id="fx"></select></div>
      <div><label for="fs">Public o private</label><select id="fs"><option value="">Pareho</option><option value="G">Public (gobyerno)</option><option value="P">Private</option></select></div></div>
      <div id="found">${waiting("listahan")}</div>`;
    const el = (id) => document.getElementById(id);
    const save = () => {
      const p = new URLSearchParams({ t: el("ft").value });
      for (const [k, id] of [["p", "fp"], ["q", "fq"], ["x", "fx"], ["s", "fs"]]) if (el(id).value.trim()) p.set(k, el(id).value.trim());
      history.replaceState(null, "", "#/ospital?" + p);
    };
    el("fs").value = ["G", "P"].includes(params.get("s")) ? params.get("s") : "";
    let shown = PAGE, turn = 0;

    async function open(keep) {
      const id = el("ft").value, mine = ++turn;
      el("found").innerHTML = waiting("listahan");
      let list;
      try { list = await loadList(id); } catch (e) { if (mine === turn && el("found")) el("found").innerHTML = failed; return; }
      if (mine !== turn || !el("found")) return;
      const names = placeNames(list.provs);
      // Some lists name each city and some only the province, so fall back to the place around it
      const old = keep.p, around = parentOf([old, / City$|^(Manila|Pateros)$/.test(old) ? "NCR at Rizal" : ""]);
      el("fp").innerHTML = '<option value="">Lahat</option>' + names.map((n) => `<option>${esc(n)}</option>`).join("");
      el("fp").value = names.includes(old) ? old : names.includes(around) ? around : "";
      el("fxbox").hidden = !EXTRA_LABEL[id];
      el("fx").innerHTML = "";
      if (EXTRA_LABEL[id]) {
        el("fxl").textContent = EXTRA_LABEL[id];
        const kinds = [...new Set(list.rows.map((r) => r[6].split("|")[0]))].sort();
        el("fx").innerHTML = '<option value="">Lahat</option>' + kinds.map((k) => `<option value="${esc(k)}">${esc(LEVELS[k] || k)}</option>`).join("");
        el("fx").value = kinds.includes(keep.x) ? keep.x : "";
      }
      show(list);
    }
    function show(list) {
      const words = clean(el("fq").value).split(" ").filter(Boolean), prov = el("fp").value, kind = el("fx").value, sector = el("fs").value;
      const hits = list.rows.filter((r) => inPlace(list.provs[r[3]], prov) && (!kind || r[6].split("|")[0] === kind) && (!sector || r[5] === sector) &&
        words.every((w) => clean(`${r[0]} ${r[1]} ${r[2]} ${list.provs[r[3]][0]}`).includes(w)));
      el("found").innerHTML = `<p class="count" role="status">${plural(hits.length)} nakita. Listahan ng PhilHealth, ${longDate(list.asOf)}.</p>
        ${hits.length ? `<ul class="cards">${hits.slice(0, shown).map((r) => facility(r, list)).join("")}</ul>${hits.length > shown ? `<button type="button" class="button" id="fmore">Ipakita pa (${plural(hits.length - shown)})</button>` : ""}
        <p class="note">Tumawag muna bago pumunta. Itanong kung accredited pa sila ng PhilHealth at kung bukas ang serbisyong kailangan mo.</p>`
          : '<div class="state"><p>Walang nakita. Subukang piliin ang “Lahat” sa probinsya, o paikliin ang tina-type mo.</p></div>'}
        <p class="sub"><a href="${esc(list.src)}" target="_blank" rel="noopener noreferrer">Opisyal na listahan ng PhilHealth</a></p>`;
      const more = el("fmore");
      if (more) more.addEventListener("click", () => { const at = shown; shown += PAGE; show(list); const next = el("found").querySelectorAll(".cards > li")[at]; if (next) next.focus(); });
    }
    const refresh = () => { shown = PAGE; save(); const list = (window.PHL_PROVIDERS || {})[el("ft").value]; if (list) show(list); };
    el("ft").addEventListener("change", () => { shown = PAGE; const keep = { p: el("fp").value, x: "" }; open(keep).then(() => el("ft") && save()); });
    for (const id of ["fp", "fx", "fs"]) el(id).addEventListener("change", refresh);
    el("fq").addEventListener("input", refresh);
    el("found").addEventListener("click", (e) => { if (e.target.closest("[data-retry]")) open({ p: el("fp").value, x: el("fx").value }); });
    open({ p: params.get("p") || "", x: params.get("x") || "" });
  }
  function facility(r, list) {
    const [name, street, town, prov, phone, sector, extra] = r;
    const where = [street, town, list.provs[prov][0]].filter((x, i, a) => x && a.indexOf(x) === i).join(", ");
    const [kind, beds] = extra.split("|");
    const about = [sector === "G" ? "Public" : sector === "P" ? "Private" : "", LEVELS[kind] || kind, beds ? beds + " kama" : ""].filter(Boolean).join(" · ");
    const calls = phone.split(/\s*\/\s*/).filter(Boolean).map((p) => { const digits = p.replace(/(loc|ext|local).*/i, "").replace(/\D/g, ""); return digits.length >= 7 && digits.length <= 12 ? `<a href="tel:${digits}">${esc(p)}</a>` : esc(p); }).join(", ");
    return `<li tabindex="-1"><h3>${esc(name)}</h3><p>${esc(where)}</p><p class="sub">${esc(about)}</p><p>${calls ? "Tawag: " + calls : "Walang numero sa listahan"} · <a href="https://www.google.com/maps/search/?api=1&amp;query=${encodeURIComponent(name + ", " + town + ", " + list.provs[prov][0])}" target="_blank" rel="noopener noreferrer">Mapa</a></p></li>`;
  }

  // ---------- The whole official list, for people who want to study it
  const KIND = ["Sakit", "Operasyon o procedure", "Espesyal na package"];
  function fullList(params) {
    title("Buong opisyal na listahan");
    view.innerHTML = `<h1 tabindex="-1">Buong opisyal na listahan</h1><p class="lead">Lahat ng sakit, operasyon at package na may halaga ang PhilHealth. Nasa English ang mga pangalan, gaya ng nasa dokumento ng PhilHealth.</p>
      <div class="filters"><div><label for="lq">Pangalan sa English o code</label><input id="lq" type="search" maxlength="80" autocomplete="off" value="${esc(params.get("q") || "")}"></div>
      <div><label for="lk">Uri</label><select id="lk"><option value="">Lahat</option>${KIND.map((k, i) => `<option value="${i}">${k}</option>`).join("")}</select></div>
      <div><label for="ls">Ayos</label><select id="ls"><option value="">Ayon sa listahan</option><option value="high">Pinakamataas na halaga</option><option value="low">Pinakamababang halaga</option><option value="name">A hanggang Z</option></select></div></div>
      <div id="lfound">${waiting("buong listahan")}</div>`;
    const el = (id) => document.getElementById(id);
    if (["high", "low", "name"].includes(params.get("ayos"))) el("ls").value = params.get("ayos");
    let shown = 50, hits = [];
    async function open() {
      el("lfound").innerHTML = waiting("buong listahan");
      try { await loadRates(); } catch (e) { if (el("lfound")) el("lfound").innerHTML = failed; return; }
      if (el("lfound")) show();
    }
    function show() {
      const R = window.PHL_RATES;
      if (!R) return;
      hits = filterRates(R.rows, R.groups, { q: el("lq").value, kind: el("lk").value, sort: el("ls").value });
      el("lfound").innerHTML = `<p class="count" role="status">${plural(hits.length)} sa ${plural(R.rows.length)}</p>
        ${hits.length ? `<button type="button" class="button" id="lcsv">I-download ang ${hits.length === R.rows.length ? "buong listahan" : "nakita"} (CSV, bukas sa Excel)</button>
        <ul class="cards rates">${hits.slice(0, shown).map((r) => { const [first, ...also] = r[1].split("; "); return `<li tabindex="-1"><div><h3>${esc(first)}</h3>${also.length ? `<p class="sub">Tinatawag ding: ${esc(also.join("; "))}</p>` : ""}<p class="sub">${KIND[r[4]]}${r[0] === "Z" ? "" : " · Code " + esc(r[0])}${/^\w+ \d+, \d{4}$/.test(r[6]) ? " · Mula " + esc(r[6]) : ""}</p></div><p class="price">${r[2] ? peso(r[2]) : "Walang nakalistang halaga"}${r[3] ? `<span class="sub">${peso(r[3])} sa infirmary</span>` : ""}</p></li>`; }).join("")}</ul>
        ${hits.length > shown ? `<button type="button" class="button" id="lmore">Ipakita pa (${plural(hits.length - shown)})</button>` : ""}`
          : '<div class="state"><p>Walang nakita. Subukan ang English na pangalan, halimbawa “pneumonia” sa halip na “pulmonya”. Kung wala pa rin, itanong sa PhilHealth: <a href="tel:+63286622588">(02) 8662-2588</a>.</p></div>'}
        ${sources(["https://www.philhealth.gov.ph/circulars/2024/PC2024-0037.pdf"])}<p class="sub"><a href="https://www.philhealth.gov.ph/services/acr/" target="_blank" rel="noopener noreferrer">Case rates search ng PhilHealth</a></p>`;
      const more = el("lmore"), save = el("lcsv");
      if (more) more.addEventListener("click", () => { const at = shown; shown += 50; show(); const next = el("lfound").querySelectorAll(".cards > li")[at]; if (next) next.focus(); });
      if (save) save.addEventListener("click", () => download("philhealth-listahan.csv", [["Code", "Name", "Group", "Type", "Amount (PHP)", "Infirmary amount (PHP)", "Effective from or source"], ...hits.map((r) => [r[0], r[1], R.groups[r[5]], ["Illness", "Procedure", "Special package"][r[4]], r[2] || "", r[3] || "", r[6]])]));
    }
    const refresh = () => { shown = 50; const p = new URLSearchParams(); if (el("lq").value.trim()) p.set("q", el("lq").value.trim()); if (el("ls").value) p.set("ayos", el("ls").value); history.replaceState(null, "", "#/listahan" + (String(p) ? "?" + p : "")); show(); };
    let timer;
    el("lq").addEventListener("input", () => { clearTimeout(timer); timer = setTimeout(() => el("lq") && refresh(), 150); });
    el("lk").addEventListener("change", refresh);
    el("ls").addEventListener("change", refresh);
    el("lfound").addEventListener("click", (e) => { if (e.target.closest("[data-retry]")) open(); });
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

  // ---------- Guide and sources: the text lives in index.html as templates
  function fromTemplate(id, name) {
    title(name);
    view.replaceChildren(document.getElementById(id).content.cloneNode(true));
  }
  function guide(params) {
    fromTemplate("guide", "Gabay sa PhilHealth");
    const wanted = document.getElementById("g-" + params.get("buksan"));
    if (wanted) { wanted.open = true; requestAnimationFrame(() => wanted.scrollIntoView({ block: "start" })); }
    const type = document.getElementById("ctype"), income = document.getElementById("cincome"), out = document.getElementById("cout");
    const show = () => {
      const r = contribution(type.value, income.value);
      if (income.value === "") { out.innerHTML = "<p>Ilagay ang buwanang kita para makita ang hulog.</p>"; return; }
      if (!r) { out.innerHTML = "<p>Maglagay ng halagang 0 pataas, numero lang.</p>"; return; }
      out.innerHTML = `<p class="big">${peso(r.member)} <span>bawat buwan ang hulog mo</span></p><p>${type.value === "self" ? "" : `Hulog ng employer: ${peso(r.employer)} bawat buwan. `}Kabuuan mo sa isang taon: ${peso(r.year)}.</p>`;
    };
    type.addEventListener("change", show);
    income.addEventListener("input", show);
    show();
  }

  function notFound() {
    title("Hindi nakita ang pahina");
    view.innerHTML = '<h1 tabindex="-1">Hindi nakita ang pahinang ito</h1><p>Baka luma na ang link. Hanapin na lang ang sakit o gamot.</p><a class="button main" href="#/">Bumalik sa paghahanap</a>';
  }
  const title = (t) => { document.title = t ? t + " | PhilHealth Lite" : "PhilHealth Lite: hanapin ang sakit, benepisyo at gamot"; };

  // ---------- Which page to show
  const OLD = { who: "gabay?buksan=sino", register: "gabay?buksan=rehistro", contribution: "gabay?buksan=hulog", claim: "gabay?buksan=claim", faq: "gabay", links: "gabay?buksan=tawag", benefits: "benepisyo", illnesses: "", yakap: "benepisyo/yakap" };
  let started = false;
  function route() {
    const hash = location.hash.slice(1);
    if (hash === "gov") return location.replace("sss-pagibig.html");
    if (hash in OLD) return location.replace("#/" + OLD[hash]);
    const [path, query = ""] = hash.replace(/^\//, "").split("?");
    let [page, id] = path.split("/");
    try { id = id && decodeURIComponent(id); } catch (e) { id = ""; }
    const params = new URLSearchParams(query);
    title("");
    if (!page) home(params);
    else if (page === "sakit" && id) condition(id);
    else if (page === "walang-sakit") healthy(params);
    else if (page === "benepisyo") id ? benefit(id) : sickBenefits();
    else if (page === "gamot") meds(params);
    else if (page === "ospital") finder(params);
    else if (page === "listahan") fullList(params);
    else if (page === "gabay") guide(params);
    else if (page === "pinagmulan") fromTemplate("about", "Saan galing ang datos");
    else notFound();
    const tab = { "": "", sakit: "", listahan: "", "walang-sakit": "walang-sakit", benepisyo: byId(benefits, id)?.healthy ? "walang-sakit" : "", gamot: "gamot", ospital: "ospital", gabay: "gabay" }[page];
    for (const a of document.querySelectorAll("nav a")) a.toggleAttribute("aria-current", false), a.getAttribute("href") === "#/" + tab && a.setAttribute("aria-current", "page");
    if (started) {
      if (!params.get("buksan")) window.scrollTo(0, 0);
      view.querySelector("h1")?.focus({ preventScroll: true });
    }
    started = true;
  }
  document.getElementById("skip").addEventListener("click", () => view.querySelector("h1")?.focus());
  window.addEventListener("hashchange", route);
  route();
})();

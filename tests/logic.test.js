// Run from the project folder: node --test
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const L = require("../js/logic.js");

global.window = {};
const data = path.join(__dirname, "..", "data");
require(path.join(data, "rates.js"));
require(path.join(data, "app.js"));
for (const f of fs.readdirSync(path.join(data, "providers"))) require(path.join(data, "providers", f));
const { PHL_APP: APP, PHL_RATES: RATES, PHL_PROVIDERS: LISTS } = window;
const first = (q) => L.searchConditions(APP.conditions, q)[0]?.id;

test("people find an illness in Filipino, English or with a typo", () => {
  const cases = { "dengue": "dengue", "dengge": "dengue", "highblood": "altapresyon", "high blood pressure": "altapresyon", "covered ba ang hika": "hika", "asthma": "hika",
    "pnuemonia": "pulmonya", "pulmonya": "pulmonya", "kanser sa suso": "breast-cancer", "breast cancer": "breast-cancer", "heart attack": "atake-sa-puso", "kagat ng aso": "kagat",
    "buntis": "panganganak", "cesarean": "panganganak", "apendisitis": "appendicitis", "katarata": "katarata", "LBM": "pagtatae", "bato sa apdo": "gallstones", "dialysis": "kidney",
    "TB": "tb", "sakit sa bato": "kidney", "UTI": "uti", "ngipin": "ngipin", "Diabetes": "diabetes", "stroke": "stroke", "kidney stones": "kidney-stones", "epilepsy": "kumbulsyon", "sipon": "ubo-sipon", "rayuma": "arthritis", "thyroid": "thyroid", "gamot sa altapresyon": "altapresyon", "lagnat ng bata": "lagnat" };
  for (const [q, id] of Object.entries(cases)) assert.equal(first(q), id, q);
});

test("nothing is invented when there is no match", () => {
  assert.deepEqual(L.searchConditions(APP.conditions, "zzzzqq"), []);
  assert.deepEqual(L.searchConditions(APP.conditions, "   "), []);
  assert.deepEqual(L.searchConditions(APP.conditions, "<script>"), []);
  assert.deepEqual(L.searchConditions(APP.conditions, "<img src=x onerror=alert(1)>"), []);
});

test("medicines are found by generic name, brand and use", () => {
  const med = (q) => L.searchMedicines(APP.medicines, q)[0]?.name;
  assert.equal(med("biogesic"), "Paracetamol");
  assert.equal(med("losartan"), "Losartan");
  assert.equal(med("cholesterol")?.length > 0, true);
});

test("every amount on an illness page equals the official list", () => {
  let checked = 0;
  for (const c of APP.conditions) for (const [label, amount, small, code, official] of c.rows) {
    assert.ok(RATES.rows.some((r) => r[0] === code && r[1] === official && r[2] === amount && r[3] === small), `${c.id}: ${label}`);
    checked++;
  }
  assert.ok(checked > 200);
});

test("amounts read by eye from the circulars and annexes", () => {
  const at = (code) => RATES.rows.find((r) => r[0] === code)[2];
  const known = { "A97.0": 19500, "A97.2": 47000, "44950": 46800, "NSD01": 29000, "59513": 58000, "NSDBF": 14000, "90935": 6350, "I10.9": 17550, "J18.92": 29250, "J18.93": 90100, "LEPT5": 411000, "IHD-AMI-A": 523853, "99460": 5752.5, "58120": 36500 };
  for (const [code, amount] of Object.entries(known)) assert.equal(at(code), amount, code);
});

test("medicine list is complete and has sane prices", () => {
  assert.equal(APP.medicines.length, 135);
  assert.equal(APP.medicines.reduce((n, m) => n + m.preps.length, 0), 396);
  assert.deepEqual(APP.medicines.filter((m) => m.preps.some((p) => !p[1])).map((m) => m.name).sort(), ["HPV Vaccine", "Pneumococcal Polyvalent Vaccine"]);
});

test("facility lists have every row, with a real place", () => {
  const total = Object.values(LISTS).reduce((n, l) => n + l.rows.length, 0);
  assert.equal(total, 22986);
  assert.equal(LISTS.hosp.rows.length, 1934);
  assert.equal(LISTS.gamot.rows.length, 3952);
  for (const [id, l] of Object.entries(LISTS)) for (const r of l.rows) assert.ok(r[0] && l.provs[r[3]]?.[0], `${id}: ${r[0]}`);
});

test("a province includes its cities, and every place name is a real one", () => {
  const { rows, provs } = LISTS.hosp;
  const count = (p) => rows.filter((r) => (provs[r[3]][0] === p || L.parentOf(provs[r[3]]) === p)).length;
  const named = (p) => rows.filter((r) => provs[r[3]][0] === p).length;
  assert.equal(count("Cebu"), named("Cebu") + named("Cebu City") + named("Lapu-Lapu City") + named("Mandaue City"));
  assert.equal(count("Cebu City"), named("Cebu City"));
  assert.ok(count("Metro Manila") > 100 && named("Rizal") > 0);
  const all = new Set(Object.values(LISTS).flatMap((l) => l.provs.map((p) => p[0])));
  const provinces = `Abra Apayao Benguet Ifugao Kalinga|Mountain Province|Ilocos Norte|Ilocos Sur|La Union|Pangasinan|Batanes|Cagayan|Isabela|Nueva Vizcaya|Quirino|Aurora|Bataan|Bulacan|Nueva Ecija|Pampanga|Tarlac|Zambales|Cavite|Laguna|Quezon|Rizal|Batangas|Marinduque|Occidental Mindoro|Oriental Mindoro|Palawan|Romblon|Albay|Camarines Norte|Camarines Sur|Catanduanes|Masbate|Sorsogon|Aklan|Antique|Capiz|Guimaras|Iloilo|Negros Occidental|Bohol|Cebu|Negros Oriental|Siquijor|Biliran|Eastern Samar|Leyte|Northern Samar|Southern Leyte|Western Samar|Zamboanga Sibugay|Zamboanga del Norte|Zamboanga del Sur|Bukidnon|Camiguin|Lanao del Norte|Misamis Occidental|Misamis Oriental|Davao Occidental|Davao Oriental|Davao de Oro|Davao del Norte|Davao del Sur|North Cotabato|Sarangani|South Cotabato|Sultan Kudarat|Agusan del Norte|Agusan del Sur|Dinagat Islands|Surigao del Norte|Surigao del Sur|Basilan|Lanao del Sur|Maguindanao del Norte|Maguindanao del Sur|Sulu|Tawi-Tawi|Metro Manila|Manila|Pateros`
    .replace("Abra Apayao Benguet Ifugao Kalinga", "Abra|Apayao|Benguet|Ifugao|Kalinga").split("|");
  assert.deepEqual([...all].filter((p) => !provinces.includes(p) && !/^[A-ZÑ][\w\u00f1-]+( (de )?[A-ZÑ][\w\u00f1-]+)* City$/.test(p)), []);
});

test("contribution follows the 5% rule with its floor and ceiling", () => {
  assert.deepEqual(L.contribution("employed", 25000), { total: 1250, employer: 625, member: 625, year: 7500 });
  assert.equal(L.contribution("self", 5000).member, 500);
  assert.equal(L.contribution("self", 250000).member, 5000);
  assert.equal(L.contribution("kasambahay", 4999).member, 0);
  assert.equal(L.contribution("kasambahay", 5000).member, 250); // RA 10361: from 5,000 up, the worker shares
  assert.equal(L.contribution("kasambahay", 7000).member, 250);
  for (const bad of ["", "abc", -1, NaN]) assert.equal(L.contribution("self", bad), null);
});

test("the official list can be filtered, sorted and exported", () => {
  const f = (o) => L.filterRates(RATES.rows, RATES.groups, o);
  assert.equal(f({}).length, RATES.rows.length);
  assert.ok(f({ q: "appendectomy" }).length >= 2);
  assert.equal(f({ q: "A97.0" })[0][0], "A97.0");
  assert.ok(f({ kind: "1" }).every((r) => r[4] === 1));
  const high = f({ sort: "high" });
  assert.ok(high[0][2] >= high[1][2]);
  assert.match(L.csv([['=1+1', 'a"b']]), /"'=1\+1","a""b"/);
});

test("English words find the same illnesses, whichever language is on screen", () => {
  const cases = { "cough": "ubo-sipon", "fever": "lagnat", "pneumonia": "pulmonya", "high blood": "altapresyon", "cataract": "katarata", "dog bite": "kagat", "childbirth": "panganganak", "diarrhea": "pagtatae",
    "kidney failure": "kidney", "is asthma covered": "hika", "tooth": "ngipin", "how much is dengue": "dengue", "gallstones": "gallstones", "seizure": "kumbulsyon" };
  for (const [q, id] of Object.entries(cases)) assert.equal(first(q), id, q);
});

test("one box finds places by town, city, province, nickname or hospital name", () => {
  const top = (q, id = "hosp") => { const r = L.findPlaces(LISTS[id], q).rows[0]; return r && `${r[2]}, ${LISTS[id].provs[r[3]][0]}`; };
  assert.match(top("Cebu City"), /Cebu City$/);
  assert.match(top("Quezon"), /, (Quezon|Lucena City)$/); // Lucena is in Quezon province
  assert.match(top("Calamba"), /^Calamba, Laguna$/);
  for (const q of ["qc", "QUEZON CITY", "quezon city"]) assert.match(top(q), /Quezon City$/, q);
  assert.equal(L.findPlaces(LISTS.hosp, "ncr").rows.length, L.findPlaces(LISTS.hosp, "Metro Manila").rows.length);
  assert.ok(L.findPlaces(LISTS.hosp, "st lukes").rows.some((r) => /luke/i.test(r[0])));
  assert.equal(L.findPlaces(LISTS.hosp, "st lukes").area, false);
  assert.equal(L.findPlaces(LISTS.hosp, "cebu").area, true);
  assert.deepEqual(L.findPlaces(LISTS.hosp, "zzzz"), { rows: [], area: false });
  assert.equal(L.findPlaces(LISTS.hosp, "").rows.length, LISTS.hosp.rows.length);
});

test("every quick button for a place shows results", () => {
  for (const [id, list] of Object.entries(LISTS)) for (const name of L.busiest(list, 6)) assert.ok(L.findPlaces(list, name).rows.length > 0, id + " " + name);
});

test("every word on the screen exists in both languages", () => {
  require("../js/text.js");
  const { PHL_TEXT: T, PHL_KINDS: K } = window;
  for (const [key, pair] of [...Object.entries(T), ...Object.entries(K)]) {
    assert.equal(pair.length, 2, key);
    assert.ok(pair.every((x) => x.trim()), key);
    const slots = (x) => (x.match(/\{\w\}/g) || []).sort().join();
    assert.equal(slots(pair[0]), slots(pair[1]), key);
  }
  const app = fs.readFileSync(path.join(__dirname, "..", "js", "app.js"), "utf8"), html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
  for (const m of [...app.matchAll(/\bt\("(\w+)"/g), ...html.matchAll(/data-(?:t|label)="(\w+)"/g)]) assert.ok(T[m[1]], "missing text: " + m[1]);
  for (const id of Object.keys(LISTS)) assert.ok(T[id] && T[id + "Sub"], id);
  // Kinds shown in English must have no Tagalog left
  for (const list of Object.values(LISTS)) for (const r of list.rows) { const k = r[6].split("|")[0]; assert.doesNotMatch(K[k] ? K[k][1] : k, /\b(ng|sa|na|bata|puso|hirap|buto|saklay|ibaba)\b/, k); }
});

test("the long pages have both languages with the same numbers and links", () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
  const part = (id) => html.match(new RegExp(`<template id="${id}">([\\s\\S]*?)</template>`))[1];
  for (const id of ["guide", "about", "sss"]) {
    const facts = (x) => [...x.replace(/<[^>]+>/g, " ").matchAll(/\d[\d,.]*\d|\d/g)].map((m) => m[0]).sort();
    const links = (x) => [...x.matchAll(/href="([^"]+)"/g)].map((m) => m[1]).sort();
    assert.deepEqual(facts(part(id + "-tl")), facts(part(id + "-en")), id);
    assert.deepEqual(links(part(id + "-tl")), links(part(id + "-en")), id);
  }
});

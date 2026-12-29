// Run from the frontend folder: npm test
import test from "node:test";
import assert from "node:assert";
import fs from "node:fs";
import * as L from "../src/logic.js";
import { KINDS, TEXT } from "../src/text.js";

const read = (file) => fs.readFileSync(new URL(file, import.meta.url), "utf8");
const json = (file) => JSON.parse(read("../../data/" + file));
const APP = json("app.json"), RATES = json("rates.json");
const LISTS = Object.fromEntries(fs.readdirSync(new URL("../../data/providers", import.meta.url)).map((f) => [f.replace(".json", ""), json("providers/" + f)]));
const ALL = { illnesses: APP.conditions, benefits: APP.benefits, medicines: APP.medicines };
const part = (q, kind) => L.search(ALL, q).parts.find((p) => p.kind === kind)?.items || [];
const first = (q) => part(q, "illnesses")[0]?.id;

test("people find an illness in Filipino, English or with a typo", () => {
  const cases = { "dengue": "dengue", "dengge": "dengue", "highblood": "altapresyon", "high blood pressure": "altapresyon", "covered ba ang hika": "hika", "asthma": "hika",
    "pnuemonia": "pulmonya", "pulmonya": "pulmonya", "kanser sa suso": "breast-cancer", "breast cancer": "breast-cancer", "heart attack": "atake-sa-puso", "kagat ng aso": "kagat",
    "buntis": "panganganak", "cesarean": "panganganak", "apendisitis": "appendicitis", "katarata": "katarata", "LBM": "pagtatae", "bato sa apdo": "gallstones", "dialysis": "kidney",
    "TB": "tb", "sakit sa bato": "kidney", "UTI": "uti", "ngipin": "ngipin", "Diabetes": "diabetes", "stroke": "stroke", "kidney stones": "kidney-stones", "epilepsy": "kumbulsyon", "sipon": "ubo-sipon", "rayuma": "arthritis", "thyroid": "thyroid", "gamot sa altapresyon": "altapresyon", "lagnat ng bata": "lagnat" };
  for (const [q, id] of Object.entries(cases)) assert.equal(first(q), id, q);
});

test("nothing is invented when there is no match", () => {
  assert.deepEqual(L.search(ALL, "zzzzqq"), { fixed: "", loose: false, parts: [] });
  assert.deepEqual(L.search(ALL, "   "), { fixed: "", loose: false, parts: [] });
  assert.deepEqual(L.search(ALL, "<script>"), { fixed: "", loose: false, parts: [] });
  assert.deepEqual(L.search(ALL, "<img src=x onerror=alert(1)>"), { fixed: "", loose: false, parts: [] });
});

test("medicines are found by generic name, brand and use", () => {
  const med = (q) => part(q, "medicines")[0]?.name;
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
  assert.equal(total, 29982);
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
  assert.deepEqual(L.findPlaces(LISTS.hosp, "zzzz"), { rows: [], area: false, fixed: "", region: "" });
  assert.equal(L.findPlaces(LISTS.hosp, "").rows.length, LISTS.hosp.rows.length);
});

test("words typed wrong still find the right illness, benefit or medicine", () => {
  const cases = { "diabetis": "diabetes", "diyabetis": "diabetes", "diabtis": "diabetes", "newmonia": "pulmonya", "numonia": "pulmonya", "asma": "hika", "athma": "hika", "hayblood": "altapresyon", "alta presyon": "altapresyon", "highblod": "altapresyon",
    "hart atack": "atake-sa-puso", "heartattack": "atake-sa-puso", "istrok": "stroke", "stork": "stroke", "brest canser": "breast-cancer", "apendix": "appendicitis", "kolesterol": "cholesterol", "tuberkulosis": "tb", "leptospayrosis": "leptospirosis",
    "dinggue": "dengue", "dyalisis": "kidney", "hemoroids": "almoranas", "tigdaz": "tigdas", "diarea": "pagtatae", "skizoprenya": "schizophrenia", "sesaryan": "panganganak", "lukemya": "leukemia", "lagnatt": "lagnat", "typoid": "typhoid" };
  for (const [q, id] of Object.entries(cases)) assert.equal(first(q), id, q);
  const med = { "paracetmol": "Paracetamol", "biogisic": "Paracetamol", "losartn": "Losartan", "metformine": "Metformin", "amoksisilin": "Amoxicillin" };
  for (const [q, name] of Object.entries(med)) assert.equal(part(q, "medicines")[0]?.name, name, q);
  assert.equal(L.search(ALL, "diabetis").fixed, "diabetes"); // the page says what was searched
  assert.equal(L.search(ALL, "diabetes").fixed, "");
});

test("a word is never changed into a different illness", () => {
  for (const q of ["sinusitis", "nephritis", "balakubak", "facebook", "qwerty", "zzzzqq", "trabaho"]) assert.equal(L.search(ALL, q).fixed, "", q);
  for (const [q, id] of [["tuli", "tuli"], ["tulo", "std"], ["gout", "gout"], ["goiter", "thyroid"]]) assert.equal(first(q), id, q);
  // Every illness and medicine is found by its own name, with no correction
  for (const c of APP.conditions) for (const name of [c.name, c.en.name]) { const r = L.search(ALL, name); assert.equal(r.fixed, "", name); assert.ok(r.parts.some((p) => p.items.slice(0, 8).includes(c)), name); }
  for (const m of APP.medicines) { const r = L.search(ALL, m.name); assert.equal(r.fixed, "", m.name); assert.ok(part(m.name, "medicines").slice(0, 6).includes(m), m.name); }
});

test("general words show the matching benefit first", () => {
  const cases = { "check up": "yakap", "libreng check-up": "yakap", "chek up": "yakap", "emergency": "er", "emergncy": "er", "operasyon": "admit", "opersyon": "admit", "surgery": "admit", "ospital": "admit", "dentist": "dental", "bakuna": "bakuna", "vaccine": "bakuna", "ambulance": "ambulansya", "libreng gamot": "gamot", "wheelchair": "rehab" };
  for (const [q, id] of Object.entries(cases)) { const top = L.search(ALL, q).parts[0]; assert.equal(top.kind + " " + top.items[0].id, "benefits " + id, q); }
});

test("the name of an illness shows the illness first, and the name of a medicine shows the medicine", () => {
  const top = (q) => L.search(ALL, q).parts[0].kind;
  for (const q of ["diabetes", "diabetis", "hika", "asthma", "lagnat", "fever", "high blood", "altapresyon", "tb", "dengue", "cancer", "stroke", "ubo", "allergy", "buntis", "dialysis", "kidney", "depression"]) assert.equal(top(q), "illnesses", q);
  for (const c of APP.conditions) for (const name of [c.name, c.en.name]) if (!APP.benefits.some((b) => [b.name, b.en.name].includes(name))) assert.equal(top(name), "illnesses", name);
  for (const q of ["paracetamol", "losartan", "metformin", "biogesic", "amoxicillin"]) assert.equal(top(q), "medicines", q);
});

test("places typed wrong are found, and bigger hospitals come first", () => {
  const find = (q, id = "hosp") => L.findPlaces(LISTS[id], q);
  const cases = { "Cebo": "Cebu", "Manilla": "Manila", "Quezn City": "Quezon City", "Davao Ciy": "Davao City", "Iloilo Cty": "Iloilo City", "Ilo ilo": "Iloilo", "Tagig": "Taguig", "Pampangga": "Pampanga", "Kavite": "Cavite", "Baguyo": "Baguio", "Saint Luks": "St Lukes" };
  for (const [q, right] of Object.entries(cases)) { assert.ok(find(q).rows.length, q); assert.deepEqual(find(q).rows, find(right).rows, q); }
  assert.equal(find("Cebo").fixed, "cebu");
  assert.equal(find("Cebu").fixed, "");
  assert.ok(find("Manilla", "yakap").rows.length > 0);
  const size = { "LEVEL 3": 0, "LEVEL 2": 1, "LEVEL 1": 2, "INF/DISP": 3 }, sizes = find("Cebu").rows.map((r) => size[r[6].split("|")[0]]);
  assert.deepEqual(sizes, [...sizes].sort());
  assert.equal(sizes[0], 0);
  // Every province and city is found by its own name, with no correction
  for (const list of Object.values(LISTS)) for (const [name] of list.provs) assert.equal(L.findPlaces(list, name).fixed, "", name);
});

test("every province is in one region, and the regions follow the law", () => {
  const ids = L.REGIONS.map((r) => r[0]), place = (name) => Object.values(LISTS).flatMap((l) => l.provs).find((p) => p[0] === name);
  for (const l of Object.values(LISTS)) for (const p of l.provs) assert.ok(ids.includes(L.regionOf(p)), p.join());
  const known = { "Pampanga": "3", "Batangas": "4a", "Rizal": "4a", "Quezon City": "ncr", "Negros Occidental": "nir", "Bacolod City": "nir", "Negros Oriental": "nir", "Siquijor": "nir", "Iloilo": "6", "Cebu": "7", "Sulu": "9", "Basilan": "barmm", "Cotabato City": "barmm", "North Cotabato": "12", "Surigao del Norte": "13", "Palawan": "4b", "Baguio City": "car" };
  for (const [name, id] of Object.entries(known)) assert.equal(L.regionOf(place(name)), id, name);
  // The regions together have every hospital, once
  const total = ids.reduce((n, id) => n + L.findPlaces(LISTS.hosp, "", "", "", id).rows.length, 0);
  assert.equal(total, LISTS.hosp.rows.length);
});

test("a typed place and a chosen region work together", () => {
  const find = (q, r) => L.findPlaces(LISTS.hosp, q, "", "", r);
  assert.deepEqual(find("Mabalcat", "3").rows, find("Mabalacat", "").rows);
  assert.equal(find("Mabalacat", "3").region, "3");
  assert.equal(find("Cebu", "3").region, ""); // the typed place wins
  assert.deepEqual(find("Cebu", "3").rows, find("Cebu", "").rows);
  assert.equal(find("zzzz", "3").rows.length, 0);
});

test("the full list also accepts words typed wrong", () => {
  const { rows, groups } = RATES;
  assert.equal(L.correctRates(rows, groups, "apendectomy"), "appendectomy");
  assert.equal(L.correctRates(rows, groups, "zzzzqq"), "");
});

test("every word on the screen exists in both languages", () => {
  for (const [key, pair] of [...Object.entries(TEXT), ...Object.entries(KINDS)]) {
    assert.equal(pair.length, 2, key);
    assert.ok(pair.every((x) => x.trim()), key);
    const slots = (x) => (x.match(/\{\w\}/g) || []).sort().join();
    assert.equal(slots(pair[0]), slots(pair[1]), key);
  }
  for (const id of Object.keys(LISTS)) assert.ok(TEXT[id] && TEXT[id + "Sub"], id);
  // Kinds shown in English must have no Tagalog left
  for (const list of Object.values(LISTS)) for (const r of list.rows) { const k = r[6].split("|")[0]; assert.doesNotMatch(KINDS[k] ? KINDS[k][1] : k, /\b(ng|sa|na|bata|puso|hirap|buto|saklay|ibaba)\b/, k); }
});

test("the long pages have both languages with the same numbers and links", () => {
  for (const page of ["Guide", "About", "Sss"]) {
    const [tl, en] = ["Tl", "En"].map((l) => read(`../src/pages/long/${page}${l}.jsx`));
    const facts = (x) => [...x.replace(/<[^>]+>/g, " ").matchAll(/\d[\d,.]*\d|\d/g)].map((m) => m[0]).sort();
    const links = (x) => [...x.matchAll(/href="([^"]+)"/g)].map((m) => m[1]).sort();
    assert.deepEqual(facts(tl), facts(en), page);
    assert.deepEqual(links(tl), links(en), page);
  }
});

const { countPlaces } = await import("../../backend/build_places.mjs");
const TOWNS = json("places.json");

test("the counts of every town and province equal the lists they open", () => {
  assert.deepEqual(JSON.parse(JSON.stringify(countPlaces(LISTS))), TOWNS, "run: node backend/build_places.mjs");
  const shown = new Map();
  for (const type of Object.keys(LISTS)) for (const row of LISTS[type].rows) {
    const p = L.placeOf(LISTS[type], row);
    for (const key of [L.keyOf(p.town, p.province), "|" + p.province]) { const k = key + "|" + type; shown.set(k, (shown.get(k) || 0) + 1); }
  }
  const spots = [...new Set(TOWNS.places.map((p) => p[1]))].map((province) => ({ town: "", province })).concat(TOWNS.places.map(([town, province]) => ({ town, province })));
  let checked = 0;
  for (const s of spots) for (const [type, n] of Object.entries(L.inPlace(TOWNS, s).here)) { assert.equal(n, shown.get((s.town ? L.keyOf(s.town, s.province) : "|" + s.province) + "|" + type), L.label(s) + " " + type); checked++; }
  assert.equal(checked, shown.size);
  // The page a button opens uses onlyIn. Hospitals of every place, and all lists of a few.
  for (const s of spots) assert.equal(L.onlyIn(LISTS.hosp, L.label(s)).rows.length, L.inPlace(TOWNS, s).here.hosp || 0, L.label(s));
  for (const s of [{ town: "Mabalacat", province: "Pampanga" }, { town: "", province: "Pampanga" }, { town: "Manila", province: "Metro Manila" }]) for (const type of Object.keys(LISTS)) assert.equal(L.onlyIn(LISTS[type], L.label(s)).rows.length, L.inPlace(TOWNS, s).here[type] || 0, L.label(s) + " " + type);
  for (const [id] of L.REGIONS) assert.equal(L.inRegion(TOWNS, id).yakap, L.findPlaces(LISTS.yakap, "", "", "", id).rows.length, id);
});

test("a typed town is found, also with a wrong letter or extra words", () => {
  const go = (q, r) => { const f = L.findTown(TOWNS, q, r); return f && (f.place ? L.label(f.place) : f.others); };
  for (const q of ["Mabalacat", "Mabalcat", "mabalakat", "Mabalacat City", "ospital sa Mabalacat", "pharmacy near mabalacat"]) assert.equal(go(q), "Mabalacat, Pampanga", q);
  for (const [q, want] of [["Pampanga", "Pampanga"], ["Cebu", "Cebu"], ["Cebu City", "Cebu City, Cebu"], ["qc", "Quezon City, Metro Manila"], ["Tondo", "Manila, Metro Manila"], ["Mountain Province", "Mountain Province"], ["Pampanga province", "Pampanga"], ["Paranaque", "Parañaque City, Metro Manila"], ["San Fernando, Pampanga", "San Fernando, Pampanga"]]) assert.equal(go(q), want, q);
  assert.ok(go("San Fernando").length > 2 && go("San Fernando")[0] === "San Fernando, Pampanga"); // many towns: people choose
  assert.equal(go("San Fernando", "1"), "San Fernando City, La Union");
  assert.equal(L.findTown(TOWNS, "Cebu", "3").region, "");
  for (const q of ["diabetes", "paracetamol", "xzqw", "hospital"]) assert.equal(go(q), null, q);
  assert.ok(L.isTopic(ALL, "dengue") && !L.isTopic(ALL, "Mabalacat") && !L.isTopic(ALL, ""));
  // Every place finds itself when its button is tapped
  const lost = TOWNS.places.map(([town, province]) => L.label({ town, province })).filter((x) => go(x) !== x);
  assert.deepEqual(lost, []);
});

test("hospitals, clinics and pharmacies are found by name", () => {
  const index = json("places.json"), names = json("names.json"), find = (q, r) => L.findNames(index, names, q, r), top = (q) => find(q).rows[0]?.[0];
  const cases = { "makati med": "Makati Medical Center", "Makati Medikal Senter": "Makati Medical Center", "saint lukes": /^St\. Luke's Medical Center/, "PGH": "Up-Philippine General Hospital", "N.K.T.I.": /^National Kidney/,
    "jose reyes hospital": /^Jose R\. Reyes/, "Jose Reyess Hospital": /^Jose R\. Reyes/, "JBL": /^Jose B\. Lingad/, "the medical city": "The Medical City", "angeles univ": /^Angeles University Foundation/, "Philipine General Hospital": "Up-Philippine General Hospital", "legazpi city hospital": "Legazpi City Hospital", "medical city mabalacat": /^The Medical City Clark/ };
  for (const [q, name] of Object.entries(cases)) name instanceof RegExp ? assert.match(top(q) || "", name, q) : assert.equal(top(q), name, q);
  for (const q of ["hospital", "clinic", "medical", "ab", "<b>", "Mercury Drug"]) assert.equal(find(q).rows.length, 0, q); // general words, and a drugstore that is not on the lists
  assert.equal(find("makati med", "3").region, "", "a name outside the chosen region is still found");
  assert.ok(!L.onlyPlace(L.findTown(index, "Legazpi City Hospital"), "Legazpi City Hospital") && L.onlyPlace(L.findTown(index, "Angeles"), "Angeles"));
});

test("every name in the search is on the lists, and opens there", () => {
  const index = json("places.json"), names = json("names.json"), on = new Map();
  for (const [type, list] of Object.entries(LISTS)) for (const r of list.rows) { const p = L.placeOf(list, r); on.set([type, L.plain(r[0]), L.keyOf(p.town, p.province)].join("|"), 1); }
  let links = 0;
  for (const [name, at, kinds] of names) for (const n of kinds) { links++; assert.ok(on.has([index.types[n], L.plain(name), L.keyOf(index.places[at][0], index.places[at][1])].join("|")), name); }
  assert.equal(links, on.size); // nothing left out, nothing extra
  for (let i = 0; i < names.length; i += 97) { const [name, at, kinds] = names[i], town = index.places[at][0], list = LISTS[index.types[kinds[0]]];
    assert.ok(L.findPlaces(list, `${name}, ${L.label({ town, province: index.places[at][1] })}`, "", "").rows.slice(0, 12).some((r) => L.plain(r[0]) === L.plain(name)), name);
    assert.ok(L.findNames(index, names, name).rows.includes(names[i]), name); }
});

test("no list has broken letters", () => {
  for (const [type, l] of Object.entries(LISTS)) assert.doesNotMatch(JSON.stringify(l), /[ÃãÂ\ufffd]/, type);
});

test("every kind of place in the town counts has a name in both languages", () => {
  for (const type of TOWNS.types) assert.ok(TEXT[type]?.length === 2 && TEXT[type + "Sub"]?.length === 2, type);
});

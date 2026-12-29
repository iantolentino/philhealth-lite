// Search, contribution and CSV rules. No page code here, so tests can run it with Node.
import { clean, correct, distance, sound, vocabulary } from "./spelling.js";

// Words that say nothing about what the person needs
const FILLER = new Set(["ang", "ng", "sa", "para", "na", "at", "ba", "ko", "may", "mga", "ako", "si", "ni", "kay", "o", "ano", "magkano", "covered", "cover", "sagot",
  "philhealth", "benefit", "benefits", "benepisyo", "sakit", "disease", "libre", "libreng", "of", "the", "and", "for", "in", "is"]);

function words(query) {
  const all = clean(query).split(" ").filter(Boolean);
  const useful = all.filter((w) => !FILLER.has(w));
  return useful.length ? useful : all;
}

// fields: [[text, weight], ...]. With needAll, returns 0 when a word is not found.
function score(fields, list, needAll) {
  let total = 0;
  for (const w of list) {
    let best = 0;
    for (const [text, weight] of fields) {
      for (const t of clean(text).split(" ")) {
        if (t === w) best = Math.max(best, weight * 3);
        else if (w.length > 1 && t.startsWith(w)) best = Math.max(best, weight * 2);
      }
    }
    if (!best && needAll) return 0;
    total += best;
  }
  return total;
}

// Both languages are always searched, whichever one is on screen
const FIELDS = {
  illnesses: (c) => [[c.name, 5], [c.en.name, 5], [c.aka, 4], [c.cat, 1], [c.en.cat, 1]],
  benefits: (b) => [[b.name, 5], [b.en.name, 5], [b.aka || "", 4, true], [b.sum, 1], [b.en.sum, 1], [b.what.join(" "), 1], [b.en.what.join(" "), 1]],
  medicines: (m) => [[m.name, 5], [m.brands, 5], [m.use, 2], [m.en.use, 2], [m.group, 1], [m.en.group, 1]],
};
const kept = new WeakMap(); // the words of a list are collected once
function vocabOf(list, fields) {
  if (!kept.has(list)) kept.set(list, vocabulary(fields()));
  return kept.get(list);
}

function rank(items, query, fieldsOf, needAll) {
  const list = needAll ? words(query) : words(query).filter((w) => w.length > 2);
  if (!list.length) return [];
  const phrase = " " + clean(query) + " ";
  // A benefit's `aka` is a list with commas. When the whole search is one of them ("operasyon", "check up"), that benefit is the answer.
  const asked = ([text, , list]) => list && text.split(",").some((x) => " " + clean(x) + " " === phrase);
  const exact = (fields) => (fields.some(asked) ? 40 : fields.some(([text]) => (" " + clean(text) + " ").includes(phrase)) ? 20 : 0);
  return items.map((item) => { const f = fieldsOf(item), s = score(f, list, needAll); return { item, s: s && s + exact(f) }; })
    .filter((x) => x.s > 0).sort((a, b) => b.s - a.s);
}

// data: any of { illnesses, benefits, medicines }. Wrong words are corrected first, and `fixed` says what was searched instead.
// `parts` has only the kinds with results, best match first.
function search(data, query) {
  const kinds = Object.keys(FIELDS).filter((k) => data[k]), vocab = vocabOf(data, () => kinds.flatMap((k) => data[k].flatMap(FIELDS[k])));
  const fixed = correct(query, vocab, FILLER);
  const run = (needAll) => kinds.map((kind) => ({ kind, hits: rank(data[kind], fixed || query, FIELDS[kind], needAll) })).filter((p) => p.hits.length);
  let parts = run(true);
  // "gamot sa altapresyon": no item has both words, so show items that have one of them
  const all = parts.length > 0;
  if (!all && words(fixed || query).length > 1) parts = run(false);
  parts.sort((a, b) => b.hits[0].s - a.hits[0].s);
  return { fixed: parts.length ? fixed : "", loose: !all && parts.length > 0, parts: parts.map((p) => ({ kind: p.kind, items: p.hits.map((h) => h.item) })) };
}

// Used only when nothing was found: the same search with the wrong words corrected
const correctRates = (rows, groups, query) => correct(query, vocabOf(rows, () => [...rows.map((r) => [r[1], 2]), ...groups.map((g) => [g, 1])]), FILLER);

// The official list is long, so this is a plain "contains every word" filter
function filterRates(rows, groups, { q = "", kind = "", sort = "" }) {
  const list = q ? words(q) : [];
  const code = q.trim().toUpperCase();
  const found = rows.filter((r) => {
    if (kind !== "" && r[4] !== Number(kind)) return false;
    if (!list.length) return true;
    if (r[0].toUpperCase().startsWith(code)) return true;
    const text = " " + clean(r[1] + " " + groups[r[5]]);
    return list.every((w) => text.includes(" " + w));
  });
  if (sort === "high") found.sort((a, b) => b[2] - a[2]);
  if (sort === "low") found.sort((a, b) => a[2] - b[2]);
  if (sort === "name") found.sort((a, b) => a[1].localeCompare(b[1]));
  return found;
}

// Premium is 5% of monthly income, counted from 10,000 up to 100,000 pesos. Worked out in centavos.
function contribution(type, income) {
  const pesos = Number(income);
  if (income === "" || !Number.isFinite(pesos) || pesos < 0) return null;
  const total = Math.round(Math.min(Math.max(pesos, 10000), 100000) * 100 * 0.05);
  const employerPaysAll = type === "kasambahay" && pesos < 5000;
  const employer = type === "self" ? 0 : employerPaysAll ? total : Math.floor(total / 2);
  return { total: total / 100, employer: employer / 100, member: (total - employer) / 100, year: ((total - employer) * 12) / 100 };
}

const peso = (n) => "\u20b1" + Number(n).toLocaleString("en-PH", { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 });

function csv(rows) {
  // A leading = + - @ would run as a formula in Excel
  const cell = (v) => { const s = String(v); return '"' + (/^[=+\-@]/.test(s) && Number.isNaN(Number(s)) ? "'" + s : s).replace(/"/g, '""') + '"'; };
  return "\ufeff" + rows.map((r) => r.map(cell).join(",")).join("\r\n");
}

// PhilHealth lists these cities apart from their province. People look for them together.
const CITY_IN = {
  "Baguio City": "Benguet", "Dagupan City": "Pangasinan", "Santiago City": "Isabela", "Angeles City": "Pampanga", "Olongapo City": "Zambales", "Lucena City": "Quezon",
  "Puerto Princesa City": "Palawan", "Naga City": "Camarines Sur", "Bacolod City": "Negros Occidental", "Iloilo City": "Iloilo", "Cebu City": "Cebu", "Lapu-Lapu City": "Cebu",
  "Mandaue City": "Cebu", "Ormoc City": "Leyte", "Tacloban City": "Leyte", "Zamboanga City": "Zamboanga del Sur", "Cagayan de Oro City": "Misamis Oriental",
  "Iligan City": "Lanao del Norte", "Davao City": "Davao del Sur", "Cotabato City": "Maguindanao del Norte",
};
const METRO = "Metro Manila";
const parentOf = ([name, region]) => CITY_IN[name] || (region === "NCR at Rizal" && name !== "Rizal" && name !== METRO ? METRO : "");

// The regions people know, from north to south. PhilHealth groups its lists by its own offices, so a few provinces are moved to their real region:
// RA 12000 (2024) made the Negros Island Region, and EO 91 (2025) moved Sulu to Region IX.
const REGIONS = [["ncr", "Metro Manila (NCR)", "NCR at Rizal"], ["car", "Cordillera (CAR)", "Cordillera (CAR)"], ["1", "Region I (Ilocos)", "Region I"], ["2", "Region II (Cagayan Valley)", "Region II"],
  ["3", "Region III (Central Luzon)", "Region III"], ["4a", "Region IV-A (CALABARZON)", "Region IV-A"], ["4b", "Region IV-B (MIMAROPA)", "Region IV-B"], ["5", "Region V (Bicol)", "Region V"],
  ["6", "Region VI (Western Visayas)", "Region VI"], ["nir", "Negros Island Region (NIR)", ""], ["7", "Region VII (Central Visayas)", "Region VII"], ["8", "Region VIII (Eastern Visayas)", "Region VIII"],
  ["9", "Region IX (Zamboanga Peninsula)", "Region IX"], ["10", "Region X (Northern Mindanao)", "Region X"], ["11", "Region XI (Davao Region)", "Region XI"], ["12", "Region XII (SOCCSKSARGEN)", "Region XII"],
  ["13", "Region XIII (Caraga)", "Caraga"], ["barmm", "Bangsamoro (BARMM)", "BARMM"]];
const MOVED = { "Batangas": "4a", "Rizal": "4a", "Negros Occidental": "nir", "Bacolod City": "nir", "Negros Oriental": "nir", "Siquijor": "nir", "Sulu": "9" };
const regionOf = ([name, office]) => MOVED[name] || REGIONS.find((r) => r[2] === office)?.[0] || "";

// One box for "where are you": town, city, province, Metro Manila, or the name of the hospital.
// The province comes first, then the city or town with that name, then other matches.
// `area` tells if the words were a place, not a hospital name.
const SHORT = { qc: "quezon city", ncr: "metro manila", cdo: "cagayan de oro", gensan: "general santos" };
const simple = new Map(); // the names in the lists are compared many times, so each is simplified once
const plain = (s) => {
  if (!simple.has(s)) simple.set(s, clean(s.replace(/['’]/g, "")).replace(/\bsaint\b/g, "st").replace(/\bsanta\b/g, "sta").replace(/\bsanto\b/g, "sto").replace(/\b(cty|ciy|cit)\b/g, "city"));
  return simple.get(s);
};
const SIZE = { "LEVEL 3": 0, "LEVEL 2": 1, "LEVEL 1": 2, "INF/DISP": 3 }; // hospitals: the biggest first
const bigFirst = (a, b) => { const [x, y] = [a, b].map((r) => r[6].split("|")); return (SIZE[x[0]] ?? 0) - (SIZE[y[0]] ?? 0) || (Number(y[1]) || 0) - (Number(x[1]) || 0); };
const placeWords = (list) => vocabOf(list, () => [...list.provs.flatMap((p) => [[plain(p[0]), 5], [plain(parentOf(p)), 5]]), ...list.rows.flatMap((r) => [[plain(r[2]), 4], [plain(r[0]), 2]])]);

// Typed wrong, like "Cebo" or "Quezn City"? Then `fixed` says which place was searched instead.
// A typed place that is not in the chosen region wins, and `region` says which region was really used.
function findPlaces(list, query, kind, sector, region = "") {
  const found = findIn(list, query, kind, sector, region);
  if (!region || found.rows.length || !query?.trim()) return { ...found, region };
  const wider = findIn(list, query, kind, sector, "");
  return wider.rows.length ? { ...wider, region: "" } : { ...found, region };
}
function findIn(list, query, kind, sector, region) {
  const found = matchPlaces(list, query, kind, sector, region), typed = plain(query || "");
  if (!typed || found.area && !typed.includes(" ")) return { ...found, fixed: "" };
  // "Ilo ilo", or "Tagig" when only a hospital name is spelled like that
  const vocab = placeWords(list), joined = typed.replace(/ /g, ""), isPlace = (w) => vocab.get(w)?.weight >= 4;
  const same = typed.includes(" ") ? isPlace(joined) && joined : [...vocab.keys()].find((w) => isPlace(w) && w.length > 3 && sound(w) === sound(typed));
  if (found.rows.length && !same) return { ...found, fixed: "" };
  const fixed = same || correct(typed, vocab), again = fixed && matchPlaces(list, fixed, kind, sector, region);
  return again && again.rows.length ? { ...again, fixed } : { ...found, fixed: "" };
}
function matchPlaces(list, query = "", kind, sector, region) {
  const typed = plain(query), q = SHORT[typed] || typed, words = q.split(" ").filter(Boolean);
  const hits = [];
  for (const r of list.rows) {
    if ((kind && r[6].split("|")[0] !== kind) || (sector && r[5] !== sector) || (region && regionOf(list.provs[r[3]]) !== region)) continue;
    const prov = list.provs[r[3]], around = plain(parentOf(prov)), province = plain(prov[0]), town = plain(r[2]);
    const area = " " + [town, province, around].join(" "), name = plain(r[0]), street = plain(r[1]);
    if (!words.every((w) => area.includes(w) || name.includes(w) || street.includes(w))) continue;
    // The whole name, alone or with its town, comes first: "A & L Pharma Malaybalay"
    const at = q.startsWith(name + " ") && placeOf(list, r), whole = name === q || (at && [at.town, label(at)].some((x) => bare(x) === bare(q.slice(name.length))));
    const rank = whole ? -1 : province === q || around === q ? 0 : [province, town].some((x) => x === q || x === q + " city") ? 1
      : words.every((w) => area.includes(" " + w)) ? 2 : words.every((w) => name.includes(w)) ? 3 : 4;
    hits.push([rank, r]);
  }
  hits.sort((a, b) => a[0] - b[0] || bigFirst(a[1], b[1]));
  return { rows: hits.map((x) => x[1]), area: Boolean(q && hits.some((x) => x[0] >= 0 && x[0] <= 2)) };
}

// The town and province of a row. Cities that PhilHealth lists apart go under their province. A district of Manila counts as Manila.
const bare = (s) => plain(s).replace(/\bcity( of)?\b/g, " ").replace(/ +/g, " ").trim();
const keyOf = (town, province) => bare(town) + "|" + province;
function placeOf(list, row) {
  const prov = list.provs[row[3]], parent = parentOf(prov);
  const manila = prov[0] === "Manila" || / Manila$/.test(row[2]) && prov[0] === METRO;
  if (manila) return { town: "Manila", province: METRO, district: bare(row[2]) === "manila" ? "" : row[2].replace(/, Manila$/, "") };
  return parent ? { town: prov[0], province: parent, district: "" } : { town: row[2], province: prov[0], district: "" };
}
// Only the rows in one exact place: "Mabalacat, Pampanga" or "Pampanga"
function onlyIn(list, label) {
  const cut = label.lastIndexOf(", "), town = cut < 0 ? "" : label.slice(0, cut), province = label.slice(cut < 0 ? 0 : cut + 2);
  return { ...list, rows: list.rows.filter((r) => { const p = placeOf(list, r); return p.province === province && (!town || bare(p.town) === bare(town)); }) };
}

// What is in a town, province or region? `index` is data/places.json.
function countIn(index, belongs) {
  const total = {};
  for (const p of index.places) if (belongs(p)) for (let i = 0; i < p[3].length; i += 2) { const type = index.types[p[3][i]]; total[type] = (total[type] || 0) + p[3][i + 1]; }
  return total;
}
const inRegion = (index, region) => countIn(index, (p) => p[2] === region);
function inPlace(index, { town, province }) {
  const around = countIn(index, (p) => p[1] === province);
  return { here: town ? countIn(index, (p) => p[0] === town && p[1] === province) : around, around };
}

// Words people add around the name of a place: "ospital sa Mabalacat", "clinic near Cebu"
const AROUND = new Set("hospital hospitals ospital clinic clinics klinika pharmacy pharmacies botika drugstore doctor doktor dentist sa in near malapit at ng ang mga the of for town bayan province probinsya lungsod philhealth accredited center dialysis dental gamot yakap".split(" "));
const label = (p) => (p.town ? `${p.town}, ${p.province}` : p.province);
// Which place did they type? `place` is empty when several places have that name: then people choose from `others`, the biggest first.
// `exact` tells if the whole name was typed, `fixed` is the corrected spelling.
function namedPlace(index, query, region = "") {
  const all = index.places.filter((p) => !region || p[2] === region), provinces = [...new Set(all.map((p) => p[1]))].map((province) => ({ town: "", province }));
  const size = (p) => p[3].reduce((n, x, i) => n + (i % 2 ? x : 0), 0);
  const spots = [...provinces.map((s) => ({ ...s, size: Infinity })), ...all.map((p) => ({ town: p[0], province: p[1], size: size(p) }))];
  const typed = plain(query), asked = typed.split(" ").filter((w) => w && !AROUND.has(w)).join(" ");
  const look = (words) => {
    let q = SHORT[words] || words;
    const district = Object.keys(index.also).find((d) => plain(d) === q);
    if (district && !spots.some((s) => plain(s.town) === q)) q = plain(index.also[district]);
    if (q.length < 3) return null;
    // 0: the same name, 1: the same without "City" or the old name in ( ), 2: a part of the name
    const rank = (s) => {
      const name = s.town || s.province, short = name.replace(/ \(.*/, "");
      if ([label(s), name].some((x) => plain(x) === q)) return 0;
      return [label(s), name, short].some((x) => bare(x) === bare(q)) ? 1 : (" " + plain(name)).includes(" " + q) ? 2 : 3;
    };
    const found = spots.map((s) => ({ ...s, rank: rank(s) })).filter((s) => s.rank < 3).sort((a, b) => (a.rank === 2) - (b.rank === 2) || b.size - a.size);
    if (!found.length) return null;
    const named = found.filter((s) => s.rank < 2), same = found.filter((s) => s.rank === 0), exact = named.length > 0;
    // A province, or "Quezon City" with the word City, is clear. Two towns with one name are not.
    const place = same.find((s) => !s.town) || (same.length === 1 && / city\b|,/.test(q + " " + (query.includes(",") ? "," : "")) ? same[0] : null)
      || (named.length === 1 ? named[0] : !exact && found.length === 1 ? found[0] : null);
    return { place, others: found.slice(0, Math.max(9, named.length)).filter((s) => s !== place).map(label), exact };
  };
  const whole = look(typed), found = whole?.exact ? whole : look(asked); // "Mountain Province" is a name, "Pampanga province" is not
  if (found) return { ...found, fixed: "" };
  if (asked.length < 4) return null;
  const vocab = vocabOf(index, () => [...index.places.flatMap((p) => [[plain(p[0].replace(/ \(.*/, "")), 5], [plain(p[1]), 5]]), ...Object.keys(index.also).map((d) => [plain(d), 5])]);
  const joined = asked.replace(/ /g, ""), same = vocab.has(joined) ? joined : [...vocab.keys()].find((w) => w.length > 3 && sound(w) === sound(asked));
  const fixed = same || correct(asked, vocab), again = fixed && look(fixed);
  return again ? { ...again, exact: false, fixed } : null;
}
// In the chosen region first, then anywhere. A place that is spelled right wins over a corrected one.
function findTown(index, query, region = "") {
  const inside = region && namedPlace(index, query, region);
  if (inside && !inside.fixed) return { ...inside, region };
  const anywhere = namedPlace(index, query);
  if (inside && (!anywhere || anywhere.fixed)) return { ...inside, region };
  return anywhere && { ...anywhere, region: "" };
}

// Is the query only a place, like "Angeles" or "San Fernando, Pampanga"? "Legazpi City Hospital" is not: it can be a name.
const onlyPlace = (town, query) => Boolean(town && !town.fixed && !plain(query).split(" ").some((w) => AROUND.has(w)));

// Hospitals, clinics and pharmacies by name. `index` is data/places.json and `names` is data/names.json.
const SMALL = new Set("of and the ng sa at in de".split(" "));
const GENERAL = "hospital medical center clinic pharmacy drugstore drug store botika health general city district provincial province municipal community infirmary dental laboratory diagnostic doctors rural unit birthing lying maternity family care inc".split(" ");
const nameWords = (text) => plain(text).replace(/\bospital\b/g, "hospital").replace(/\b(klinika|klinik)\b/g, "clinic").replace(/\b(sentro|centre|senter)\b/g, "center").replace(/\bmedikal\b/g, "medical");
const isGeneral = (w) => w.length < 3 || GENERAL.some((g) => g.startsWith(w));
const ready = new WeakMap(); // each name is prepared once
function prepare(index, names) {
  if (!ready.has(names)) {
    const hosp = index.types.indexOf("hosp"), letters = (list) => list.map((w) => w[0]).join("");
    ready.set(names, names.map((row) => {
      const name = " " + nameWords(row[0]), p = index.places[row[1]], all = name.trim().split(" ").filter((w) => w && !/^(of|and|ng|sa)$/.test(w));
      return { row, name, area: " " + plain(p[0] + " " + p[1]), region: p[2], short: row[2].includes(hosp) ? [letters(all), letters(all.filter((w) => !/^(the|up)$/.test(w)))] : [] };
    }));
  }
  return ready.get(names);
}
// Only the words that tell which one: "jose reyes" in "Jose Reyes Hospital"
const tellingWords = (query) => nameWords(query).split(" ").filter((w) => w && !SMALL.has(w) && !isGeneral(w)).join(" ");
function matchNames(all, query, region) {
  const typed = nameWords(query), list = typed.split(" ").filter((w) => w && !SMALL.has(w)), telling = list.filter((w) => !isGeneral(w));
  if (typed.length < 3 || !list.length || (!telling.length && !typed.includes(" "))) return [];
  const hits = [];
  for (const x of all) {
    if (region && x.region !== region) continue;
    const has = (w) => x.name.includes(" " + w), near = (w) => x.area.includes(" " + w), rest = list.filter((w) => !near(w));
    // 0: the whole name, 1: how it starts, 2: a part of it, 3: all the words, 4: the name and its town, "Mercury Drug Mabalacat"
    const rank = x.name === " " + typed ? 0 : x.name.startsWith(" " + typed) ? 1 : has(typed) ? 2 : !telling.length ? 9 : list.every(has) ? 3
      : telling.some(has) && list.every((w) => has(w) || near(w)) || rest.length > 1 && has(rest.join(" ")) ? 4 : 9;
    if (rank < 9) hits.push([rank, x.row]);
  }
  // The first letters of a hospital: "PGH", "N.K.T.I.", and the start of them when it is not a word that can be read, like "JBL"
  const q = typed.replace(/ /g, ""), starts = !hits.length || !/[aeiou]/.test(q);
  if (/^[a-z]{3,8}$/.test(q) && (list.length === 1 || list.every((w) => w.length === 1))) for (const x of all) {
    if (region && x.region !== region) continue;
    if (x.short.includes(q)) hits.push([-2, x.row]); else if (starts && x.short.some((s) => s.startsWith(q))) hits.push([-1, x.row]);
  }
  // People say "hospital" when the name says "Medical Center"
  if (!hits.length && telling.length && telling.length < list.length) return matchNames(all, telling.join(" "), region);
  return [...new Set(hits.sort((a, b) => a[0] - b[0]).map((h) => h[1]))];
}
// `fixed` is the corrected spelling, used only when nothing has the typed name. In the chosen region first, then anywhere.
function findNames(index, names, query, region = "") {
  const all = prepare(index, names), typed = nameWords(query);
  const look = (q) => { const rows = matchNames(all, q, region); return rows.length || !region ? { rows, region } : { rows: matchNames(all, q, ""), region: "" }; };
  const found = look(query);
  if (found.rows.length || typed.length < 4) return { ...found, fixed: "" };
  const better = correct(typed, vocabOf(names, () => all.map((x) => [x.name + x.area, 2])), SMALL), [old, now] = [typed, better].map((x) => x.split(" "));
  // Only small mistakes: "Mercury" must not become "Medcore", which is another place
  const near = old.join("") === now.join("") || old.length === now.length && old.every((w, i) => distance(w, now[i], 2) <= (w.length < 8 ? 1 : 2) || sound(w) === sound(now[i]));
  const fixed = better && near ? better : "", again = fixed && look(fixed);
  return again && again.rows.length ? { ...again, fixed } : { rows: [], region, fixed: "" };
}
// Did they type a word that only the name of a hospital or clinic has?
const saysFacility = (query) => nameWords(query).split(" ").some((w) => w.length > 3 && /^(hosp|medical|clinic|center|pharm|botika|drug|infirm|doctors|laborat|diagnos|birthing)/.test(w));

// Is this the whole name of an illness, benefit or medicine? Then "dengue" is never read as a town that looks like it.
const isTopic = (data, query) => Boolean(clean(query)) && Object.keys(FIELDS).some((k) => data[k]?.some((item) => FIELDS[k](item).some(([text, weight]) => weight >= 4 && (" " + clean(text) + " ").includes(" " + clean(query) + " "))));
export { bare, bigFirst, findNames, onlyPlace, plain, saysFacility, tellingWords, findTown, isTopic, inPlace, inRegion, keyOf, label, namedPlace, onlyIn, placeOf };
export { findPlaces, parentOf, REGIONS, regionOf, words, search, filterRates, correctRates, contribution, peso, csv };

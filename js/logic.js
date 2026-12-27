// Search, contribution and CSV rules. No page code here, so tests can run it with Node.
(function (root) {
  "use strict";

  // Words that say nothing about what the person needs
  const FILLER = new Set(["ang", "ng", "sa", "na", "at", "ba", "ko", "may", "mga", "ako", "si", "ni", "kay", "o", "ano", "magkano", "covered", "cover", "sagot",
    "philhealth", "benefit", "benefits", "benepisyo", "sakit", "disease", "libre", "libreng", "of", "the", "and", "for", "in", "is"]);

  const clean = (text) => String(text).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").replace(/check up/g, "checkup").trim();

  function words(query) {
    const all = clean(query).split(" ").filter(Boolean);
    const useful = all.filter((w) => !FILLER.has(w));
    return useful.length ? useful : all;
  }

  // True when the words differ by one typed letter: added, missing, changed or swapped
  function almost(a, b) {
    if (Math.abs(a.length - b.length) > 1) return false;
    let i = 0;
    while (i < a.length && a[i] === b[i]) i++;
    const x = a.slice(i), y = b.slice(i);
    return x.slice(1) === y.slice(1) || x.slice(1) === y || x === y.slice(1) || (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2));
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
          else if (w.length > 4 && t.length > 4 && almost(w, t)) best = Math.max(best, weight);
        }
      }
      if (!best && needAll) return 0;
      total += best;
    }
    return total;
  }

  function rank(items, query, fieldsOf) {
    const list = words(query);
    if (!list.length) return [];
    const phrase = " " + clean(query) + " ";
    const exact = (fields) => (fields.some(([text]) => (" " + clean(text) + " ").includes(phrase)) ? 20 : 0);
    const run = (needAll) => items.map((item) => { const f = fieldsOf(item), s = score(f, needAll ? list : list.filter((w) => w.length > 2), needAll); return { item, s: s && s + exact(f) }; })
      .filter((x) => x.s > 0).sort((a, b) => b.s - a.s).map((x) => x.item);
    const all = run(true);
    // "gamot sa altapresyon": no item has both words, so show items that have one of them
    return all.length || list.length < 2 ? all : run(false);
  }

  const searchConditions = (items, q) => rank(items, q, (c) => [[c.name, 5], [c.aka, 4], [c.cat, 1]]);
  const searchBenefits = (items, q) => rank(items, q, (b) => [[b.name, 5], [b.sum, 1], [b.what.join(" "), 1]]);
  const searchMedicines = (items, q) => rank(items, q, (m) => [[m.name, 5], [m.brands, 5], [m.use, 2], [m.group, 1]]);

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
  const inPlace = (prov, picked) => !picked || prov[0] === picked || parentOf(prov) === picked;
  const placeNames = (provs) => [...new Set(provs.flatMap((p) => [p[0], parentOf(p)]).filter(Boolean))].sort((a, b) => a.localeCompare(b));

  root.PHL = { inPlace, parentOf, placeNames, clean, words, almost, searchConditions, searchBenefits, searchMedicines, filterRates, contribution, peso, csv };
  if (typeof module !== "undefined") module.exports = root.PHL;
})(typeof window !== "undefined" ? window : globalThis);

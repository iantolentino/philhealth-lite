// Builds data/app.js (illnesses, benefits, medicines) from tools/source.
// Run from the project folder: node tools/build_app_data.mjs
// It stops when a code, amount, medicine, benefit or facility list does not match the official data.
import fs from "node:fs";
import conditions, { zPackage } from "./source/conditions.mjs";
import benefits from "./source/benefits.mjs";

const read = (name) => fs.readFileSync(new URL(name, import.meta.url), "utf8");
const lines = (name) => read(name).split(/\r?\n/).filter((l) => l && !l.startsWith("#"));
const problems = [];
const need = (ok, message) => ok || problems.push(message);

const window = {};
new Function("window", read("../data/rates.js"))(window);
const rates = window.PHL_RATES.rows;

// ---- Medicines: fees typed from the scanned Annex A.2, plus plain uses
const medicines = [];
for (const line of lines("./source/gamot-fees.txt")) {
  if (line.startsWith("= ")) {
    const [, flag, name] = line.match(/^= (?:([*a]) )?(.+)$/);
    medicines.push({ name, since2027: flag === "*", yakap: flag === "a", preps: [] });
  } else {
    const [no, prep, fee] = line.split("|");
    medicines.at(-1).preps.push([prep, fee === "-" ? 0 : Number(fee)]);
    need(Number(no) === medicines.reduce((n, m) => n + m.preps.length, 0), `Fee list skips a number near ${no}`);
    need(fee === "-" || Number(fee) > 0, `Bad fee on line ${no}`);
  }
}
const byName = new Map(medicines.map((m) => [m.name, m]));
let group = "";
for (const line of lines("./source/medicine-uses.txt")) {
  if (line.startsWith("== ")) { group = line.slice(3); continue; }
  const [name, use, brands = ""] = line.split(" | ");
  need(byName.has(name), `No fee for medicine "${name}"`);
  if (byName.has(name)) Object.assign(byName.get(name), { group, use, brands });
}
// TB medicines already came in through Circular 2026-0018. Vaccines wait for a separate PhilHealth notice (2026-0022, section on effectivity).
for (const m of medicines) {
  if (m.group === "Tuberculosis (TB)") m.since2027 = false;
  if (m.group === "Bakuna") Object.assign(m, { since2027: false, waiting: true });
}
need(medicines.length === 135 && medicines.every((m) => m.use), "Expected 135 medicines, each with a use");
need(medicines.filter((m) => m.yakap).length === 21, "Expected 21 YAKAP medicines");

// ---- Illnesses: look every amount up in the official list
const lists = new Set(fs.readdirSync(new URL("../data/providers/", import.meta.url)).map((f) => f.replace(".js", "")));
const benefitIds = new Set(benefits.map((b) => b.id));
const find = (key) => {
  const at = key.indexOf(":");
  const code = at < 0 ? key : key.slice(0, at);
  const text = at < 0 ? "" : key.slice(at + 1);
  const hit = (test) => rates.filter((r) => test(r[0]) && r[1].includes(text));
  const exact = hit((c) => c === code);
  return exact.length ? exact : hit((c) => c.split("+")[0] === code);
};
const checkRefs = (item) => {
  for (const id of item.go) need(lists.has(id), `${item.id}: no facility list "${id}"`);
  for (const id of item.ben || []) need(benefitIds.has(id), `${item.id}: no benefit "${id}"`);
  for (const name of [...(item.med || []), ...(item.med2 || [])]) need(byName.has(name), `${item.id}: no medicine "${name}"`);
};
const link = (s) => (s.startsWith("http") ? s : `https://www.philhealth.gov.ph/${s.includes("/PA") ? "advisories" : "circulars"}/${s}.pdf`);
new Function("window", read("../data/providers/z.js"))(window);
const packages = new Set(window.PHL_PROVIDERS.z.rows.map((r) => r[6]));
for (const c of conditions) {
  if (c.go.includes("z")) need(packages.has(zPackage[c.id]), `${c.id}: needs a package in zPackage that exists in the Z list`);
}

const outConditions = conditions.map((c) => {
  checkRefs(c);
  const src = new Set((c.src || []).map(link));
  const rows = c.rows.map(([label, key]) => {
    const hits = find(key);
    need(hits.length === 1, `${c.id}: code "${key}" matches ${hits.length} rows`);
    const [code, official, amount, small, , , from] = hits[0] || [];
    need(amount > 0, `${c.id}: no amount for "${key}"`);
    src.add(/^http|\.pdf$/.test(from) ? link(from.replace(/\.pdf$/, "")) : link("2024/PC2024-0037"));
    return [label, amount, small, code, official];
  });
  return { id: c.id, name: c.name, cat: c.cat, aka: c.aka, rows, med: c.med, med2: c.med2 || [], ben: c.ben, go: c.go, z: zPackage[c.id] || "", note: c.note || "", src: [...src] };
});
const outBenefits = benefits.map((b) => {
  checkRefs(b);
  for (const [code, amount] of b.codes || []) {
    const hits = find(code);
    need(hits.length === 1 && hits[0][2] === amount, `${b.id}: ${code} should be ${hits[0]?.[2]}, text says ${amount}`);
  }
  const { codes, ...rest } = b;
  return { ...rest, src: b.src.map(link) };
});
for (const list of [outConditions, outBenefits]) need(new Set(list.map((x) => x.id)).size === list.length, "Two items share an id");

if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
}
const body = (list) => "[\n" + list.map((x) => JSON.stringify(x)).join(",\n") + "\n]";
fs.writeFileSync(new URL("../data/app.js", import.meta.url),
  `// Made by tools/build_app_data.mjs. Do not edit by hand: change tools/source, then build again.\nwindow.PHL_APP={conditions:${body(outConditions)},\nbenefits:${body(outBenefits)},\nmedicines:${body(medicines)}};\n`);
console.log(`${outConditions.length} illnesses, ${outBenefits.length} benefits, ${medicines.length} medicines`);

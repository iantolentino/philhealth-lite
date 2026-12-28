// Counts what each town has, from the lists in data/providers, so the app does not download 29 lists to answer "what is here?".
// Run after build_providers.py: node backend/build_places.mjs
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { keyOf, placeOf, regionOf } from "../frontend/src/logic.js";

const DATA = new URL("../data/", import.meta.url);

// places: [town, province, region, [list number, how many, ...]]. also: districts of Manila, because most lists only say "Manila".
export function countPlaces(lists) {
  const types = Object.keys(lists).sort(), found = new Map(), also = {};
  types.forEach((type, i) => {
    for (const row of lists[type].rows) {
      const { town, province, district } = placeOf(lists[type], row), key = keyOf(town, province);
      if (!found.has(key)) found.set(key, { names: {}, province, region: regionOf(lists[type].provs[row[3]]), counts: {} });
      const place = found.get(key);
      place.names[town] = (place.names[town] || 0) + 1;
      place.counts[i] = (place.counts[i] || 0) + 1;
      if (district) also[district] = `${town}, ${province}`;
    }
  });
  const usual = (names) => Object.entries(names).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0][0];
  const places = [...found.values()].map((p) => [usual(p.names), p.province, p.region, Object.entries(p.counts).flat().map(Number)]);
  return { types, places: places.sort((a, b) => a[1].localeCompare(b[1]) || a[0].localeCompare(b[0])), also };
}

export const readLists = () => Object.fromEntries(readdirSync(new URL("providers/", DATA)).map((f) => [f.replace(".json", ""), JSON.parse(readFileSync(new URL("providers/" + f, DATA), "utf8"))]));

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const out = countPlaces(readLists());
  writeFileSync(new URL("places.json", DATA), JSON.stringify(out).replaceAll("]],[", "]],\n[") + "\n");
  console.log(out.places.length, "towns and cities");
}

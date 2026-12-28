// Finds the word people meant when they typed it wrong. No page code here, so tests can run it with Node.
export const clean = (text) => String(text).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ")
  .replace(/\b(check|chek|tsek)( up| ap|ap)\b|\bchekup\b/g, "checkup").trim();

// Words that sound the same in Filipino or English get the same spelling: "newmonia" and "pneumonia", "diyabetis" and "diabetes"
const SOUNDS = [[/^is(?=[tpkm])/, "s"], [/^pn/, "n"], [/^ps/, "s"], [/igh/g, "ay"], [/sth?m/g, "sm"], [/rrh|rh/g, "r"], [/ph|f/g, "p"], [/ch|ck|qu/g, "k"], [/th/g, "t"], [/c(?=[eiy])/g, "s"],
  [/[cq]/g, "k"], [/x/g, "ks"], [/z/g, "s"], [/v/g, "b"], [/gu(?=[ei])/g, "g"], [/e[uw]/g, "u"], [/[ye]/g, "i"], [/o/g, "u"], [/(.)\1+/g, "$1"]];
export const sound = (word) => SOUNDS.reduce((w, [from, to]) => w.replace(from, to), word);

// How many letters were added, missing, changed or swapped. Stops counting above `max`.
export function distance(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let before = [], last = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(last[j] + 1, row[j - 1] + 1, last[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], before[j - 2] + 1);
    }
    if (Math.min(...row) > max) return max + 1;
    [before, last] = [last, row];
  }
  return last[b.length];
}

// Every word that can be found, with its weight. fields: [[text, weight], ...]
export function vocabulary(fields) {
  const all = new Map();
  for (const [text, weight] of fields) for (const w of clean(text).split(" ")) {
    if (w.length < 2) continue;
    const seen = all.get(w);
    if (seen) { seen.weight = Math.max(seen.weight, weight); seen.count++; } else all.set(w, { weight, count: 1, sound: sound(w) });
  }
  return all;
}

// How many wrong letters are accepted. Endings that many illnesses share do not count: "sinusitis" must not become "cellulitis".
function allowed(word) {
  const length = word.replace(/(itis|osis|usis|emia|imia|oma|uma)$/, "").length;
  return length < 4 ? 0 : length < 8 ? 1 : length < 12 ? 2 : 3;
}
function nearest(word, vocab, skip) {
  const heard = sound(word), max = allowed(word), maxHeard = allowed(heard);
  let best = null;
  for (const [w, info] of vocab) {
    if (w.length < 3 || info.weight < 2 || skip.has(w) || /\d/.test(w)) continue; // weight 1 is only running text
    let cost = Infinity;
    if (heard.length > 2 && info.sound === heard) cost = 0.5;
    else if (max && w.length > 3) {
      const d = distance(word, w, max);
      if (d <= max) cost = d - (w.length > word.length ? 0.1 : 0); // a missing letter is the most common mistake
      if (word.length > 4) {
        const s = distance(heard, info.sound, maxHeard);
        if (s <= maxHeard) cost = Math.min(cost, s + 0.5);
        // Still typing: "diabi" is on the way to "diabetes"
        if (heard.length > 3 && info.sound.startsWith(heard)) cost = Math.min(cost, 1);
        else if (w.length > word.length && distance(word, w.slice(0, word.length), 1) === 1) cost = Math.min(cost, 1.75);
      }
      if (info.sound[0] !== heard[0]) cost += word.length === 4 ? Infinity : 0.5;
    }
    if (cost === Infinity) continue;
    if (!best || cost < best.cost || (cost === best.cost && (info.weight > best.weight || (info.weight === best.weight && info.count > best.count)))) best = { w, cost, ...info };
  }
  return best?.w;
}

// Returns the query with the wrong words corrected, or "" when there is nothing to correct
export function correct(query, vocab, skip = new Set()) {
  const typed = clean(query).split(" ").filter(Boolean), starts = [...vocab.keys()];
  const known = (w) => w.length < 3 || /\d/.test(w) || skip.has(w) || vocab.has(w) || starts.some((x) => x.startsWith(w));
  const out = [];
  for (let i = 0; i < typed.length; i++) {
    const w = typed[i], next = typed[i + 1];
    if (next && (!known(w) || !known(next)) && vocab.has(w + next)) { out.push(w + next); i++; continue; } // "alta presyon"
    if (known(w)) { out.push(w); continue; }
    let halves = ""; // "heartattack"
    for (let cut = 3; cut <= w.length - 3 && !halves; cut++) if (vocab.has(w.slice(0, cut)) && vocab.has(w.slice(cut))) halves = w.slice(0, cut) + " " + w.slice(cut);
    out.push(halves || nearest(w, vocab, skip) || w);
  }
  const fixed = out.join(" ");
  return fixed === typed.join(" ") ? "" : fixed;
}

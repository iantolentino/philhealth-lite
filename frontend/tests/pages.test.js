// Opens every page in both languages, without a browser, and checks what is on it.
import test, { after, before } from "node:test";
import assert from "node:assert";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { createServer } from "vite";

let vite, App, app, router, PLACES;
before(async () => {
  vite = await createServer({ server: { middlewareMode: true, ws: false }, appType: "custom", logLevel: "error" });
  App = (await vite.ssrLoadModule("/src/App.jsx")).default;
  app = await vite.ssrLoadModule("/src/data.js");
  router = await vite.ssrLoadModule("/src/router.js");
  PLACES = (await vite.ssrLoadModule("/src/pages/Places.jsx")).PLACES;
});
after(() => vite.close());

const page = (startAt, startLang) => renderToString(createElement(App, { startAt, startLang }));
const main = (html) => html.match(/<main[\s\S]*<\/main>/)[0];

test("every page opens in both languages, with one title and working links", () => {
  const pages = ["#/", "#/?q=ubo", "#/mga-sakit", "#/walang-sakit", "#/benepisyo", "#/gamot", "#/ospital", "#/listahan", "#/gabay", "#/pinagmulan", "#/sss-pagibig",
    ...app.conditions.map((c) => "#/sakit/" + c.id), ...app.benefits.map((b) => "#/benepisyo/" + b.id), ...PLACES.map((id) => "#/ospital?t=" + id)];
  assert.ok(pages.length > 180);
  const lost = main(page("#/no-such-page", "en"));
  const known = new Set(pages.map((p) => p.split("?")[0]));
  for (const lang of ["tl", "en"]) for (const p of pages) {
    const html = page(p, lang), body = main(html);
    assert.equal(body.match(/<h1/g)?.length, 1, `${lang} ${p}: one title`);
    assert.doesNotMatch(body.replace(/<[^>]+>/g, " "), /undefined|NaN|\[object|\{\w\}/, `${lang} ${p}`);
    assert.notEqual(body, lost, p);
    for (const [, link] of html.matchAll(/href="(#\/[^"]*)"/g)) assert.ok(known.has(link.split("?")[0]), `${p} links to ${link}`);
  }
});

test("what people type is shown as text, never as code", () => {
  const html = page("#/?q=" + encodeURIComponent("<img src=x onerror=alert(1)>"), "en");
  assert.doesNotMatch(html, /<img/);
});

test("old links still open the right page", () => {
  assert.equal(router.parse("#contribution").href, "#/gabay?buksan=hulog");
  assert.equal(router.parse("#illnesses").page, "mga-sakit");
  assert.equal(router.parse("").href, "#/");
});

test("pages slide the way the menu is ordered", () => {
  const way = (from, to) => router.direction(router.parse(from), router.parse(to));
  assert.equal(way("#/", "#/gamot"), "next");
  assert.equal(way("#/gabay", "#/gamot"), "prev");
  assert.equal(way("#/", "#/sakit/dengue"), "next");
  assert.equal(way("#/sakit/dengue", "#/"), "prev");
  assert.equal(way("#/ospital?t=hosp", "#/ospital"), "prev");
  assert.equal(way("#/ospital?t=hosp", "#/sakit/dengue"), "next");
  assert.equal(way("#/walang-sakit", "#/walang-sakit?para=bata"), "");
});

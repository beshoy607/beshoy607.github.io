import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";

const root = new URL("../", import.meta.url);
const html = readFileSync(new URL("index.html", root), "utf8");
const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]));
const links = [...html.matchAll(/(?:href|src)="([^"]+)"/g)].map((match) => match[1]);

test("every link inside the page has a target", () => {
  const missing = links.filter((link) => link.startsWith("#") && !ids.has(link.slice(1)));
  assert.deepEqual(missing, []);
});

test("every local file exists", () => {
  const local = links.filter((link) => !/^(#|https?:|mailto:)/.test(link));
  assert.ok(local.length > 0);
  assert.deepEqual(local.filter((file) => !existsSync(new URL(file, root))), []);
});

test("ids are unique", () => {
  assert.equal(ids.size, [...html.matchAll(/\sid="/g)].length);
});

test("no phone number or street address is published", () => {
  assert.doesNotMatch(html, /\b01\d{9}\b|\+20|tel:|Pyramids Gardens|Saad Zaghloul/i);
});

test("every image has a description and a size", () => {
  for (const [tag] of html.matchAll(/<img[^>]*>/g)) {
    assert.match(tag, /alt="[^"]+"/);
    assert.match(tag, /width="\d+"/);
    assert.match(tag, /height="\d+"/);
  }
});

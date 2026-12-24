import assert from "node:assert/strict";
import { test } from "node:test";
import { buildIndex, highlight, pickSentence, search, tokenize, unmatchedWords } from "../search.mjs";

const DOCS = [
  { id: "news", text: "Searching news articles and ranking the search results" },
  { id: "scraping", text: "Scraping websites with networks and charts" },
  { id: "traffic", text: "A traffic simulation with queues, networks and vehicles" },
];
const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} != ${expected}`);

// Expected words and scores were produced by preprocess() and the scoring loop in
// BBC-News-Search-Engine/app.py, run on the same three texts.
test("splits text into the same words as the BBC project", () => {
  assert.deepEqual(DOCS.map((doc) => tokenize(doc.text)), [
    ["search", "new", "article", "rank", "search", "result"],
    ["scrap", "website", "network", "chart"],
    ["traffic", "simulation", "queue", "network", "vehicle"],
  ]);
});

test("gives the same scores as the BBC project", () => {
  const index = buildIndex(DOCS);
  const [first, ...rest] = search(index, "search networks");
  assert.equal(first.id, "news");
  close(first.score, 2.1972245773362196);
  rest.forEach((result) => close(result.score, 0.4054651081081644));
  close(search(index, "ranked results")[0].score, 2.1972245773362196);
});

test("explains each score word by word", () => {
  const [top] = search(buildIndex(DOCS), "search networks results");
  assert.deepEqual(top.terms.map(({ word, count, docs }) => ({ word, count, docs })), [
    { word: "search", count: 2, docs: 1 },
    { word: "result", count: 1, docs: 1 },
  ]);
  close(top.terms.reduce((sum, term) => sum + term.points, 0), top.score);
});

test("keeps C++ and C# as words of their own", () => {
  assert.deepEqual(tokenize("C++, C# and C"), ["c++", "c#", "c"]);
});

test("ignores filler words in a question", () => {
  assert.deepEqual(tokenize("Who do you need? I need someone with Python"), ["python"]);
});

test("returns nothing for empty, unknown and prototype-like words", () => {
  const index = buildIndex(DOCS);
  for (const query of ["", "   ", "kubernetes", "constructor __proto__"]) assert.deepEqual(search(index, query), []);
});

test("reports words that no document contains, once each, as typed", () => {
  assert.deepEqual(unmatchedWords(buildIndex(DOCS), "Kubernetes networks kubernetes SQL"), ["Kubernetes", "SQL"]);
});

test("marks matching words without changing the text", () => {
  const text = "Ranking networks, <b>fast</b>";
  const parts = highlight(text, ["network"]);
  assert.equal(parts.map((part) => part.text).join(""), text);
  assert.deepEqual(parts.filter((part) => part.hit).map((part) => part.text), ["networks"]);
});

test("picks the sentence with the most valuable matches", () => {
  const terms = [{ word: "network", idf: 0.4 }, { word: "queue", idf: 1.1 }];
  assert.equal(pickSentence(["Networks everywhere.", "Queues hold cars.", "Nothing."], terms), "Queues hold cars.");
  assert.equal(pickSentence(["Nothing."], terms), "");
});

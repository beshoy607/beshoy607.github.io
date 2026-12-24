import { buildIndex, highlight, pickSentence, search, tokenize, unmatchedWords } from "./search.mjs";

const MAX_RESULTS = 3;
const MAX_MISSING = 4;
const LONG_QUERY = 60; // characters; past this it is probably a pasted job ad
const FIRST_QUERY = "Python, NLP and data";
const SQUARES = [["s-now", 3], ["s-1", 7], ["s-2", 2], ["s-3", 4], ["s-out", 13]];

const $ = (id) => document.getElementById(id);

function element(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

/** The page is its own data: every project on it becomes a document. */
function readDocument(node) {
  const copy = node.cloneNode(true);
  copy.querySelectorAll("[data-skip]").forEach((part) => part.remove());
  const blocks = [...copy.querySelectorAll("p, li, h3")].map((block) => block.textContent.trim());
  const split = (selector) => [...copy.querySelectorAll(selector)]
    .flatMap((block) => block.textContent.trim().split(/(?<=[.!?])\s+/));
  return {
    id: node.id,
    name: node.dataset.name ?? node.dataset.fallback,
    text: blocks.join("\n"),
    sentences: split("p:not(.tools), li"),
    tools: split(".tools"),
  };
}

const marked = (parts) => parts.map((part) => (part.hit ? element("mark", {}, part.text) : part.text));

function resultItem(doc, result, best) {
  const words = result.terms.map((term) => term.word);
  const sentence = pickSentence(doc.sentences, result.terms) || pickSentence(doc.tools, result.terms);
  const bar = element("i");
  bar.style.width = `${(100 * result.score) / best}%`;
  return element("li", {},
    element("a", { href: `#${doc.id}` }, doc.name),
    element("div", { className: "score", ariaHidden: "true" }, bar),
    element("p", {}, ...marked(highlight(sentence, words))));
}

/** When no project matches, a course that covers the topic is the next best answer. */
function studiedItems(docs, missing) {
  const words = missing.flatMap(tokenize);
  return docs.flatMap((doc) => doc.sentences
    .map((sentence) => highlight(sentence, words))
    .filter((parts) => parts.some((part) => part.hit))
    .map((parts) => element("li", {},
      element("a", { href: `#${doc.id}` }, doc.name),
      element("p", {}, "I studied it in ", ...marked(parts), "."))));
}

function statusText(count, missing, query) {
  const list = missing.slice(0, MAX_MISSING).join(", ");
  if (!count) return list ? `No project here matches ${list}.` : "";
  return list && query.length <= LONG_QUERY ? `Not found in my projects: ${list}.` : "";
}

function explain(doc, result, size) {
  $("why-text").textContent = `${doc.name} comes first with ${result.score.toFixed(2)} points.`;
  $("why-rows").replaceChildren(...result.terms.map((term) => element("tr", {},
    element("td", {}, term.word),
    element("td", {}, String(term.count)),
    element("td", {}, `${term.docs} of ${size}`),
    element("td", {}, term.points.toFixed(2)))));
}

function startFinder() {
  const docs = new Map([...document.querySelectorAll("[data-name], [data-fallback]")]
    .map((node) => [node.id, readDocument(node)]));
  const isProject = ({ id }) => "name" in $(id).dataset;
  const index = buildIndex([...docs.values()].filter(isProject));

  const update = () => {
    const query = $("query").value.trim();
    const results = search(index, query).slice(0, MAX_RESULTS);
    const [top] = results;
    const missing = unmatchedWords(index, query);
    $("status").textContent = statusText(results.length, missing, query);
    $("results").replaceChildren(...(top
      ? results.map((result) => resultItem(docs.get(result.id), result, top.score))
      : studiedItems([...docs.values()].filter((doc) => !isProject(doc)), missing)));
    $("why").hidden = !top;
    if (top) explain(docs.get(top.id), top, index.size);
  };

  $("query").addEventListener("input", update);
  $("examples").addEventListener("click", ({ target }) => {
    if (!(target instanceof HTMLButtonElement)) return;
    $("query").value = target.textContent;
    update();
  });
  $("query").value = FIRST_QUERY;
  $("finder").hidden = false;
  update();
}

function drawSquares() {
  $("squares").replaceChildren(...SQUARES.flatMap(([className, count]) =>
    Array.from({ length: count }, () => element("i", { className }))));
}

drawSquares();
startFinder();

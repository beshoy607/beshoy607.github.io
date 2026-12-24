// TF-IDF search over a handful of documents. Splitting and scoring follow
// https://github.com/beshoy607/BBC-News-Search-Engine/blob/main/app.py

const STOP_WORDS = new Set((
  "the is in and to of a an on for with as by at from this that it be are was " +
  "were has have had will would can could about " +
  // Added here, because people type questions into this box.
  "i me my we our you your he she they who what which how do does need want looking someone or"
).split(" "));

const WORD = /c\+\+|c#|\b[a-z]+\b/gi;

function normalise(raw) {
  const word = raw.toLowerCase();
  if (STOP_WORDS.has(word)) return "";
  if (word.endsWith("ing") && word.length > 5) return word.slice(0, -3);
  if (word.endsWith("ed") && word.length > 4) return word.slice(0, -2);
  if (word.endsWith("s") && word.length > 3) return word.slice(0, -1);
  return word;
}

export function tokenize(text) {
  return (String(text).match(WORD) ?? []).map(normalise).filter(Boolean);
}

/** Inverted index: word -> (document id -> how often the word appears in it). */
export function buildIndex(docs) {
  const postings = new Map();
  for (const { id, text } of docs) {
    for (const word of tokenize(text)) {
      const counts = postings.get(word) ?? new Map();
      postings.set(word, counts.set(id, (counts.get(id) ?? 0) + 1));
    }
  }
  return { postings, size: docs.length };
}

export function search({ postings, size }, query) {
  const repeats = new Map();
  for (const word of tokenize(query)) repeats.set(word, (repeats.get(word) ?? 0) + 1);

  const found = new Map();
  for (const [word, repeat] of repeats) {
    const counts = postings.get(word);
    if (!counts) continue;
    const idf = Math.log(size / counts.size);
    if (idf === 0) continue; // in every document, so it cannot rank anything
    for (const [id, count] of counts) {
      const term = { word, count, docs: counts.size, idf, points: count * idf * repeat };
      found.set(id, [...(found.get(id) ?? []), term]);
    }
  }
  return [...found]
    .map(([id, terms]) => ({
      id,
      terms: [...terms].sort((a, b) => b.points - a.points),
      score: terms.reduce((sum, term) => sum + term.points, 0),
    }))
    .sort((a, b) => b.score - a.score);
}

export function unmatchedWords({ postings }, query) {
  const missing = new Map();
  for (const raw of String(query).match(WORD) ?? []) {
    const word = normalise(raw);
    if (word && !postings.has(word) && !missing.has(word)) missing.set(word, raw);
  }
  return [...missing.values()];
}

/** Splits text into parts, so matches can be marked without building HTML. */
export function highlight(text, words) {
  const wanted = new Set(words);
  const parts = [];
  let end = 0;
  for (const match of text.matchAll(WORD)) {
    if (!wanted.has(normalise(match[0]))) continue;
    if (match.index > end) parts.push({ text: text.slice(end, match.index), hit: false });
    parts.push({ text: match[0], hit: true });
    end = match.index + match[0].length;
  }
  return end < text.length ? [...parts, { text: text.slice(end), hit: false }] : parts;
}

export function pickSentence(sentences, terms) {
  const value = new Map(terms.map((term) => [term.word, term.idf]));
  const worth = (sentence) => [...new Set(tokenize(sentence))].reduce((sum, word) => sum + (value.get(word) ?? 0), 0);
  const best = sentences.map((text) => ({ text, worth: worth(text) })).sort((a, b) => b.worth - a.worth)[0];
  return best?.worth > 0 ? best.text : "";
}

# beshoy607.github.io

My portfolio: [beshoy607.github.io](https://beshoy607.github.io/).

Type a skill or paste a job ad, and the page ranks my projects for it and explains the order. The ranking is TF-IDF with an inverted index, the same scoring as in my [BBC News search engine](https://github.com/beshoy607/BBC-News-Search-Engine). It runs in the browser and sends nothing anywhere.

## Files

| File | Contents |
|---|---|
| `index.html` | All the content. The search reads its text from here, so there is no second copy to update. |
| `search.mjs` | Splitting text, the inverted index, scoring and highlighting |
| `app.mjs` | Connects the search to the page |
| `tests/` | Search tests, including scores checked against the BBC project, and checks on the page's links and images |

No build step and no dependencies.

## Run it

Serve the folder with any web server, for example `npx serve`, and run the tests with Node.js 20 or newer:

```bash
npm test
```

## Add a project

Add an `<article>` with an `id` and a `data-name` to `index.html`. Mark anything the search should ignore with `data-skip`. Then link it from the skills index.

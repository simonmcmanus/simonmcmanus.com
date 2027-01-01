# simonmcmanus.com

Simon McManus's personal site. Eleventy 1 with Sizlate layouts, Sass, and Netlify functions. Netlify deploys `main`.

## Commands

- `npm run sass && npm run html` builds to `_site` with the data in the repo.
- `npm run eleventy` also refreshes links, notes and Simon's picks from the live site first. Don't commit those data changes with other work.
- `npm test` tests the built site and its functions, so build first. It needs `npm install --prefix tests --no-package-lock` once. GitHub runs it on every pull request, which is the only place the Safari tests run.
- `node review/collect.js` measures the built site. See `review/README.md`.

## Things that catch people out

- Eleventy's input is the repo root, so any new `.md`, `.html` or `.njk` file becomes a public page unless `.eleventyignore` lists it.
- `_data/linkText.json` holds corrected titles and summaries for saved links, keyed by address. `_data/noteDetails.json` holds the typed-out words, title and event of each sketch note. A new link or note shows without either, but the search on Notes (`static/js/note-search.js`, fed by `notes-words.njk`) then only finds a note by its title and speaker, so type its words out.
- `_data/topics.json` joins notes, links, posts and talks into ten topics. Each uses the tag page of its `key`, `/tags/ai/` for one, and feeds "More on" at the end of notes and posts. It lists which topics each note is on; a new note goes by the words in its title until it is listed.
- Sizlate escapes plain strings, so a mapper gives HTML as `{ innerHTML: html }`. An empty string clears the element, `null` leaves it alone and `false` removes it. The build warns about a selector that matches nothing.
- `_data/subjects.json` names the tags. Other spellings of one go in its `also` list: they count as that tag, and `redirects.njk` sends their old addresses to it. Tags for Simon's own name have no page.
- `/post-link/` is the page Simon posts links from, opened by a bookmark. It is the form in `chrome-extension/` with its own `browser.js`, so a change to the shared files changes both. The page holds a key, so keep its headers in `netlify.toml` strict and never let an incoming address or title do more than fill in the form.
- `/pick-notes/` is where Simon chooses the top row of Notes and the home page extracts. The `note-picks` function keeps the choices, and `scripts/update-picks.js` writes them over `_data/topNotes.json` and `_data/extracts.json` when the site builds. Once Simon has saved, those two files only supply the pictures for extracts, matched by `image`, so changing which notes or extracts they list does nothing on the live site. A deploy preview starts from the live choices but saves its own.
- `_data/links.json` and `_data/notes.json` are older than the live site.
- A video in a post becomes a framed cover when `_data/videos.json` has its YouTube id, or its address on this site. Without an entry it stays a plain player. Its `captions` file also makes the transcript in the post, so correct the words there.
- Each note, post and main page has its own picture for when it is shared, drawn by `lib/cards.js` at the end of every build. A page's `Head` mapper asks for it with `cardFor()`. A video's `speaker` in `_data/videos.json` is the part of its cover to show. Pages without one, such as a year of links or a tag, use Simon's photo.
- Pictures of a site's icon live in `static/icons/sites/`. A site without one gets its first letter.
- Sketch note images are served from the live site by a Netlify function, even in a local build. Changes to that function only show on a deploy preview.
- Tests use pretend storage, builds and Bluesky, set up in `tests/site.js`. Never point them at the live site: posting a link there also posts it to Bluesky.
- `npm test` used to start the local server. That is now `npm start`.

## How to build here

- Pages must work as plain HTML first. CSS adds the look, and JavaScript only adds extras.
- Take the simplest option. New dependencies and frameworks need a reason that a reader of the site would notice.
- Read `review/brief.md` before changing how anything looks or reads. When Simon makes a design decision, add it there.

## Review

One agent builds and specialist agents review. Before a pull request that changes what visitors get is marked ready, run the `site-review` skill (`.claude/skills/site-review/SKILL.md`; read it from there if it isn't listed). It chooses which reviewers are needed and starts them, so there is no need to ask first. Changes that visitors never receive, such as docs or review tooling, don't need it.

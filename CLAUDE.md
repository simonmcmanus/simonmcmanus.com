# simonmcmanus.com

Simon McManus's personal site. Eleventy 1 with Sizlate layouts, Sass, and Netlify functions. Netlify deploys `main`.

## Commands

- `npm run sass && npm run html` builds to `_site` with the data in the repo.
- `npm run eleventy` also refreshes links and notes from the live site first. Don't commit those data changes with other work.
- `node review/collect.js` measures the built site. See `review/README.md`.

## Things that catch people out

- Eleventy's input is the repo root, so any new `.md`, `.html` or `.njk` file becomes a public page unless `.eleventyignore` lists it.
- `_data/linkText.json` holds corrected titles and summaries for saved links, keyed by address. `_data/noteDetails.json` holds the typed-out words, title and event of each sketch note. A new link or note shows without either.
- `_data/links.json` and `_data/notes.json` are older than the live site.
- A video in a post becomes a framed cover when `_data/videos.json` has its YouTube id, or its address on this site. Without an entry it stays a plain player.
- Pictures of a site's icon live in `static/icons/sites/`. A site without one gets its first letter.
- Sketch note images are served from the live site by a Netlify function, even in a local build. Changes to that function only show on a deploy preview.

## How to build here

- Pages must work as plain HTML first. CSS adds the look, and JavaScript only adds extras.
- Take the simplest option. New dependencies and frameworks need a reason that a reader of the site would notice.
- Read `review/brief.md` before changing how anything looks or reads. When Simon makes a design decision, add it there.

## Review

One agent builds and specialist agents review. Before a pull request that changes what visitors get is marked ready, run the `site-review` skill (`.claude/skills/site-review/SKILL.md`; read it from there if it isn't listed). It chooses which reviewers are needed and starts them, so there is no need to ask first. Changes that visitors never receive, such as docs or review tooling, don't need it.

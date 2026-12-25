# simonmcmanus.com

The code behind https://simonmcmanus.com, built with [Eleventy](https://www.11ty.dev) and [Sizlate](https://github.com/simonmcmanus/sizlate).

```
npm install
npm run sass && npm run html   # builds to _site
npm run eleventy               # the same, with the latest links and notes from the live site
npm start                      # builds and serves the site while you work on it
```

The tests check the built site, so build it first. GitHub runs them on every pull request.

```
npm install --prefix tests --no-package-lock
npx --prefix tests playwright install chromium webkit   # not needed in Claude's cloud sessions
npm test
```

| To change | Edit |
| --- | --- |
| The words, colours and pictures for a year | `_data/years.json` |
| The note extracts on the home page | `_data/extracts.json` |
| The five notes at the top of Notes | `_data/topNotes.json` |
| A note's title, speaker, event or typed-out words | `_data/noteDetails.json` |
| The questions on About | `_data/questions.json` |
| Talks | `talks.html` |
| Posts | `posts/` |

The functions in `__functions/` read these from Netlify's environment variables, because this code is public:

| Name | For |
| --- | --- |
| `API_KEY` | Sent as `x-api-key` by anything that saves, rebuilds or asks the AI |
| `ANTHROPIC_API_KEY` | Summaries of links |
| `BUILD_HOOK_URL` | The build hook that rebuilds the site after a save |
| `BLUESKY_HANDLE`, `BLUESKY_PASSWORD` | Announcing new links |

`review/` measures the built site against Simon's design brief. See `review/README.md`.

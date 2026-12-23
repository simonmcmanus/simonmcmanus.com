# Review team

One agent builds, one script measures, and seven specialist agents review. Ask Claude to "run site-review", or let it do so before a pull request is ready.

| Part | Where |
| --- | --- |
| The process, and which reviewers run when | `.claude/skills/site-review/SKILL.md` |
| The seven reviewers | `.claude/agents/` |
| Rules and report format they share | `.claude/skills/review-rules/SKILL.md` |
| Simon's design decisions | `review/brief.md` |
| Pages and speed budgets | `review/config.json` |
| The measuring script | `review/collect.js` |

## Measuring by hand

```
npm run sass && npm run html
npm install --prefix review --no-package-lock
npx --prefix review playwright install chromium   # not needed in Claude's cloud sessions
node review/collect.js
```

Results go to `review/out/`, which is not committed. Start with `summary.md`. Options: `--pages /,/notes/`, `--url <deploy preview>` and `--runs 3` for steadier speed numbers.

## Why it is set up this way

- **One builder.** Several agents editing the same few templates get in each other's way.
- **Measure once.** The script does the repeatable work, so reviewers don't each open a browser, and they argue from the same numbers.
- **Reviewers can't edit.** They have read and search tools only (when a session starts outside this repo, a fallback asks them not to edit instead), and they start without the builder's reasoning.
- **Only the reviewers a change needs.** All seven run for a new page or layout. Most changes need two or three.
- **Models by job.** Performance, progressive enhancement and SEO mostly interpret measurements, so they use Sonnet. Design, UX, accessibility and content need more judgement, so they use whichever model the builder is using.
- **Two rounds at most.** After that the remaining choices are Simon's.

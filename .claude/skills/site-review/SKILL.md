---
name: site-review
description: "Measure the built site once, then have the right specialist reviewers check it. Use before a pull request that changes what visitors get is marked ready, or when Simon asks for a review of the site."
argument-hint: "[reviewers or pages, or a deploy preview URL]"
---

# Site review

You are the builder and the editor. Reviewers find problems, and you decide, fix and report. Simon may have asked for something specific: $ARGUMENTS

## 1. Work out what changed

Diff against `origin/main`. List the changed files and the pages they affect. If shared layout, Sass or scripts changed, review all the pages in `review/config.json`.

## 2. Collect the evidence once

```
npm run sass && npm run html
npm install --prefix review --no-package-lock   # first time only
node review/collect.js --pages /,/notes/
```

Leave out `--pages` for all of them. If the change touches a Netlify function or redirects, use `--url` with the pull request's Netlify deploy preview.

## 3. Fix what the checks already found

Read `review/out/summary.md`. Fix failed checks that this change caused, and collect again. Reviewers cost far more than checks, so don't pay them to find what a script has found.

## 4. Choose the reviewers

If Simon named reviewers, use those. Otherwise start only the ones whose row matches.

| What changed | Reviewers |
| --- | --- |
| A new page, a new layout or a redesign | all seven |
| Styles only | design, accessibility. Add performance for fonts, images or animation |
| Scripts or animation | progressive-enhancement, performance, accessibility |
| Words only | content. Add seo for titles, headings or URLs |
| Templates, metadata, URLs or redirects | seo, accessibility |
| Navigation, lists, search or filters | ux, accessibility, progressive-enhancement |
| Netlify functions or build code | none. Use `/code-review` |

Use `/code-review` as well whenever there is real logic in the change.

## 5. Start them together

Start the chosen `*-reviewer` agents in one message so that they run at the same time. Give each the same short task: what the change is for, the changed files, the pages, and where the diff can be read, saving it to `review/out/change.diff`. If those agent types aren't available, which happens when the session wasn't started in this repo, start a general-purpose agent for each one instead. Use the model from the reviewer's file, and tell it to read `.claude/agents/<name>-reviewer.md` and `.claude/skills/review-rules/SKILL.md` first, follow both, and not edit anything.

Don't include your own opinion of the work, or another reviewer's findings.

## 6. Edit the findings

- Merge findings with the same cause.
- Check every blocker and major finding yourself against the evidence. Drop the ones that don't hold up, and note why.
- When two reviewers disagree, the order is: people can use it, the brief, speed, looks. Look for a fix that satisfies both first.
- If settling it would change a decision in `review/brief.md`, ask Simon.

## 7. Fix, then check again

Fix blockers and majors, and minors that take a moment. Collect again, and rerun only the reviewers who said "fix first". Stop after two rounds. Anything left goes to Simon, not into a third round.

## 8. Report

Put this in the pull request description:

- The summary table from the final evidence.
- One line for each reviewer: the verdict, and what was fixed.
- What was left and why, and which reviewers were not needed.
- Anything nobody could check, such as how an animation feels on a real phone.

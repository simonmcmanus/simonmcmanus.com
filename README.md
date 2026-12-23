# eleventy-sizlate


This repo contains the code that runs https://simonmcmanus.com

## Environment variables

Set these in Netlify. A change only reaches deploys made after it.

- `API_KEY`: needed to post links. The shortcut and the Chrome extension send it.
- `ANTHROPIC_API_KEY`: used by `url-summary` to write link summaries and suggest tags with Claude.
- `CLAUDE_MODEL`: optional. Tries another Claude model for `url-summary`.
- `OPENAI_API_KEY`: used by `cv-ai`.
- `BLUESKY_HANDLE` and `BLUESKY_PASSWORD`: used to post new links to Bluesky.

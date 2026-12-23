# Link poster for Chrome

Posts the page you are reading to the links on simonmcmanus.com, using the existing `add-link` function.

## Install

1. Open `chrome://extensions` and turn on **Developer mode**.
2. Choose **Load unpacked** and pick this folder. Keep the folder where it is, because Chrome runs the extension from it.
3. Open the extension's **Settings** and paste in `API_KEY` from the site's environment variables in Netlify.

Some employers block Developer mode. If yours does, the extension has to come from the Chrome Web Store, where it can be unlisted, and IT may still have to allow it.

## How it works

- The title and summary come from the page's own title and description.
- Suggested tags are ones the site already uses that appear in the page.
- **Ask AI** sends the page's address and text to the site's `url-summary` function, which passes them to Claude. The summary it writes and the tags that fit strongly (`strongTags`) are filled in, and can be edited or undone. Its other tags are offered as suggestions. The function needs your key, the same one as posting, and `ANTHROPIC_API_KEY` in Netlify.
- Otherwise the page stays inside Chrome until you press **Post link**, which sends the address, title, summary, tags, author and image address.
- Posting rebuilds the site, and the site then posts the link to Bluesky.

## The same form without the extension

Some work laptops block extensions. `/post-link/` on the site is this same form, opened by a bookmark button. Its set up steps are at `/post-link/settings/`. Eleventy copies the shared files from here, and `post-link/browser.js` replaces `browser.js`. The bookmark passes only the page's address and title, after a `#` so they never reach the server, and **Ask AI** then has the function fetch the page itself.

## How it should feel

Simon wants it to feel the same as the site, with as many delightful interactions or more. `scene.js` and `style.css` hold them, and they are all optional: they stop when the device asks for less motion, and the form works without them. The font, colours and doodles are copies of the redesigned site's, so update them here if they change there.

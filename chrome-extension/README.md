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
- The page is read inside Chrome. Nothing about it is sent until you press **Post link**, and then only the address, title, summary, tags, author and image address.
- Posting rebuilds the site, and the site then posts the link to Bluesky.

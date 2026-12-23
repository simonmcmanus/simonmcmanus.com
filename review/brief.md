# Design brief

What Simon has decided about the redesign. Reviewers judge against this, not their own taste. Newest decision wins.

## Look

- The "golden hour" direction: warm landscape colours, big friendly type, hand-drawn touches. Modern and slick.
- The home page is a timeline with one dotted line. Each year has its own colours, running from gold in 2026 to a night sky in 2007. A sun travels down the line and becomes a moon.
- Left of the line is a darker shade of that year's colour. Each year's edge has a different curve, and curves bend exactly at the line. Square edges must not meet curves.
- Note extracts sit in hand-drawn ink frames and open the whole note.
- The hand-drawn icons, scenery for each year, hills that shift as you scroll, and the menu sliding back in on scroll up are all wanted. The menu itself has no icons: a pen stroke marks the current page.
- The spread of notes at the top of Notes, the pop-up and the event filters stay.
- Scroll animation is wanted and is part of the character. Reviewers should make it safe, fast and optional, not argue for removing it.

## Content

- Simon is an Engineering Manager, not a Senior Engineering Manager.
- No phone number anywhere.
- Recent activity leads the home page. Engineering principles must not be front and centre.
- Sketch notes are not the main content. They live at `/notes/`, and Simon chooses the ones in the top row.
- The site also has blog, blog post and links pages.
- Link summaries stay on the links page. They need fixing: whole sentences, British spelling, and true to the page they describe.
- 2025 is the year Simon started drawing notes at talks, so the timeline can say so.
- Social links are LinkedIn, GitHub, Bluesky and YouTube only.

## Fix as part of the redesign

Faults on the current site that Simon wants fixed in the new design, not patched separately. Delete each one when it's done.

- The canonical link is misspelled `cannonical` in the layout, so almost no page has one.
- `og:title` is empty on the home and notes pages.
- The sitemap lists old CV pages, the README, build files and over 1,000 tag pages with one item or none.
- Sketch notes have no text version, and their links have no name.
- The LinkedIn link in the footer has no readable name, and other social links are named after the page.
- Animations ignore the reduced motion setting.

## Still open

- Which style of social links to use. The signpost is the current default.
- The final icon set.

When the design settles, save approved screenshots in `review/reference/`, named like the ones in `review/out/shots/`, so the design reviewer can compare against them.

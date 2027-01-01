# Design brief

What Simon has decided about the redesign. Reviewers judge against this, not their own taste. Newest decision wins.

## Look

- The "golden hour" direction: warm landscape colours, big friendly type, hand-drawn touches. Modern and slick.
- The home page is a timeline with one dotted line. Each year has its own colours, running from gold in 2026 to a night sky in 2007. A sun travels down the line and becomes a moon.
- Left of the line is a darker shade of that year's colour. Each year's edge has a different curve, and curves bend exactly at the line. Square edges must not meet curves. The home page’s first curve must join the dark green opening seamlessly on phones as well as desktop.
- Note extracts sit in hand-drawn ink frames and open the whole note. Nothing may cover the drawing. The talk and speaker sit under the frame, on phones too.
- A note opens on its own page, with no pop-up (Simon's choice, 2026-12-23).
- The hand-drawn icons, scenery for each year, hills that shift as you scroll, and the menu sliding back in on scroll up are all wanted. The menu itself has no icons: a pen stroke marks the current page.
- The spread of notes at the top of Notes, how they pop up and the event filters stay.
- The fan of notes stands behind the horizon, bottoms hidden by a wavy hill and never a straight cut, and sinks behind it on scroll. Drawings never overlap: the sun tucks away as it reaches an icon.
- Full notes sit in an ink frame with clear white padding, and fade out at the bottom above a full width "Whole note" button.
- Tag pages show notes in the same frames as the Notes page, not in the cards used for links (Simon, 2026-12-24). They come first in their month.
- The first page of a visit opens with a sunrise: stars fade, hills roll in, the sun comes up. Later pages in the same visit use the page transitions instead.
- The sky in the header follows the visitor's clock: dawn, day, dusk, and night with stars, using Britain's hours for each month and never asking where they are. At night the opening runs the other way, the sun going down and the stars coming out. A page left open changes slowly as the hour does. Every page keeps its own colours by day, and a dark version of them by night.
- No pause button: Simon asked for it to go (2026-12-23). The reduced motion setting on the device is what stops movement, and it must stop all of it. Don't ask for the button back.
- Pages change with a staged move, never a plain fade. The body of the old page fades at once. Its header lifts behind the menu like theatre curtains: the sky first, then a curtain in the colour of each line of hills, the furthest going fastest. No gaps show between them, and only the last one reveals the new page. The menu is a panel of its own with a wavy edge: it stays still on top while its colour fades to the new page's. The new page is already in place behind and doesn't move. Left from far down a page, the body fades and the menu slides in. At rest the panel can't be seen. Each colour passes a spot once, with no more than four lines of hills, so that nothing flashes. Without scripts the page simply fades.
- The stage lights on Talks come on, one after the other, only when the page has finished arriving.
- A device that can't keep up while scrolling goes without the entrances (words, notes, links and chat bubbles sliding in, pictures wiping in, the pen drawing each frame), and keeps the sun, the icons and the scenery (Simon's choice, 2026-12-24). It is judged by how it scrolls. Every other device keeps everything.
- Scroll animation is wanted and is part of the character. Reviewers should make it safe, fast and optional, not argue for removing it.

## Content

- Simon is an Engineering Manager, not a Senior Engineering Manager.
- The home page intro calls him an engineering leader, not his job title, and the site his playground.
- No phone number anywhere.
- Recent activity leads the home page. Engineering principles must not be front and centre.
- Sketch notes are not the main content. They live at `/notes/`, and Simon chooses the ones in the top row, and the extracts on the home page, at `/pick-notes/`.
- The site also has blog, blog post, links, talks and about pages, a page for each sketch note with its words typed out, a page for each year of links, and a page for each tag.
- Link summaries stay on the links page. They need fixing: whole sentences, British spelling, and true to the page they describe.
- Notes can be searched by the words in the drawings, the talk, the speaker or the event. A result quotes the matching line and opens the note at that part. The search waits behind a magnifying glass beside the title and opens in that row, so it never pushes the notes down (Simon, 2026-12-24). (The rule against search is for Links.)
- Notes, links, posts and talks on the same topic lead to each other, so that people keep exploring (Simon's ask, 2026-12-24). Notes and posts end with "More on" their topic, and ten topics have a fuller tag page with all four kinds on it. The list of topics is at the bottom of Links, above the pile, never at the top.
- 2025 is the year Simon started drawing notes at talks, so the timeline can say so.
- Links are grouped by month. No search or tag row at the top: tags sit on each link. The whole pile, with a stack for each year, goes at the bottom.
- Each talk has one still cover, and plays in place.
- The questions on About read as a chat.
- Social links are LinkedIn, GitHub, Bluesky and YouTube only.
- The notes in the header of the Notes page are long enough that their bottoms never show above the hills, even when raised.
- The Notes page is titled "Conference notes".
- Headers stay small, so that the real content starts on the first screen or close to it, but never look squashed. Notes, Blog and Talks have a little more room than the other pages.
- Choosing an event on Notes is a staged move: the new event rolls over the old one with a curved edge. Never a fade.
- In blog posts, each item of a list reacts once as the sun draws level with it: its bullet hops, fills in and throws sparks.
- A video never sits bare on the page. It shows one still cover in the hand-drawn paper frame, and the player only loads when someone presses play. A talk with a video shows it on the home timeline too.
- A post about something with screens shows a few of them under its title on the home page, not just the title (24 Dec 2026). They come from `shots` in the post, and each plays while it is in view. A picture of the app always shows its map as well as its panel.
- App screens in a post are fanned like the notes, with their feet behind a hill. Each shows a whole panel from its title down, never mostly map (two by two on phones). Pressing one pops it out as a phone and plays its film (24 Dec 2026). With reduced motion it pops out without moving, and the reader starts the film.
- On a phone the menu spreads across the full width of the page.
- When the words in a header name another part of the site, they link to it.
- A title that runs over two lines has room for its underline: the line sits close under its own words, clear of the next ones.
- The picture shown when a page is shared has the title on the left, the drawing, doodle or photo of Simon on the right, and that page's or year's colours with hills along the bottom (Simon likes them, 2026-12-24).
- The main pages have a doodle in the header. On Links it is the chain.

## How it is built

- Sizlate stays as the templating.
- Pages are complete HTML first, and search engines matter: every page has its own title, description and canonical link.
- `_data/years.json`, `events.json`, `extracts.json`, `topNotes.json` and `noteDetails.json` hold what Simon chooses: colours, words, home page extracts and the top row of notes. What Simon saves at `/pick-notes/` replaces the last two.

## Still open

- Which style of social links to use. The signpost is the current default.
- The final icon set.

When the design settles, save approved screenshots in `review/reference/`, named like the ones in `review/out/shots/`, so the design reviewer can compare against them.

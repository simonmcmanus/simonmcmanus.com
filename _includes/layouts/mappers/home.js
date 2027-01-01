const { allLinks, allNotes, count, dayOf, describePost, events, noteById } = require('../../../lib/catalogue')
const { cardFor } = require('../../../lib/cards')
const { doodle, extractCard, jsonLd, letters, turn, videoCard, videoIn, wave } = require('./shared')

const KIND = { note: 'Sketch notes', link: 'Link', post: 'Post', talk: 'Talk' }
const NUMBERS = 'No One Two Three Four Five Six Seven Eight Nine Ten Eleven Twelve'.split(' ')

// Screens from a post's app stand a little crooked, like things laid on a table.
const SHOT_TILT = [-2.5, 1.5, -1, 2, -1.5]

const lastPart = (url) => url.split('/').filter(Boolean).pop()

// What happened in a year: the talks drawn, the newest links and the posts that _data/years.json picks out.
function entriesFor(year, data) {
    const drawn = events.filter((event) => event.date.startsWith(year.year)).map((event) => {
        const total = allNotes.filter((note) => note.event === event).length
        return {
            kind: 'note', date: event.date, when: event.full || event.when, url: `/notes/#${event.key}`,
            title: `${NUMBERS[total] || total} sketch note${total === 1 ? '' : 's'} from ${event.name}`,
            note: event.people, extracts: data.extracts[event.key] || [],
        }
    })
    const links = allLinks.filter((link) => link.date.startsWith(year.year)).slice(0, year.links || 0)
        .map((link) => ({ kind: 'link', date: link.date, title: link.title, note: link.host, url: link.url }))
    const chosen = year.posts || {}
    const posts = data.collections.blog.map((item) => ({ ...describePost(item), item }))
        .filter((post) => post.date.startsWith(year.year) && (!year.posts || chosen[lastPart(post.url)]))
        .map((post) => ({ kind: post.tags.includes('talks') ? 'talk' : 'post', date: post.date, title: post.title, note: chosen[lastPart(post.url)] || post.summary, url: post.url, video: videoIn(post.item.templateContent), shots: post.item.data.shots, screenshot: post.item.data.homeScreenshot }))
    return [...drawn, ...links, ...posts].sort((a, b) => (a.date < b.date ? 1 : -1))
}

const entry = (item, picture) => ({
    className: item.extracts ? 'has-extracts' : false,
    selectors: {
        '.entry-icon': { 'data-icon': item.kind, selectors: { img: { src: doodle(item.kind) } } },
        '.entry-meta': { innerText: `${item.when || dayOf(item.date)} · ${KIND[item.kind]}` },
        '.entry-link': { href: item.url, innerText: item.title },
        '.entry-note': item.note ? { innerText: item.note } : false,
        '.extracts': item.extracts && item.extracts.length ? {
            className: item.extracts.some((extract) => extract.big) ? 'has-big' : [3, 5, 6].includes(item.extracts.length) ? 'in-threes' : false,
            selectors: { '.extract': item.extracts.map((extract, i) => extractCard(extract, noteById.get(extract.note), i)) },
        } : false,
        '.entry-shots': item.shots ? { href: item.url, selectors: { '.entry-shot': item.shots.map((shot, i) => ({ 'data-film': shot.film, style: `--tilt: ${turn(SHOT_TILT, i)}deg`, selectors: { img: { src: shot.src, alt: shot.alt } } })) } } : false,
        '.entry-screenshot': item.screenshot ? { href: item.url, 'aria-label': `Read ${item.title}`, selectors: { img: item.screenshot } } : false,
        '.entry-video': item.video ? { innerHTML: videoCard(item.video) } : false,
        '.entry-picture': picture ? {} : false,
    },
})

function home(data) {
    const years = data.years.filter((year) => year.note).map((year) => ({ ...year, entries: entriesFor(year, data) })).filter((year) => year.entries.length)
    const last = years.length - 1
    return {
        '.opening .wave': wave(6, years[0].theme),
        '.bands .band': years.map((year, i) => ({
            className: `theme-${year.theme}`,
            'data-scenery': year.year,
            selectors: {
                '.letters span': letters(year.year),
                '.year': year.year,
                '.band-note': { innerText: year.note },
                '.band-art': { 'data-icon': year.art, 'data-motion': year.motion, selectors: { img: { src: doodle(year.art) } } },
                '.entry': year.entries.map((item, j) => entry(item, year.picture && j === year.entries.length - 1)),
                '.all-posts': i === last ? { selectors: { a: { innerText: `Read all ${count(data.collections.blog.length, 'post')}` } } } : false,
                // After the last year, a curve in the page itself hangs down over the garden photo.
                '.wave': i === last ? false : wave(i, years[i + 1].theme),
            },
        })),
    }
}

const homeHead = ({ page }) => ({
    ...cardFor(page.url, {
        theme: 'home',
        heading: 'Keep it simple, Simon.',
        above: 'Simon McManus',
        below: 'Notes, posts, talks and links since 2007',
        person: 'sun',
        alt: 'Keep it simple, Simon. Simon McManus in a cap and sunglasses',
    }),
    structuredData: jsonLd({
        '@type': 'Person',
        name: 'Simon McManus',
        jobTitle: 'Engineering Manager',
        url: 'https://simonmcmanus.com/',
        image: 'https://simonmcmanus.com/simon-mcmanus.jpg',
        address: { '@type': 'PostalAddress', addressLocality: 'Loughton', addressCountry: 'GB' },
        sameAs: ['https://www.linkedin.com/in/simonmmcmanus/', 'https://github.com/simonmcmanus', 'https://bsky.app/profile/simonmcmanus.com', 'https://www.youtube.com/user/simonmcmanus'],
    }),
})

module.exports = { home, homeHead }

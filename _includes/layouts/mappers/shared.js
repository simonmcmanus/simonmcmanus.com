// Selectors for the pieces that more than one page uses.
const { LEFT, RIGHT, WIDE_FRAMES, TALL_FRAMES } = require('./drawings')
const videos = require('../../../_data/videos.json')
const { hasPage, isMe, labelOf, byMonth } = require('../../../lib/catalogue')

const turn = (list, i) => list[i % list.length]
const doodle = (name) => `/icons/doodles/${name}.webp`

// The curve under a band, filled with the colours of the band that follows it.
const wave = (i, next) => ({
    className: `next-${next}`,
    selectors: {
        '.wave-shade path': { d: turn(LEFT, i) },
        '.wave-fill path': { d: turn(RIGHT, i) },
    },
})

const letters = (word) => [...word].map((letter, i) => ({ selectors: { i: { innerText: letter, style: `--i: ${i}` } } }))

const TILT = [-0.9, 0.7, 0.5, -0.6]

const extractCard = (extract, note, i) => ({
    className: extract.big ? 'is-big' : false,
    style: `--i: ${i}; --tilt: ${turn(TILT, i)}deg; --pen: ${extract.ink}`,
    selectors: {
        '.note-tile-link': { href: note.url },
        '.note-picture': {
            src: `/notes/extracts/${extract.image}.webp`,
            alt: `“${extract.words}”`,
            width: extract.width,
            height: extract.height,
        },
        '.pen-a': { d: turn(WIDE_FRAMES, i) },
        '.pen-b': { d: turn(WIDE_FRAMES, i + 1) },
        '.note-title': { innerText: note.title },
        '.note-speaker': { innerText: note.speaker },
    },
})

// Finds the video in a post, from YouTube or this site, if _data/videos.json has a cover for it.
const EMBED = /<iframe\b[^>]*youtube(?:-nocookie)?\.com\/embed\/([\w-]+)[^>]*><\/iframe>|<video\b[^>]*>[\s\S]*?<\/video>/
const videoIn = (html) => {
    const [embed = '', youtube] = EMBED.exec(html) || []
    const [, file] = /\bsrc="([^"]+)"/.exec(embed) || []
    const key = youtube || file
    return videos[key] && { ...videos[key], youtube, file }
}
const videoCard = ({ youtube, file, title, cover, width, height, ink, tilt }) => `<a class="recording video-card" style="--pen: ${ink}; --tilt: ${tilt}deg" href="${youtube ? `https://www.youtube.com/watch?v=${youtube}` : file}"${youtube ? ` data-youtube="${youtube}"` : ''} data-title="${title}">`
    + `<span class="cover"><img src="${cover}" alt="Play the video: ${title}" width="${width}" height="${height}" loading="lazy"><svg class="play" aria-hidden="true" viewBox="0 0 30 34"><path d="M4 3L27 17L4 31Z"></path></svg></span>`
    + `<svg class="pen" aria-hidden="true" viewBox="0 0 320 200" preserveAspectRatio="none"><path class="pen-a" d="${WIDE_FRAMES[tilt > 0 ? 2 : 0]}"></path><path class="pen-b" d="${WIDE_FRAMES[1]}"></path></svg></a>`
const frameVideos = (html) => html.replace(new RegExp(EMBED, 'g'), (embed) => {
    const video = videoIn(embed)
    return video ? videoCard(video) : embed
})

const TILE_TILT = [-1.1, 0.8, -0.5, 1.2, -0.7, 0.6]
const PENS = ['#43307f', '#d81e58', '#3c7d3e', '#c9611c', '#4b4cc4', '#d63bb4']

const noteTile = (note, i) => ({
    style: `--i: ${i % 3}; --tilt: ${turn(TILE_TILT, i)}deg; --pen: ${turn(PENS, i)}`,
    selectors: {
        '.note-tile-link': { href: note.url },
        '.note-picture': { src: note.cover, srcset: `${note.smallCover} 210w, ${note.cover} 420w` },
        '.pen-a': { d: turn(TALL_FRAMES, i) },
        '.pen-b': { d: turn(TALL_FRAMES, i + 1) },
        '.note-title': { innerText: note.title },
        '.note-speaker': { innerText: note.speaker },
    },
})

const tagLink = (tag, current) => ({
    href: hasPage(tag) ? `/tags/${tag}/` : null,
    innerText: labelOf(tag),
    'aria-current': tag === current ? 'page' : null,
})

const MAX_TAGS = 3

function savedCard(item, i, subject) {
    const mine = item.type === 'post'
    const tags = [subject, ...item.tags.filter((tag) => tag !== subject && !isMe(tag))].filter(Boolean).slice(0, MAX_TAGS)
    return {
        className: mine ? 'is-mine' : false,
        style: `--i: ${i}`,
        selectors: {
            '.site-icon': item.icon || mine
                ? { selectors: { img: { src: mine ? doodle('post') : item.icon }, span: false } }
                : { className: 'is-letter', selectors: { img: false, span: { innerText: (item.host[0] || '?').toUpperCase() } } },
            '.saved-host': { innerText: mine ? 'A post I wrote' : item.host },
            '.saved-link': { href: item.url, innerText: item.title },
            '.saved-summary': item.summary ? { innerText: item.summary } : false,
            '.saved-tags': tags.length ? { selectors: { li: tags.map((tag) => ({ selectors: { a: tagLink(tag, subject) } })) } } : false,
        },
    }
}

const savedMonths = (items, subject) => byMonth(items).map((month) => ({
    selectors: {
        '.month': { innerText: month.label },
        '.saved': month.items.map((item, i) => savedCard(item, i, subject)),
    },
}))

const jsonLd = (data) => JSON.stringify({ '@context': 'https://schema.org', ...data }).replace(/</g, '\\u003c')

module.exports = { doodle, extractCard, frameVideos, jsonLd, letters, noteTile, savedCard, savedMonths, tagLink, turn, videoCard, videoIn, wave }

// Everything the pages list: links, sketch notes and posts, tidied once and shared.
const fs = require('fs')
const path = require('path')
const urlSafe = require('./url-safe')
const topical = require('./topics')
const links = require('../_data/links.json')
const uploadedNotes = require('../_data/notes.json')
const linkText = require('../_data/linkText.json')
const noteDetails = require('../_data/noteDetails.json')
const events = require('../_data/events.json')
const subjects = require('../_data/subjects.json')

const MONTHS = 'January February March April May June July August September October November December'.split(' ')
const TRACKING = /^(utm_.*|gclid|gclsrc|fbclid|twclid|hss_channel)$/
const iconFolder = path.join(__dirname, '../static/icons/sites')
const siteIcons = new Set(fs.readdirSync(iconFolder).map((file) => file.replace(/\.webp$/, '')))

const monthOf = (date) => `${MONTHS[Number(date.slice(5, 7)) - 1]} ${date.slice(0, 4)}`
const dayOf = (date) => `${Number(date.slice(8, 10))} ${monthOf(date)}`
const count = (n, word) => `${n.toLocaleString('en-GB')} ${word}${n === 1 ? '' : 's'}`
const capital = (text) => text.charAt(0).toUpperCase() + text.slice(1)
const newestFirst = (a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0)

function cleanUrl(address) {
    try {
        const url = new URL(address)
        const tracked = [...url.searchParams.keys()].filter((key) => TRACKING.test(key))
        if (!tracked.length) return address
        tracked.forEach((key) => url.searchParams.delete(key))
        return url.href
    } catch (error) {
        return address
    }
}

// Other spellings of a tag, listed under "also" in subjects.json, count as the tag itself.
const spellings = new Map(Object.entries(subjects).flatMap(([tag, { also = [] }]) => also.map((other) => [other, tag])))
const tagsOf = (list) => [...new Set((list || []).filter(Boolean).map((tag) => urlSafe(String(tag))).filter(Boolean).map((tag) => spellings.get(tag) || tag))]
const topicOf = (tag) => topical.byKey.get(tag)
const labelOf = (tag) => (topicOf(tag) ? topical.inSentence(topicOf(tag).name) : (subjects[tag] && subjects[tag].label) || tag.replace(/-/g, ' '))
const nameOf = (tag) => (topicOf(tag) || subjects[tag] || {}).name || capital(labelOf(tag))
const aboutOf = (tag) => (topicOf(tag) || subjects[tag] || {}).about || ''

// Corrected titles and summaries, for the ones saved with a cut-off or wrong description.
const corrected = new Map(linkText.map((entry) => [entry.url, entry]))

const allLinks = links.filter((link) => link.title && link.url && link.url.trim()).map((link) => {
    const saved = link.url.trim()
    const better = corrected.get(saved) || {}
    const url = cleanUrl(saved)
    const host = (url.split('/')[2] || '').replace(/^www\./, '')
    const icon = host.replace(/:/g, '_')
    return {
        type: 'link',
        date: link.created.slice(0, 10),
        title: better.title || link.title.split('\n')[0].trim(),
        summary: better.summary !== undefined ? better.summary : (link.summary || '').trim(),
        url,
        host,
        icon: siteIcons.has(icon) ? `/icons/sites/${icon}.webp` : '',
        tags: tagsOf(Array.isArray(link.tags) ? link.tags : (link.tags || '').split(',')),
    }
}).map((link) => ({ ...link, topics: topical.topicsOfLink(link.url, link.tags) })).sort(newestFirst)

// A note is an image folder on the live site. noteDetails.json has what the upload form can't
// store: the event, a tidy title and the words on the drawing. A new upload still shows without it.
const folderOf = (note) => note.images.original.split('/').slice(-2)[0]
const slugOf = (title) => title.toLowerCase().replace(/\(.*?\)/g, '').replace(/[’']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const described = new Set(noteDetails.map((note) => note.id))
const uploads = new Map(uploadedNotes.map((note) => [folderOf(note), note]))
const extraNotes = uploadedNotes.filter((note) => !described.has(folderOf(note))).map((note) => ({
    id: folderOf(note), slug: slugOf(note.title), title: note.title, speaker: note.speaker || '', words: [],
})).reverse()
const eventByKey = new Map(events.map((event) => [event.key, event]))

const image = (id, options) => `/.netlify/images?url=/note/${id}/original.jpg&${options}&fm=webp`

const allNotes = [...extraNotes, ...noteDetails.filter((note) => !note.duplicate)].map((note) => {
    const event = eventByKey.get(note.event)
    const upload = uploads.get(note.id)
    const topics = topical.topicsOfNote(note.slug)
    return {
        ...note,
        type: 'note',
        words: (note.words || []).map(([heading, ...lines]) => ({ heading, lines, id: heading ? slugOf(heading) : null })),
        text: (note.words || []).flat().join(' '),
        summary: '',
        tags: topics,
        topics,
        event,
        url: `/notes/${note.slug}/`,
        by: [note.speaker, event && event.name].filter(Boolean).join(', '),
        date: event ? event.date : upload ? upload.created.slice(0, 10) : '',
        original: `/note/${note.id}/original.jpg`,
        full: image(note.id, 'w=1000'),
        medium: image(note.id, 'w=640'),
        cover: image(note.id, 'w=420&h=560&fit=cover&position=top'),
        smallCover: image(note.id, 'w=210&h=280&fit=cover&position=top'),
        // For the fan at the top of Notes, which hides the rest of each drawing behind the hills
        tallCover: image(note.id, 'w=420&h=840&fit=cover&position=top'),
        smallTallCover: image(note.id, 'w=260&h=520&fit=cover&position=top'),
        strip: image(note.id, 'w=640&h=300&fit=cover&position=top'),
        // For the picture shown when the page is shared: see cards.js
        share: `/.netlify/images?url=/note/${note.id}/original.jpg&w=720&h=1148&fit=cover&position=top&fm=jpg`,
    }
})
const noteById = new Map(allNotes.map((note) => [note.id, note]))

// The first sentences of a post, for the pages and search results that need a description.
function opening(html, limit = 155) {
    const text = html.replace(/<(style|script|pre)[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ')
        .replace(/&#(x?)([\da-f]+);/gi, (_, hex, code) => String.fromCodePoint(parseInt(code, hex ? 16 : 10)))
        .replace(/&nbsp;|\u00a0/g, ' ').replace(/'|&apos;|&rsquo;/g, '’').replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
        .replace(/\s+([.,!?])/g, '$1').replace(/\s+/g, ' ').replace(/\s*:?\s*Filed under .*$/i, '').trim()
    if (text.length <= limit) return text
    const cut = text.slice(0, limit)
    const sentence = cut.match(/^.{60,}[.!?](?=\s)/)
    return sentence ? sentence[0] : `${cut.slice(0, cut.lastIndexOf(' ')).replace(/[,;:.\s-]+$/, '')}…`
}

const HIDDEN_POST_TAGS = new Set(['post', 'posts', 'null'])

const describePost = (item) => {
    const tags = tagsOf(item.data.tags).filter((tag) => !HIDDEN_POST_TAGS.has(tag))
    return {
        type: tags.includes('talks') ? 'talk' : 'post',
        date: item.date.toISOString().slice(0, 10),
        title: item.data.title,
        summary: item.data.summary || '',
        url: item.url,
        tags,
        topics: topical.topicsOfPost(decodeURI(item.url).split('/').filter(Boolean).pop(), tags),
    }
}

const allTalks = topical.talks.map((talk) => ({ ...talk, type: 'talk', topics: talk.tags }))

// Subjects with more than one thing in them. Known once subjectPages has run, before any page is drawn.
const busy = new Set()
const hasPage = (tag) => busy.has(tag)

function subjectPages(posts) {
    const pages = new Map()
    const all = [...allLinks, ...allNotes, ...posts, ...allTalks].filter((item) => item.date).sort(newestFirst)
    // A topic's page goes by item.topics alone, because topics.json can keep a thing off it whatever its tags say.
    const placesOf = (item) => new Set([...item.tags.filter((tag) => !topicOf(tag) && !isMe(tag)), ...item.topics])
    all.forEach((item) => placesOf(item).forEach((tag) => {
        if (!pages.has(tag)) pages.set(tag, { tag, items: [] })
        pages.get(tag).items.push(item)
    }))
    busy.clear()
    pages.forEach((page) => { if (page.items.length > 1) busy.add(page.tag) })
    const sized = (tag) => ({ tag, total: pages.get(tag).items.length })
    pages.forEach((page) => {
        // A topic leads to the other topics. A narrower subject leads to its topics, then to its neighbours.
        page.isTopic = Boolean(topicOf(page.tag))
        const shared = new Map()
        page.items.forEach((item) => item.tags.forEach((tag) => {
            if (tag !== page.tag && !isMe(tag) && pages.has(tag) && pages.get(tag).items.length > 1) shared.set(tag, (shared.get(tag) || 0) + 1)
        }))
        const wider = page.isTopic ? topical.topics.map((topic) => topic.key) : topical.topicsOfTags([page.tag])
        const beside = page.isTopic ? [] : [...shared].sort((a, b) => b[1] - a[1] || pages.get(b[0]).items.length - pages.get(a[0]).items.length).map(([tag]) => tag)
        page.near = [...new Set([...wider, ...beside])].filter((tag) => tag !== page.tag).slice(0, 10).map(sized)
        // A subject with only a few things on it is thin for a search engine, but its address keeps working.
        page.indexed = page.items.length > 4
    })
    catalogue.all = all
    catalogue.alike = topical.likeness(all)
    catalogue.topics = topical.topics.map((topic) => sized(topic.key))
    return [...pages.values()]
}

// Filled in by subjectPages, before any page is drawn.
const catalogue = { all: [], topics: [], alike: () => 0 }

const RELATED = 3
const TOO_BROAD = new Set(['web', 'blog', 'javascript', 'talks', 'trainline', 'development', 'bt', 'php', 'osmosoft'])
const yearsApart = (a, b) => Math.abs(a.date.slice(0, 4) - b.date.slice(0, 4))

// A few things on the same subject as a note or a post, to read next. Something Simon drew, wrote
// or said comes first where there is one, then links.
function relatedTo(url) {
    const item = catalogue.all.find((other) => other.url === url)
    if (!item) return null
    const on = (tag) => catalogue.all.filter((other) => other !== item && other.title !== item.title && (other.topics.includes(tag) || (!item.topics.length && !topicOf(tag) && other.tags.includes(tag) && yearsApart(item, other) < 8)))
    // Old posts are on none of the topics, so they go by their narrowest tag, and stay among things from around then.
    const tag = item.topics[0] || item.tags.filter((other) => !TOO_BROAD.has(other) && !isMe(other))
        .map((other) => [other, on(other).length]).filter(([, size]) => size >= RELATED).sort((a, b) => a[1] - b[1]).map(([other]) => other)[0]
    if (!tag) return null
    const alsoShared = (other) => item.topics.filter((topic) => other.topics.includes(topic)).length
    const score = (other) => catalogue.alike(item, other) + alsoShared(other) * 0.05 - yearsApart(item, other) * 0.006 - (other.type === 'link' && !other.summary ? 0.1 : 0)
    const ranked = on(tag).map((other) => [other, score(other)]).sort((a, b) => b[1] - a[1]).map(([other]) => other)
        .filter((other, i, list) => list.findIndex(({ title }) => title === other.title) === i)
    // The other notes have a place of their own on a note's page.
    const kinds = item.type === 'note' ? [['post', 'talk']] : [['note'], ['post', 'talk']]
    const mine = kinds.map((kind) => ranked.find((other) => kind.includes(other.type))).filter(Boolean)
    const rest = ranked.filter((other) => !mine.includes(other) && (item.type !== 'note' || other.type !== 'note'))
    const items = [...mine, ...rest.filter((other) => other.type === 'link'), ...rest.filter((other) => other.type !== 'link')].slice(0, RELATED)
    return items.length ? { tag, items, others: item.topics.filter((topic) => topic !== tag) } : null
}

const allTopics = () => catalogue.topics

const isMe = (tag) => /mcmanus/.test(tag)

// [{ year, items }], newest year first
function byYear(items) {
    const years = []
    items.forEach((item) => {
        const year = item.date.slice(0, 4)
        if (!years.length || years[years.length - 1].year !== year) years.push({ year, items: [] })
        years[years.length - 1].items.push(item)
    })
    return years
}

function byMonth(items) {
    const months = []
    items.forEach((item) => {
        const label = monthOf(item.date)
        if (!months.length || months[months.length - 1].label !== label) months.push({ label, items: [] })
        months[months.length - 1].items.push(item)
    })
    return months
}

module.exports = {
    aboutOf, allLinks, allNotes, allTopics, byMonth, byYear, count, dayOf, describePost, events, hasPage, isMe, labelOf, monthOf, nameOf, noteById, opening, relatedTo, spellings, subjectPages,
}

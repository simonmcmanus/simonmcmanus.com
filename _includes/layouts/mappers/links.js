const { aboutOf, allLinks, allTopics, byYear, count, labelOf, nameOf } = require('../../../lib/catalogue')
const { cardFor } = require('../../../lib/cards')
const { doodle, letters, savedMonths, wave } = require('./shared')

const SHOWN = 4
const TALLEST = 16
const PAPER = ['', '', 'is-year', '', '', 'is-yellow', '', 'is-green']

const themeOf = (years, year) => {
    const style = years.find((other) => other.year === year)
    // Posts go back further than links do.
    return style && Number(year) >= 2017 ? { ...style, art: style.linksArt || style.art } : { theme: 'night', art: 'phone', motion: 'wobble' }
}

const inWords = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}` : list[0])
const tally = (items) => {
    const parts = ['note', 'talk', 'post', 'link'].map((type) => [items.filter((item) => item.type === type).length, type])
        .filter(([total]) => total).map(([total, type]) => count(total, type))
    return inWords(parts)
}

const SCENERY = { 2027: 2027, 2026: 2026, 2019: 2019, 2018: 2016, 2017: 2007 }

function bandsFor(groups, data, { after, subject, shown = Infinity }) {
    const styles = groups.map((group) => themeOf(data.years, group.year))
    return groups.map((group, i) => {
        const { theme, art, motion, linksNote } = styles[i]
        const rest = group.items.length - shown
        return {
            id: `y${group.year}`,
            className: `theme-${theme}`,
            'data-scenery': SCENERY[group.year] || null,
            selectors: {
                '.letters span': letters(group.year),
                '.year': group.year,
                '.band-note': { innerText: `${tally(group.items)}.${linksNote && !subject ? ` ${linksNote}` : ''}` },
                '.band-art': { 'data-icon': art, 'data-motion': motion, selectors: { img: { src: doodle(art) } } },
                '.entry': savedMonths(group.items.slice(0, shown), subject),
                '.more-links': rest > 0 ? { selectors: { a: { href: `/links/${group.year}/`, innerText: `All ${count(group.items.length, 'link')} from ${group.year}` } } } : false,
                '.wave': wave(i, styles[i + 1] ? styles[i + 1].theme : after),
            },
        }
    })
}

// The last hill of the hero is the first year's colour.
const openingColour = (data, year) => ({ '.hero, .timeline': { className: `first-${themeOf(data.years, year).theme}` } })

const pile = (years, data, here) => {
    const tallest = Math.max(...years.map((year) => year.items.length))
    return {
        '.stacks li': years.map(({ year, items }, i) => ({
            style: `--i: ${i}`,
            className: `theme-${themeOf(data.years, year).theme}`,
            selectors: {
                a: { href: here ? `#y${year}` : `/links/${year}/` },
                b: { innerText: String(items.length) },
                '.stack-year': year,
                '.stack i': Array.from({ length: Math.max(1, Math.round((items.length / tallest) * TALLEST)) }, (_, j) => ({
                    className: PAPER[j % PAPER.length] || null, style: `--j: ${j}`,
                })),
            },
        })),
    }
}

function links(data) {
    const years = byYear(allLinks)
    return {
        ...openingColour(data, years[0].year),
        '.hero-about': false,
        '.hero-count': { innerText: `${count(allLinks.length, 'link')} since 2017, newest first.` },
        '.hero-back': false,
        '.bands .band': bandsFor(years, data, { after: 'pile', shown: SHOWN }),
        '.near': near('By topic', allTopics()),
        ...pile(years, data, true),
    }
}

function linkYear(data) {
    return {
        h1: { innerText: `Links from ${data.linkYear.year}` },
        ...openingColour(data, data.linkYear.year),
        '.hero-doodle': false,
        '.hero-about': false,
        '.hero-count': { innerText: `${count(data.linkYear.items.length, 'link')}, newest first.` },
        '.bands .band': bandsFor([data.linkYear], data, { after: 'pile' }),
        '.near': false,
        '.pile p': { innerText: 'A stack for each year. Pick one to open it.' },
        ...pile(data.collections.linkYears, data, false),
    }
}

const near = (title, list, name = nameOf) => (list.length ? {
    selectors: {
        h2: { innerText: title },
        li: list.map(({ tag, total }) => ({ selectors: { a: { href: `/tags/${tag}/` }, '.near-name': { innerText: name(tag) }, '.near-total': String(total) } })),
    },
} : false)

const linksHead = ({ page }) => cardFor(page.url, {
    theme: 'links',
    heading: 'Links worth keeping',
    above: 'By year and subject',
    below: 'Saved by Simon McManus',
    icon: 'link',
    alt: 'Links worth keeping, saved by Simon McManus, with a drawing of a chain',
})

const linkYearHead = ({ linkYear: { year, items } }) => ({
    title: `Links from ${year}`,
    description: `The ${count(items.length, 'link')} Simon McManus saved in ${year}, grouped by month, many with a short summary.`,
})

function subject(data) {
    const { tag, items, isTopic } = data.subject
    return {
        h1: { innerText: nameOf(tag) },
        ...openingColour(data, items[0].date.slice(0, 4)),
        '.hero-doodle': false,
        '.hero-about': aboutOf(tag) ? { innerText: aboutOf(tag) } : false,
        '.hero-count': { innerText: `${tally(items)}.` },
        '.bands .band': bandsFor(byYear(items), data, { after: 'pile', subject: tag }),
        '.pile': false,
        '.near': isTopic ? near('More topics', data.subject.near) : near('Often saved with it', data.subject.near, labelOf),
    }
}

const bySimon = (items) => {
    const kinds = new Set(items.map((item) => item.type))
    const verbs = { note: 'drawn', talk: 'given', post: 'written', link: 'saved' }
    return `${inWords(Object.keys(verbs).filter((type) => kinds.has(type)).map((type) => verbs[type]))} by`
}

// A topic shares with its newest notes in a fan. The other tags have no picture of their own.
const topicCard = (tag, items) => {
    const drawings = items.filter((item) => item.type === 'note').slice(0, 3)
    return cardFor(`/tags/${tag}/`, {
        theme: 'links',
        heading: nameOf(tag),
        above: tally(items),
        below: 'Simon McManus',
        ...(drawings.length ? { notes: drawings.map((note) => note.share), pen: '#7a2d45' } : { icon: 'link' }),
        alt: `${nameOf(tag)}: ${tally(items)}, with a drawing of ${drawings.length ? 'notes from tech conferences' : 'a chain'}`,
    })
}

const subjectHead = ({ subject: { tag, items, indexed, isTopic } }) => ({
    ...(isTopic ? topicCard(tag, items) : {}),
    title: `${nameOf(tag)}: ${tally(items)}`,
    description: `${aboutOf(tag) ? `${aboutOf(tag)} ` : ''}${tally(items)} about ${labelOf(tag)}, ${bySimon(items)} Simon McManus${items.length > 1 ? ', newest first' : ''}.`,
    hidden: !indexed,
    // The frames around notes tip towards the pointer.
    scripts: items.some((item) => item.type === 'note') ? ['timeline', 'notes'] : ['timeline'],
})

module.exports = { links, linksHead, linkYear, linkYearHead, subject, subjectHead }

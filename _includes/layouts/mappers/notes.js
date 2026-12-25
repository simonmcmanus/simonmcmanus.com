const { allNotes, count, dayOf, events, noteById } = require('../../../lib/catalogue')
const { cardFor } = require('../../../lib/cards')
const { doodle, jsonLd, moreOn, noteTile, wave } = require('./shared')

const FAN = {
    1: [[33, 10, 0]],
    2: [[16, 30, -7], [50, 30, 7]],
    3: [[10, 50, -9], [33, 10, 0], [56, 50, 9]],
    4: [[9, 70, -12], [25, 24, -4], [41, 24, 5], [56, 70, 12]],
    5: [[9, 88, -14], [20, 38, -7], [32, 10, 0], [44, 38, 7], [55, 88, 14]],
}
const ROW = 3
const rows = (list) => Array.from({ length: Math.ceil(list.length / ROW) }, (_, i) => list.slice(i * ROW, i * ROW + ROW))

function notes(data) {
    const top = data.topNotes.map((id) => noteById.get(id)).filter(Boolean).slice(0, 5)
    const latest = allNotes.filter((note) => !note.event)
    const bands = [
        ...(latest.length ? [{ key: 'latest', name: 'Just added', when: '', note: 'Fresh off the pen.', theme: 'indigo', art: 'note', motion: 'bob', list: latest }] : []),
        ...events.map((event) => ({ ...event, list: allNotes.filter((note) => note.event === event) })),
    ]
    let shown = 0
    return {
        '.hero-count': { innerText: `${count(allNotes.length, 'sketch note')} so far, from FFConf, LDX3, TechLeadConf and more.` },
        '.fan li': top.map((note, i) => {
            const [left, down, turned] = FAN[top.length][i]
            return {
                style: `--i: ${i}; --left: ${left}%; --down: ${down}px; --turn: ${turned}deg`,
                selectors: {
                    a: { href: note.url },
                    img: { src: note.tallCover, srcset: `${note.smallTallCover} 260w, ${note.tallCover} 420w`, alt: `${note.title}, ${note.by}` },
                },
            }
        }),
        '.event-links li': bands.map((band) => ({ selectors: { a: { href: `#${band.key}`, innerText: band.name } } })),
        '.opening .wave': wave(0, bands[0].theme),
        '.bands .band': bands.map((band, i) => ({
            id: band.key,
            className: `theme-${band.theme}`,
            selectors: {
                '.band-title': { innerText: band.name },
                '.event-when': band.when ? { innerText: band.when } : false,
                br: band.when ? {} : false,
                '.event-note': { innerText: band.note },
                '.band-art': { 'data-icon': band.art, 'data-motion': band.motion || 'bob', selectors: { img: { src: doodle(band.art) } } },
                '.entry': rows(band.list).map((row, j) => ({
                    selectors: {
                        '.entry-icon': { 'data-icon': j % 2 ? 'talk' : 'note', selectors: { img: { src: doodle(j % 2 ? 'talk' : 'note') } } },
                        '.note-tile': row.map((note) => noteTile(note, shown++)),
                    },
                })),
                '.wave': wave(i + 1, bands[i + 1] ? bands[i + 1].theme : 'sky'),
            },
        })),
    }
}

const whenOf = (note) => (note.event ? note.event.full || note.event.when : note.date ? dayOf(note.date) : '')

function note({ note: current }) {
    const at = allNotes.indexOf(current)
    const same = allNotes.filter((other) => other !== current && other.event === current.event)
    // Notes on the same topics come first, then the ones from the same event.
    const shared = (other) => other.topics.filter((topic) => current.topics.includes(topic)).length
    const others = [...same, ...allNotes.slice(at + 1), ...allNotes].filter((other, i, list) => other !== current && list.indexOf(other) === i)
        .sort((a, b) => shared(b) - shared(a)).slice(0, 4)
    const typed = current.words.length > 0
    return {
        '.note-event': { innerText: [current.event && current.event.name, whenOf(current)].filter(Boolean).join(', ') || 'Sketch note' },
        h1: { innerText: current.title },
        '.note-by': current.speaker ? { innerText: `A talk by ${current.speaker}, drawn as it happened` } : false,
        '.paper': {
            href: current.original,
            selectors: {
                img: {
                    src: current.medium,
                    srcset: `${current.medium} 640w, ${current.full} 1000w`,
                    width: current.width || null,
                    height: current.height || null,
                    alt: `Sketch note of ${current.title}${current.speaker ? ` by ${current.speaker}` : ''}.${typed ? ' The words are written out on this page.' : ''}`,
                },
            },
        },
        '.words': { className: JSON.stringify(current.words.map(({ heading, lines }) => [heading, ...lines])).length < 900 ? 'is-short' : null },
        '.words h2': typed ? {} : false,
        '.word-groups section': current.words.map(({ heading, lines, id }) => ({
            id,
            selectors: { h3: heading ? { innerText: heading } : false, p: lines.length ? lines.map((line) => ({ innerText: line })) : false },
        })),
        '.open-original': { href: current.original },
        '.more-on': moreOn(current.url),
        '.more-notes li': others.map((other, i) => noteTile({ ...other, speaker: other.by }, i)),
    }
}

function noteHead({ note: current }) {
    const about = `${!current.speaker ? 'A talk' : /panel/i.test(current.speaker) ? 'A panel' : `${current.speaker}’s talk`}${current.event ? ` at ${current.event.name}, ${current.event.when}` : ''}, drawn by Simon McManus as it happened.`
    const first = current.words.flatMap(({ lines }) => lines).join(' ')
    return {
        title: `${current.title}${current.speaker ? `, ${current.speaker}` : ''}: sketch note`,
        description: first ? `${about} ${first}`.slice(0, 155).replace(/\s\S*$/, '…') : about,
        ...cardFor(current.url, {
            theme: 'note',
            heading: current.title,
            // The name of an event stays on one line
            above: [current.speaker, current.event && current.event.name.replace(/ /g, '\u00a0')].filter(Boolean).join(', ') || 'Sketch note',
            below: 'Drawn by Simon McManus',
            note: current.share,
            pen: '#4a33d8',
            alt: `${[current.title, current.by].filter(Boolean).join(', ')}. A sketch note by Simon McManus`,
        }),
        ogType: 'article',
        structuredData: jsonLd({
            '@type': 'ImageObject',
            name: `Sketch note: ${current.title}`,
            contentUrl: `https://simonmcmanus.com${current.original}`,
            caption: about,
            creator: { '@type': 'Person', name: 'Simon McManus', url: 'https://simonmcmanus.com/' },
            ...(current.date ? { dateCreated: current.date } : {}),
        }),
    }
}

const notesHead = ({ page, topNotes }) => cardFor(page.url, {
    theme: 'note',
    heading: 'Conference notes',
    above: 'Sketch notes from tech talks',
    below: 'Drawn by Simon McManus',
    notes: topNotes.map((id) => noteById.get(id)).filter(Boolean).slice(0, 3).map((top) => top.share),
    pen: '#4a33d8',
    alt: 'Conference notes: sketch notes from tech talks, drawn by Simon McManus',
})

module.exports = { notes, notesHead, note, noteHead }

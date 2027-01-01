const { allLinks, allNotes } = require('../../../lib/catalogue')
const { cardFor } = require('../../../lib/cards')
const { doodle, jsonLd, wave } = require('./shared')

const TALKS = 4
const RAYS = 22

// A ring of wobbly pen strokes around the portrait.
const rays = Array.from({ length: RAYS }, (_, i) => {
    const at = (angle, distance) => `${(200 + Math.cos(angle) * distance).toFixed(1)} ${(200 + Math.sin(angle) * distance).toFixed(1)}`
    const angle = (i * 2 * Math.PI) / RAYS
    return `<path d="M${at(angle, 170 + (i % 2) * 3)}Q${at(angle + 0.05, 182)} ${at(angle + 0.01, 192 + (i % 3) * 3)}"></path>`
}).join('')

const about = (data) => ({
    '.rays': { innerHTML: rays },
    '.tile-notes strong': String(allNotes.length),
    '.tile-posts strong': String(data.collections.blog.length),
    '.tile-links strong': allLinks.length.toLocaleString('en-GB'),
    '.tile-talks strong': String(TALKS),
    '.question': data.questions.map(({ icon, question, answer }) => ({
        className: answer === 'No.' ? 'is-no' : null,
        selectors: {
            '.entry-icon': { 'data-icon': icon, selectors: { img: { src: doodle(icon) } } },
            'dt .bubble': { innerText: question },
            '.answer': { innerHTML: answer },
        },
    })),
    '.wave:not(.ridge)': wave(2, 'sky'),
})

const aboutHead = ({ page, questions }) => ({
    ...cardFor(page.url, {
        theme: 'about',
        heading: 'Hello, I’m Simon.',
        above: 'About me',
        below: 'Simon McManus',
        person: 'rays',
        alt: 'Hello, I’m Simon. Simon McManus in a cap and sunglasses',
    }),
    structuredData: jsonLd({
        '@type': 'FAQPage',
        mainEntity: questions.map(({ question, answer }) => ({
            '@type': 'Question', name: question, acceptedAnswer: { '@type': 'Answer', text: answer.replace(/<[^>]+>/g, '') },
        })),
    }),
})

module.exports = { about, aboutHead }

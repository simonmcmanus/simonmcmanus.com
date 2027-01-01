// The pictures that show when a page is shared, on Bluesky or LinkedIn for example. A page's mapper asks for one with
// cardFor() while the pages are built, and drawCards() draws them all once the pages are written.
const fs = require('fs')
const path = require('path')
const sharp = require('sharp')
const { hills: hillLines, TALL_FRAMES } = require('../_includes/layouts/mappers/drawings')

const WIDTH = 1200
const HEIGHT = 630
const MARGIN = 72
const HILLS_TOP = 470
const SITE = 'https://simonmcmanus.com'

const here = (file) => path.join(__dirname, '..', file)
// The site's font, unpacked. sharp can't read the woff2 file, and quietly uses whatever font the computer has instead.
const FONT = here('lib/fonts/hanken-grotesk-latin.ttf')
const TITLE_SIZES = [124, 108, 92, 80, 70, 60, 52, 44]

// The colours of each year come from the timeline, so there is only one list of them.
const THEMES = Object.fromEntries([...fs.readFileSync(here('sass/_themes.scss'), 'utf8')
    .matchAll(/'(\w+)': \(bg: (#\w+), shade: (#\w+), ink: (#\w+)/g)]
    .map(([, name, sky, shade, ink]) => [name, { sky, ink, hills: [shade, darker(shade, 0.72), darker(shade, 0.45)] }]))
// The headers of the main pages and of a note's page
THEMES.home = { sky: '#ffc24b', ink: '#0e2a22', hills: ['#5d7d3c', '#275541', '#0e2a22'] }
THEMES.blog = { sky: '#bfe3ea', ink: '#0e2a22', hills: ['#79a866', '#37653c', '#0e2a22'] }
THEMES.links = { sky: '#ff9a62', ink: '#2b0d1c', hills: ['#f0744a', '#7a2d45', '#2b0d1c'] }
THEMES.about = { sky: '#ffb48f', ink: '#3a1d10', hills: ['#d9674f', '#a8443f', '#3a1d10'] }
THEMES.note = { sky: '#4a33d8', ink: '#ffffff', hills: ['#3d29bd', '#2c1d92', '#17123d'] }
// The year colour of 2007 is so dark that its hills need lighter colours, from the 404 page
THEMES.night.hills = ['#1c2c5c', '#142148', '#0a1430']
THEMES.talk = { sky: '#5a2d72', ink: '#ffffff', hills: ['#47215c', '#331645', '#1f0c2c'] }

const STARRY = ['night', 'midnight', 'dusk']

function darker(colour, by) {
    const full = colour.length === 4 ? colour.replace(/\w/g, '$&$&') : colour
    return `#${full.slice(1).match(/../g).map((part) => Math.round(parseInt(part, 16) * by).toString(16).padStart(2, '0')).join('')}`
}

const escaped = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const embed = (type, data) => `data:image/${type};base64,${data.toString('base64')}`

async function words(text, { size, colour, weight = 700, width }) {
    const { data, info } = await sharp({
        text: {
            text: `<span foreground="${colour}" weight="${weight}" line_height="0.92">${escaped(text)}</span>`,
            font: `Hanken Grotesk ${size}`, fontfile: FONT, width, wrap: 'word', dpi: 72, rgba: true,
        },
    }).png().toBuffer({ resolveWithObject: true })
    return { width: info.width, height: info.height, at: (x, y) => `<image x="${x}" y="${y}" width="${info.width}" height="${info.height}" href="${embed('png', data)}"/>` }
}

// The biggest of these sizes at which all the words fit, or the smallest if none do
async function fitted(text, { sizes, height, ...options }) {
    let drawn
    for (const size of sizes) {
        drawn = { ...await words(text, { ...options, size }), size }
        if (drawn.height <= height && drawn.width <= options.width) break
    }
    return drawn
}

// Narrows the title until that would add a line, so that no word is left alone at the end.
async function title(text, options) {
    let best = await fitted(text, options)
    for (let width = best.width - 8; width > options.width / 2; width -= 8) {
        const tighter = await words(text, { ...options, size: best.size, width })
        if (tighter.width > width || tighter.height > best.height + 4) break
        best = { ...tighter, size: best.size }
    }
    return best
}

async function fetched(address, tries = 3) {
    try {
        const response = await fetch(address, { signal: AbortSignal.timeout(20000) })
        if (!response.ok) throw new Error(`${address} returned ${response.status}`)
        return Buffer.from(await response.arrayBuffer())
    } catch (error) {
        if (tries === 1) throw error
        await new Promise((done) => { setTimeout(done, 1000) })
        return fetched(address, tries - 1)
    }
}

// A sheet of white paper in a pen frame that runs down behind the hills
const PAPER = { x: 706, y: 44, width: 424, height: 600, inset: 42, tilt: 2 }
async function paper(picture, pen, { x, y, width, height, inset, tilt } = PAPER) {
    const { data, info } = await sharp(picture).rotate().resize({ width: width - inset * 2 }).flatten({ background: '#fff' }).jpeg({ quality: 92 }).toBuffer({ resolveWithObject: true })
    const line = (d, opacity) => `<path d="${d}" transform="translate(8 -8) scale(${(width - 16) / 200} ${(height + 40) / 240})" vector-effect="non-scaling-stroke" fill="none" stroke="${pen}" stroke-width="3.5" stroke-linecap="round" opacity="${opacity}"/>`
    return `<g transform="translate(${x} ${y}) rotate(${tilt} ${width / 2} 300)">
        <rect x="8" y="14" width="${width}" height="${height + 60}" rx="14" fill="#000" opacity=".22"/>
        <rect width="${width}" height="${height + 60}" rx="14" fill="#fff"/>
        <image x="${inset}" y="${inset}" width="${info.width}" height="${info.height}" href="${embed('jpeg', data)}"/>
        ${line(TALL_FRAMES[0], 1)}${line(TALL_FRAMES[1], 0.6)}
    </g>`
}

// Scattered by the title, so that each picture has its own sky and keeps it. None sit behind the words.
function stars(seed) {
    let n = [...seed].reduce((sum, letter) => (sum * 31 + letter.codePointAt(0)) % 233280, 7)
    const random = () => { n = (n * 9301 + 49297) % 233280; return n / 233280 }
    const places = Array.from({ length: 70 }, () => [Math.round(random() * WIDTH), Math.round(random() * HILLS_TOP)])
        .filter(([x, y]) => x < 56 || x > 680 || y < 48 || y > 430)
    return places.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${(1 + random() * 2.2).toFixed(1)}" fill="#ffe9b8" opacity="${(0.4 + random() * 0.5).toFixed(2)}"/>`).join('')
}

async function doodle(name) {
    const { data, info } = await sharp(here(`static/icons/doodles/${name}.webp`)).png().toBuffer({ resolveWithObject: true })
    const scale = Math.min(330 / info.width, 350 / info.height)
    const [width, height] = [info.width * scale, info.height * scale]
    return `<circle cx="940" cy="310" r="250" fill="#fff" opacity=".13"/><circle cx="940" cy="310" r="190" fill="#fff" opacity=".13"/>
        <image x="${940 - width / 2}" y="${310 - height / 2}" width="${width}" height="${height}" href="${embed('png', data)}"/>`
}

// The part of a talk's cover with Simon in it. "left" and "width" say where, as shares of the whole width.
async function speaker({ cover, left, width }) {
    const picture = sharp(here(`static${cover}`))
    const whole = await picture.metadata()
    const across = Math.floor(whole.width * width)
    return picture.extract({ left: Math.floor(whole.width * left), top: 0, width: across, height: Math.min(whole.height, Math.round(across * 1.3)) }).toBuffer()
}

// The notes from the top row of the Notes page, the first one in front
const FAN = [
    { x: 826, y: 56, width: 262, height: 560, inset: 27, tilt: 1 },
    { x: 738, y: 112, width: 234, height: 520, inset: 24, tilt: -7 },
    { x: 934, y: 112, width: 234, height: 520, inset: 24, tilt: 8 },
]
async function fan(notes, pen) {
    const papers = await Promise.all(FAN.slice(0, notes.length).map(async (place, i) => paper(await fetched(SITE + notes[i]), pen, place)))
    return papers.reverse().join('')
}

// Simon in the sun, with its rays on About
async function portrait(rays) {
    const picture = await sharp(here('static/pictures/simon-mcmanus-400.webp')).jpeg({ quality: 92 }).toBuffer()
    const lines = Array.from({ length: 20 }, (_, i) => `<path d="M0 ${i % 2 ? -236 : -230}V${i % 2 ? -262 : -276}" transform="rotate(${i * 18})"/>`).join('')
    return `<g transform="translate(925 300)">
        ${rays ? `<g stroke="#ffe3a1" stroke-width="9" stroke-linecap="round">${lines}</g>` : '<circle r="272" fill="#fff6df" opacity=".35"/><circle r="238" fill="#fff6df" opacity=".5"/>'}
        <clipPath id="round"><circle r="200"/></clipPath>
        <image x="-200" y="-200" width="400" height="400" clip-path="url(#round)" href="${embed('jpeg', picture)}"/>
        <circle r="203" fill="none" stroke="#fff" stroke-width="10"/>
    </g>`
}

// A landscape screenshot from the post, framed as a small photograph on the year's card.
async function photograph({ src, caption }) {
    const { data, info } = await sharp(here(`static${src}`)).rotate().resize({ width: 544, height: 352, fit: 'inside' }).jpeg({ quality: 94 }).toBuffer({ resolveWithObject: true })
    const label = await words(caption, { size: 24, colour: '#0e2a22', weight: 600, width: info.width })
    const width = info.width + 20
    const height = info.height + label.height + 36
    const x = 1170 - width, y = 74
    return `<g transform="translate(${x} ${y}) rotate(1 ${width / 2} ${height / 2})">
        <rect x="7" y="13" width="${width}" height="${height}" rx="13" fill="#000" opacity=".18"/>
        <rect width="${width}" height="${height}" rx="13" fill="#fff"/>
        <clipPath id="screen-edges"><rect x="10" y="10" width="${info.width}" height="${info.height}" rx="6"/></clipPath>
        <image x="10" y="10" width="${info.width}" height="${info.height}" clip-path="url(#screen-edges)" href="${embed('jpeg', data)}"/>
        ${label.at(12, info.height + 21)}
    </g>`
}

async function art({ note, notes, talk, person, icon, pen, screenshot }) {
    if (screenshot) return photograph(screenshot)
    if (person) return portrait(person === 'rays')
    if (talk) return paper(await speaker(talk), pen)
    if (!note && !notes) return doodle(icon)
    try {
        return notes ? await fan(notes, pen) : await paper(await fetched(SITE + note), pen)
    } catch (error) {
        // A picture without the drawing still beats stopping the build. The next build tries again.
        console.error('Could not put the drawing in a shared picture:', error.message)
        return doodle('sketchbook')
    }
}

async function draw({ theme, heading, above, below, ...rest }) {
    const { sky, ink, hills } = THEMES[theme]
    const picture = await art(rest)
    const width = rest.screenshot ? 510 : 590
    const top = await words(above, { size: 30, colour: ink, weight: 600, width })
    const main = await title(heading, { sizes: TITLE_SIZES, colour: ink, weight: 800, width, height: 330 })
    const name = await words(below, { size: 30, colour: '#ffffff', weight: 600, width })
    const lines = [...hillLines(3).matchAll(/ d="([^"]+)"/g)].map(([, d]) => d)
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}">
        <rect width="${WIDTH}" height="${HEIGHT}" fill="${sky}"/>
        ${STARRY.includes(theme) ? stars(heading) : ''}
        ${rest.screenshot ? '' : picture}
        ${lines.map((d, i) => `<path transform="translate(0 ${HILLS_TOP - 60 + i * 12}) scale(${WIDTH / 1440} .62)" d="${d}" fill="${hills[i]}"/>`).join('')}
        ${rest.screenshot ? picture : ''}
        ${top.at(MARGIN, 64)}${main.at(MARGIN, 64 + top.height + 28)}${name.at(MARGIN, HEIGHT - 34 - name.height)}
    </svg>`
    return sharp(Buffer.from(svg)).jpeg({ quality: 86, mozjpeg: true }).toBuffer()
}

const asked = new Map()
const drawn = new Map()

// Says what a page's picture should show, and returns what the page's <head> needs to point at it.
function cardFor(page, card) {
    const file = `/cards${page === '/' ? '/home' : page.replace(/\/$/, '')}.jpg`
    asked.set(file, card)
    return { image: file, imageAlt: card.alt, imageWidth: WIDTH, imageHeight: HEIGHT }
}

async function drawCards(folder) {
    // While the site is being worked on, only the ones that changed are drawn again.
    const waiting = [...asked].filter(([file, card]) => drawn.get(file) !== JSON.stringify(card))
    const next = async () => {
        while (waiting.length) {
            const [file, card] = waiting.shift()
            const to = path.join(folder, file)
            fs.mkdirSync(path.dirname(to), { recursive: true })
            fs.writeFileSync(to, await draw(card))
            drawn.set(file, JSON.stringify(card))
        }
    }
    await Promise.all(Array.from({ length: 6 }, next))
}

module.exports = { cardFor, drawCards }

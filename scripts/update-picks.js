// Brings in what Simon chose on /pick-notes/: the top row of Notes and the home page extracts.
// Until something is saved there, the site uses _data/topNotes.json and _data/extracts.json as they are.
const crypto = require('crypto')
const fs = require('fs')
const path = require('path')
const sharp = require('sharp')
const { noteById } = require('../lib/catalogue')
const drawn = require('../_data/extracts.json')

const PICKS = 'https://simonmcmanus.netlify.app/.netlify/functions/note-picks'
const data = (name) => path.join(__dirname, '../_data', name)
const pictures = path.join(__dirname, '../static/notes/extracts')

const BOX_SCALE = 330 // boxes are measured on a note 330 wide
const WIDEST = 800

async function get(address, tries = 3) {
    try {
        const response = await fetch(address, { signal: AbortSignal.timeout(20000) })
        if (response.status >= 500) throw new Error(`${address} returned ${response.status}`)
        return response
    } catch (error) {
        if (tries === 1) throw error
        await new Promise((done) => { setTimeout(done, 1000) })
        return get(address, tries - 1)
    }
}

const originals = new Map()
function original(id) {
    if (!originals.has(id)) {
        originals.set(id, get(`https://simonmcmanus.com/note/${id}/original.jpg`).then(async (response) => {
            if (!response.ok) throw new Error(`The picture of ${id} returned ${response.status}`)
            // Turned the way a browser shows it, as that is how the box was drawn
            return sharp(Buffer.from(await response.arrayBuffer())).rotate().toBuffer()
        }))
    }
    return originals.get(id)
}

async function cut({ note, box, words, ink, big }) {
    const picture = await original(note)
    const { width, height } = await sharp(picture).metadata()
    const scale = width / BOX_SCALE
    const [left, top, right, bottom] = box.map((side, i) => Math.min(Math.round(side * scale), i % 2 ? height : width))
    if (right <= left || bottom <= top) throw new Error(`A box on ${note} is outside its picture`)

    const image = `cut-${crypto.createHash('sha1').update(`${note} ${box}`).digest('hex').slice(0, 12)}`
    const size = await sharp(picture)
        .extract({ left, top, width: right - left, height: bottom - top })
        .resize({ width: WIDEST, withoutEnlargement: true })
        .webp({ quality: 88 })
        .toFile(path.join(pictures, `${image}.webp`))
    return { image, note, words, ink, box, width: size.width, height: size.height, big }
}

async function update() {
    const response = await get(PICKS)
    // The function isn't there until the first deploy that has it.
    if (!response.ok && response.status !== 404) throw new Error(`note-picks returned ${response.status}`)
    const { picks } = response.ok ? await response.json() : {}
    if (!picks) return console.log('No saved picks, so using the ones in the repo')

    const pictured = new Map(Object.values(drawn).flat().map((extract) => [extract.image, extract]))
    const known = picks.extracts.filter(({ note }) => noteById.get(note)?.event)
    const extracts = await Promise.all(known.map((extract) => {
        const ready = pictured.get(extract.image)
        return ready ? { ...ready, words: extract.words, big: extract.big } : cut(extract)
    }))

    const byEvent = {}
    extracts.forEach((extract) => {
        const { key } = noteById.get(extract.note).event
        byEvent[key] = [...(byEvent[key] || []), extract]
    })
    fs.writeFileSync(data('extracts.json'), JSON.stringify(byEvent, null, 4))
    fs.writeFileSync(data('topNotes.json'), JSON.stringify(picks.top, null, 4))
    // Lets the picking page tell whether the site has caught up with the last save
    fs.writeFileSync(data('picks.json'), JSON.stringify({ saved: picks.saved }))
    console.log(`Using the picks saved ${picks.saved}: ${picks.top.length} notes on top and ${extracts.length} extracts`)
}

// Stopping the build leaves the published site as it is.
update().catch((error) => {
    console.error('Could not bring in the picks:', error.message)
    process.exit(1)
})

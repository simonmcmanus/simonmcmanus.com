// What the picking page needs to know about every note, and the choices the site was built with.
const { allNotes, events } = require('../lib/catalogue')

module.exports = class {
    data() {
        return { permalink: 'pick-notes/data.json', eleventyExcludeFromCollections: true }
    }

    render({ topNotes, extracts, picks }) {
        return JSON.stringify({
            built: picks ? picks.saved : null,
            events: events.map(({ key, name }) => ({ key, name })),
            notes: allNotes.map((note) => ({
                id: note.id, title: note.title, speaker: note.speaker, event: note.event ? note.event.key : null, original: note.original, cover: note.cover, medium: note.medium,
            })),
            top: topNotes,
            extracts: Object.values(extracts).flat(),
        })
    }
}

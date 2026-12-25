// Search on the Notes page: finds notes by the words in the drawing, the talk, the speaker or the event.
// The words are in /notes/words.json, which is only fetched once someone goes to use the search.
import { make } from './site.js';

const form = document.querySelector('.note-search');
const input = form.elements.q;
const toggle = document.querySelector('.search-toggle');
const count = document.querySelector('.found-count');
const list = document.querySelector('.found-notes');
const timeline = document.querySelector('.timeline');
const bands = document.querySelector('.bands');
const curve = document.querySelector('.opening .wave');
const LONGEST = 190; // letters of a quote

// Drops accents one letter at a time, so a place in the plain text is the same place in the original.
const plain = (text) => [...text].map((letter) => letter.normalize('NFD')[0]).join('');

// Finds words by how they start: "test" finds "tests" and "testing", but "ai" doesn't find "explain". Apostrophes are optional.
function finder(words) {
    const pattern = words.map((word) => {
        const stem = word.length > 3 && /[^s]s$/i.test(word) ? word.slice(0, -1) : word;
        return [...stem].join("['’]?");
    });
    const last = pattern.join("[\\p{L}\\p{N}'’]*[^\\p{L}\\p{N}]+");
    return new RegExp(`(^|[^\\p{L}\\p{N}])(${last}[\\p{L}\\p{N}'’]*)`, 'iu');
}
const wordsOf = (text) => plain(text).replace(/['’]/g, '').match(/[\p{L}\p{N}]+/gu) || [];
const has = (text, find) => find.test(text);

let loading = null;
const load = () => {
    loading = loading || fetch('/notes/words.json').then(async (answer) => {
        if (!answer.ok) throw new Error(`The words did not load: ${answer.status}`);
        return (await answer.json()).map((note) => {
            const about = plain(`${note.title} ${note.by}`);
            // Each heading and line can be quoted, and knows which part of the note's page it is in.
            const lines = note.words.flatMap(({ heading, lines: rest, id }) => [heading, ...rest].filter(Boolean).map((text) => ({ text, plain: plain(text), id })));
            return { ...note, about, lines, all: [about, ...lines.map((line) => line.plain)].join('\n') };
        });
    });
    loading.catch(() => { loading = null; }); // so that the next letter tries again
    return loading;
};

function search(notes, words) {
    const phrase = finder(words);
    const each = words.map((word) => finder([word]));
    return notes.filter((note) => each.every((find) => has(note.all, find))).map((note) => {
        // The line to quote: the words together if they are, or the line with the most of them.
        const scores = note.lines.map((line) => (has(line.plain, phrase) ? words.length + 1 : each.filter((find) => has(line.plain, find)).length));
        const best = Math.max(0, ...scores);
        const named = has(note.about, phrase) ? words.length + 2 : 0;
        return { note, line: best ? note.lines[scores.indexOf(best)] : null, find: best > words.length ? [phrase] : each, score: Math.max(best, named) };
    }).sort((a, b) => b.score - a.score);
}

// Where the words are in a line, in order and never overlapping.
function marksIn(text, finders) {
    const marks = finders.flatMap((find) => [...text.matchAll(new RegExp(find, 'giu'))].map((match) => {
        const start = match.index + match[1].length;
        return [start, start + match[2].length];
    })).sort((a, b) => a[0] - b[0]);
    return marks.filter(([start], i) => !marks.slice(0, i).some(([, end]) => start < end));
}

// Everything goes in as text, never as markup.
function quote(line, finders) {
    const { text } = line;
    const marks = marksIn(line.plain, finders);
    let from = 0;
    let to = text.length;
    if (to > LONGEST) {
        from = Math.max(0, marks[0][0] - 60);
        if (from) from = text.indexOf(' ', from) + 1;
        if (from > marks[0][0]) from = marks[0][0];
        if (from + LONGEST < to) to = Math.max(marks[0][1], text.lastIndexOf(' ', from + LONGEST));
    }
    const parts = [from ? '…' : ''];
    let at = from;
    marks.filter(([start, end]) => start >= from && end <= to).forEach(([start, end]) => {
        const mark = document.createElement('mark');
        mark.textContent = text.slice(start, end);
        parts.push(text.slice(at, start), mark);
        at = end;
    });
    parts.push(text.slice(at, to), to < text.length ? '…' : '');
    return parts;
}

function row({ note, line, find }) {
    const item = make('<li><a class="found-note"><img alt="" width="210" height="280"><span class="found-words"><strong></strong> <span class="found-by"></span> <span class="found-quote"></span></span></a></li>');
    const link = item.firstChild;
    link.href = line?.id ? `${note.url}#${line.id}` : note.url;
    link.querySelector('img').src = note.cover;
    link.querySelector('strong').textContent = note.title;
    link.querySelector('.found-by').textContent = note.by;
    if (line) link.querySelector('.found-quote').append(...quote(line, find));
    else link.querySelector('.found-quote').remove();
    return item;
}

let usual = curve.className;
// Swaps the timeline of notes for what was found, or back.
function searching(on) {
    if (timeline.classList.contains('is-searching') !== on) {
        if (on) usual = curve.className;
        timeline.classList.toggle('is-searching', on);
        bands.hidden = on;
        curve.className = on ? 'wave next-sky' : usual; // the footer comes next
    }
    document.dispatchEvent(new Event('timeline'));
}

async function run() {
    const asked = input.value.trim();
    const words = asked.length > 1 ? wordsOf(asked) : [];
    const address = new URL(location.href);
    if (asked) address.searchParams.set('q', asked);
    else address.searchParams.delete('q');
    if (address.href !== location.href) history.replaceState(history.state, '', address);

    let found = [];
    let says = '';
    let failed = false;
    if (words.length) {
        const slow = setTimeout(() => { if (input.value.trim() === asked) count.textContent = 'Searching…'; }, 400);
        try {
            found = search(await load(), words);
            says = found.length ? `${found.length} ${found.length === 1 ? 'note matches' : 'notes match'} “${asked}”`
                : `No notes match “${asked}”. ${words.length > 1 ? 'Try one word, or a speaker’s name.' : 'Check the spelling, or close the search to see every note.'}`;
        } catch {
            failed = true; // the notes stay where they are
            says = 'The search didn’t load. Check your connection and try again.';
        }
        clearTimeout(slow);
        if (input.value.trim() !== asked) return; // more was typed in the meantime
    }
    count.textContent = says;
    list.replaceChildren(...found.map(row));
    searching(words.length > 0 && !failed);
}

// The box opens beside the title. Closing it brings every note back.
function open(on) {
    form.hidden = !on;
    toggle.setAttribute('aria-expanded', String(on));
    toggle.setAttribute('aria-label', on ? 'Close the search' : 'Search the notes');
}
let waiting = 0;
function close() {
    clearTimeout(waiting);
    input.value = '';
    open(false);
    run();
    toggle.focus();
}
toggle.addEventListener('click', () => {
    if (!form.hidden) { close(); return; }
    open(true);
    input.focus();
});
form.addEventListener('keydown', (event) => { if (event.key === 'Escape') { event.preventDefault(); close(); } });
input.addEventListener('focus', () => load().catch(() => {}), { once: true });
input.addEventListener('input', () => { clearTimeout(waiting); waiting = setTimeout(run, 150); });
form.addEventListener('submit', (event) => {
    event.preventDefault();
    clearTimeout(waiting);
    run();
    if (matchMedia('(pointer: coarse)').matches) input.blur(); // puts the phone's keyboard away
});

// Coming back from a note, or opening a link to a search.
const asked = new URLSearchParams(location.search).get('q');
if (asked) {
    input.value = asked;
    open(true);
    run();
}

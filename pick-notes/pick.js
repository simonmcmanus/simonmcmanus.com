import { keyWorks } from '/post-link/api.js';
import { getKey, saveKey } from '/post-link/browser.js';
import { burst, play, raiseSun } from '/post-link/scene.js';
import { drawOn, inkIn, SCALE } from './draw.js';

const PICKS = '/.netlify/functions/note-picks';
const MOST_ON_TOP = 5;
const SHARP_ENOUGH = 300; // pixels across, about the width an extract is shown at

const $ = (id) => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)');

let site;           // notes and events, from the last build
let state;          // { top: [note id], extracts: [{ key, note, image, box, words, ink, big }] }
let loaded;         // the state as it was last saved, as text
let basedOn = null; // when the choices on screen were saved, so the site can spot a clash
let live = true;
let retry = false;  // saved, but the rebuild didn't start
let saving = false;
let past = [];
let lastKey = 0;

const noteOf = (id) => site.notes.find((note) => note.id === id) || { id, title: id.replace(/-/g, ' '), speaker: '' };
const extractOf = (key) => state.extracts.find((extract) => extract.key === key);
const text = () => JSON.stringify(state);
const say = (message) => { $('status').textContent = message; };

// Builds an element. Properties go straight on, and "data" and "aria" hold attributes.
const el = (tag, { data = {}, aria = {}, on = {}, ...props } = {}, ...children) => {
    const element = Object.assign(document.createElement(tag), props);
    Object.entries(data).forEach(([name, value]) => { element.dataset[name] = value; });
    Object.entries(aria).forEach(([name, value]) => { if (value !== undefined) element.setAttribute(`aria-${name}`, value); });
    Object.entries(on).forEach(([name, work]) => element.addEventListener(name, work));
    element.append(...children.filter(Boolean));
    return element;
};

// ---- Changing things

const refreshBar = () => {
    const changed = text() !== loaded;
    $('save').disabled = saving || (!changed && !retry);
    [$('undo'), $('sheet-undo')].forEach((button) => { button.disabled = saving || !past.length; });
    raiseSun(changed ? .6 : .2);
    return changed;
};

const remember = () => { past.push(text()); };

const change = (work, message) => {
    remember();
    work();
    render();
    say(message || (text() === loaded ? 'Back to how it was.' : 'Not saved yet.'));
};

const moveTo = (list, from, to) => list.splice(to, 0, ...list.splice(from, 1));

// Undo in an open note must leave the keyboard there
const undo = () => {
    if (!past.length) return;
    state = JSON.parse(past.pop());
    render();
    say(text() === loaded ? 'Back to how it was.' : 'Undone. Not saved yet.');
    if ($('undo').disabled && !$('sheet').open) $('heading').focus({ preventScroll: true });
};

// ---- Drawing the page

// Goes to the first of these that is there. An arrow at the end of its row is off, so its neighbour gets the keyboard.
const focusOn = (...names) => {
    const found = names.map((name) => document.querySelector(`[data-focus="${CSS.escape(name)}"]`)).find(Boolean);
    const button = found?.disabled ? found.parentElement.querySelector('button:not(:disabled)') : found;
    button?.focus({ preventScroll: true });
    button?.scrollIntoView({ block: 'nearest' });
};

// Redraws the lists, keeps the keyboard's place, and slides things from where they were.
const render = () => {
    const focus = document.activeElement?.dataset.focus;
    const items = () => [...document.querySelectorAll('[data-item]')];
    const before = new Map(items().map((item) => [item.dataset.item, item.getBoundingClientRect()]));

    renderTop();
    renderExtracts();
    renderNotes();
    refreshBar();

    if (focus) focusOn(focus);
    if (calm.matches) return;
    items().forEach((item) => {
        const old = before.get(item.dataset.item);
        const now = item.getBoundingClientRect();
        if (!old) {
            item.animate([{ scale: 0 }, { scale: 1 }], { duration: 450, easing: 'cubic-bezier(.2, .9, .3, 1.1)' });
        } else if (Math.hypot(old.x - now.x, old.y - now.y) > 2) {
            item.animate([{ translate: `${old.x - now.x}px ${old.y - now.y}px` }, { translate: 0 }], { duration: 450, easing: 'cubic-bezier(.2, .9, .3, 1.1)' });
        }
    });
};

const iconButton = (sign, label, focus, work, disabled) => el('button', {
    type: 'button', className: 'small is-sign', textContent: sign, disabled, aria: { label }, data: { focus }, on: { click: work }
});

// Lets an item be dropped onto another in the same group.
let dragged;
const draggable = (element, group, key, drop) => {
    element.draggable = true;
    // Selecting text in a field must not pick up the card it is on.
    element.addEventListener('pointerdown', ({ target }) => { element.draggable = !target.closest('input, label, button'); });
    element.addEventListener('dragstart', (event) => {
        dragged = { group, key };
        event.dataTransfer.effectAllowed = 'move';
        event.dataTransfer.setData('text/plain', key);
        element.classList.add('is-dragged');
    });
    element.addEventListener('dragend', () => {
        dragged = undefined;
        element.classList.remove('is-dragged');
    });
    element.addEventListener('dragover', (event) => {
        if (dragged?.group !== group || dragged.key === key) return;
        event.preventDefault();
        element.classList.add('is-over');
    });
    element.addEventListener('dragleave', () => element.classList.remove('is-over'));
    element.addEventListener('drop', (event) => {
        event.preventDefault();
        element.classList.remove('is-over');
        const held = dragged;
        dragged = undefined;
        if (held?.group === group && held.key !== key) drop(held.key);
    });
    return element;
};

const renderTop = () => {
    const move = (id, to) => change(() => moveTo(state.top, state.top.indexOf(id), to), `${noteOf(id).title} is now number ${to + 1}. Not saved yet.`);
    const cards = state.top.map((id, index) => {
        const note = noteOf(id);
        return draggable(el('li', { className: 'top-note', data: { item: `top-${id}` } },
            el('img', { src: note.medium || '', alt: '', draggable: false }),
            el('p', {}, el('strong', { textContent: note.title }), el('span', { textContent: note.speaker })),
            el('div', { className: 'tools' },
                iconButton('←', `Move ${note.title} left`, `left-${id}`, () => move(id, index - 1), index === 0),
                iconButton('→', `Move ${note.title} right`, `right-${id}`, () => move(id, index + 1), index === state.top.length - 1),
                iconButton('×', `Take ${note.title} out of the top row`, `out-${id}`, () => {
                    change(() => { state.top.splice(index, 1); }, `${note.title} is out of the top row. Not saved yet.`);
                    focusOn(`out-${state.top[Math.min(index, state.top.length - 1)]}`);
                }, state.top.length === 1)
            )
        ), 'top', id, (other) => move(other, index));
    });
    cards.forEach((card, index) => card.style.setProperty('--turn', `${(index - (cards.length - 1) / 2) * 2.4}deg`));
    $('top').replaceChildren(...cards);
};

// The part of a note inside a box. Pictures already on the site are used as they are, as they can be sharper.
const pictureOf = ({ note, image, box: [left, top, right, bottom] }) => {
    if (image) return el('div', { className: 'cutting' }, el('img', { src: `/notes/extracts/${image}.webp`, alt: '', draggable: false }));
    const picture = el('img', { src: noteOf(note).original || '', alt: '', draggable: false });
    Object.assign(picture.style, {
        width: `${SCALE / (right - left) * 100}%`,
        left: `${-left / (right - left) * 100}%`,
        top: `${-top / (bottom - top) * 100}%`
    });
    const cutting = el('div', { className: 'cutting is-cut' }, picture);
    cutting.style.setProperty('--shape', (right - left) / (bottom - top));
    return cutting;
};

// Typing changes the words straight away, but counts as one step to undo.
const wordsTyped = (input, key) => {
    let before;
    input.addEventListener('focus', () => { before = text(); });
    input.addEventListener('input', () => {
        if (before) past.push(before);
        before = undefined;
        extractOf(key()).words = input.value;
        input.removeAttribute('aria-invalid');
        refreshBar();
        say('Not saved yet.');
    });
};

const renderExtracts = () => {
    const groups = site.events.map((event) => ({
        ...event, extracts: state.extracts.filter((extract) => noteOf(extract.note).event === event.key)
    })).filter((group) => group.extracts.length);

    $('extracts').replaceChildren(...groups.map((group) => el('div', { className: 'event' },
        el('h3', { textContent: group.name }),
        el('ol', { className: 'extracts' }, ...group.extracts.map((extract, index) => {
            const { key } = extract;
            const name = extract.words || 'this part';
            const swap = (from, to) => change(() => {
                const place = (wanted) => state.extracts.findIndex((other) => other.key === wanted);
                moveTo(state.extracts, place(from), place(to));
            }, 'Moved. Not saved yet.');
            const input = el('input', { value: extract.words, maxLength: 200, autocomplete: 'off', aria: { label: `Words in it, from ${noteOf(extract.note).title}` }, data: { focus: `words-${key}` } });
            wordsTyped(input, () => key);
            const big = el('input', { type: 'checkbox', checked: Boolean(extract.big), aria: { label: `Bigger: ${name}` }, data: { focus: `big-${key}` }, on: {
                change: () => change(() => { extractOf(key).big = big.checked || undefined; })
            } });
            const card = draggable(el('li', { className: 'extract', data: { item: `extract-${key}` } },
                pictureOf(extract),
                el('label', { className: 'words' }, el('span', { textContent: 'Words in it' }), input),
                el('p', { className: 'from-note', textContent: noteOf(extract.note).title }),
                el('div', { className: 'tools' },
                    iconButton('←', `Move “${name}” earlier`, `earlier-${key}`, () => swap(key, group.extracts[index - 1].key), index === 0),
                    iconButton('→', `Move “${name}” later`, `later-${key}`, () => swap(key, group.extracts[index + 1].key), index === group.extracts.length - 1),
                    el('button', { type: 'button', className: 'small', textContent: 'Change box', aria: { label: `Change box: ${name}` }, data: { focus: `edit-${key}` }, on: { click: () => openSheet(extract.note, key, `edit-${key}`) } }),
                    iconButton('×', `Take “${name}” off the home page`, `off-${key}`, () => {
                        const next = group.extracts[index + 1] || group.extracts[index - 1];
                        change(() => { state.extracts = state.extracts.filter((other) => other.key !== key); }, 'Taken off the home page. Not saved yet.');
                        focusOn(next ? `off-${next.key}` : `open-${extract.note}`);
                    }),
                    el('label', { className: 'big' }, big, 'Bigger')
                )
            ), group.key, key, (other) => swap(other, key));
            card.style.setProperty('--pen', extract.ink);
            return card;
        }))
    )));
};

const renderNotes = () => {
    $('notes').replaceChildren(...site.notes.map((note) => {
        const onTop = state.top.includes(note.id);
        const count = state.extracts.filter((extract) => extract.note === note.id).length;
        const toggle = el('button', { type: 'button', className: 'pill', textContent: 'Top row', aria: { pressed: onTop, label: `Top row: ${note.title}` }, data: { focus: `top-${note.id}` }, on: { click: () => {
            if (!onTop && state.top.length === MOST_ON_TOP) {
                play(document.querySelector(`[data-item="note-${note.id}"]`), 'is-shaken');
                say('The top row is full. Take a note out of it first.');
            } else if (onTop && state.top.length === 1) {
                say('The top row needs at least one note.');
            } else {
                change(() => { state.top = onTop ? state.top.filter((id) => id !== note.id) : [...state.top, note.id]; },
                    `${note.title} is ${onTop ? 'out of' : 'in'} the top row. Not saved yet.`);
            }
        } } });
        return el('li', { className: 'note-choice', data: { item: `note-${note.id}` } },
            el('img', { src: note.cover, alt: '', loading: 'lazy', width: 420, height: 560 }),
            el('strong', { textContent: note.title }),
            el('span', { textContent: note.speaker }),
            el('div', { className: 'tools' }, toggle, note.event && el('button', {
                type: 'button', className: 'pill', textContent: count ? `Parts (${count})` : 'Pick parts',
                aria: { label: `${count ? `Parts (${count})` : 'Pick parts'}: ${note.title}` },
                data: { focus: `open-${note.id}` }, on: { click: () => openSheet(note.id, undefined, `open-${note.id}`) }
            })),
            !note.event && el('span', { className: 'no-event', textContent: 'Has no event yet, so its parts can’t go on the home page.' })
        );
    }));
};

// ---- A whole note, to draw boxes on

let openNote;
let chosen;
let cameFrom;
let cameTop;
const image = $('sheet-image');

const showBoxes = () => {
    boxes.show(state.extracts.filter((extract) => extract.note === openNote), chosen);
    showChosen();
};

const showChosen = () => {
    const extract = extractOf(chosen);
    $('chosen').hidden = !extract;
    $('sheet-help').hidden = Boolean(extract);
    if (!extract) return;
    if ($('words').value !== extract.words) $('words').value = extract.words;
    const across = Math.round((extract.box[2] - extract.box[0]) * image.naturalWidth / SCALE);
    $('box-hint').textContent = extract.image ? 'Moving or resizing this box cuts a new picture from the saved note.'
        : across < SHARP_ENOUGH ? 'This may look a little soft, because the saved note is small.' : '';
};

const focusBox = (key) => $('sheet-note').querySelector(`[data-key="${key}"]`)?.focus({ preventScroll: true });

const addBox = (box) => {
    chosen = `new-${lastKey += 1}`;
    change(() => { state.extracts.push({ key: chosen, note: openNote, box, words: '', ink: inkIn(image, box) }); });
    showBoxes();
};

const removeBox = (key) => {
    change(() => { state.extracts = state.extracts.filter((extract) => extract.key !== key); });
    chosen = undefined;
    showBoxes();
    $('sheet-help').textContent = 'Box removed.';
    $('sheet-scroll').focus({ preventScroll: true });
};

const boxes = drawOn($('sheet-note'), image, {
    add: (box) => {
        addBox(box);
        $('words').focus({ preventScroll: true });
    },
    change: (key, box) => {
        chosen = key;
        change(() => {
            const { image: old, ...extract } = extractOf(key);
            state.extracts[state.extracts.indexOf(extractOf(key))] = { ...extract, box, ink: inkIn(image, box) };
        });
        showBoxes();
        focusBox(key);
    },
    remove: removeBox,
    choose: (key) => {
        chosen = key;
        boxes.mark(key);
        showChosen();
    }
});

const openSheet = async (id, key, from) => {
    const note = noteOf(id);
    [openNote, chosen, cameFrom] = [id, undefined, from];
    cameTop = document.activeElement.getBoundingClientRect().top;
    $('sheet-title').textContent = note.title;
    $('sheet-help').textContent = 'Getting the note.';
    $('add-box').disabled = true;
    boxes.show([]);
    showChosen();
    image.src = note.original;
    $('sheet').showModal();
    try {
        await image.decode();
    } catch (e) {
        if (openNote === id) $('sheet-help').textContent = 'Could not load this note. Close it and try again.';
        return;
    }
    if (openNote !== id || !$('sheet').open) return;
    $('sheet-help').textContent = matchMedia('(pointer: coarse)').matches ? 'Press Add a box, then drag it and its corners into place.' : 'Drag a box round the part you like.';
    $('add-box').disabled = false;
    chosen = key;
    showBoxes();
    if (key) {
        $('sheet-note').querySelector(`[data-key="${key}"]`).scrollIntoView({ block: 'center' });
        focusBox(key);
    } else {
        $('sheet-scroll').scrollTop = 0;
    }
};

$('add-box').addEventListener('click', () => {
    addBox(boxes.middle($('sheet-scroll')));
    focusBox(chosen);
});
$('remove-box').addEventListener('click', () => removeBox(chosen));
wordsTyped($('words'), () => chosen);
$('words').addEventListener('keydown', (event) => { if (event.key === 'Enter') $('sheet').close(); });
$('close-sheet').addEventListener('click', () => $('sheet').close());
$('sheet').addEventListener('close', () => {
    const lastNote = openNote;
    openNote = undefined;
    image.removeAttribute('src');
    render();
    focusOn(cameFrom, `open-${lastNote}`);
    // New parts sit above the notes, so go back to the same spot
    if (document.activeElement.dataset.focus === cameFrom) scrollBy({ top: document.activeElement.getBoundingClientRect().top - cameTop, behavior: 'instant' });
});
$('sheet-undo').addEventListener('click', () => {
    undo();
    showBoxes();
    $('sheet-help').textContent = 'Undone.';
    if ($('sheet-undo').disabled) $('sheet-scroll').focus({ preventScroll: true });
});

// ---- Loading and saving

const fill = (picks) => {
    const built = new Map(site.extracts.map((extract) => [extract.image, extract]));
    const chosenNow = picks || site;
    basedOn = picks ? picks.saved : null;
    state = {
        top: [...chosenNow.top],
        extracts: chosenNow.extracts.map(({ note, image: name, box, words, ink, big }) => {
            // The repo has the last word on its own pictures: they can be cut again from something sharper.
            const own = built.get(name);
            return { key: `saved-${lastKey += 1}`, note, image: name, box: own ? own.box : box, words, ink: own ? own.ink : ink, big };
        })
    };
    // Through text and back, so that a comparison with it later is like for like
    loaded = text();
    state = JSON.parse(loaded);
};

const getJson = async (address) => {
    const response = await fetch(address, { cache: 'no-cache' });
    if (!response.ok) throw new Error(`${address} returned ${response.status}`);
    return response.json();
};

const start = async () => {
    if (!await getKey()) {
        $('loading').hidden = true;
        $('key-form').hidden = false;
        return;
    }
    $('loading').hidden = false;
    try {
        const [notes, saved] = await Promise.all([getJson('/pick-notes/data.json'), getJson(PICKS)]);
        site = notes;
        live = saved.live;
        fill(saved.picks);
        retry = live && basedOn !== site.built;
    } catch (e) {
        $('loading').textContent = 'Could not get your notes. Check your connection, then reload the page.';
        return;
    }
    $('loading').hidden = true;
    $('picker').hidden = false;
    $('save-bar').hidden = false;
    render();
    say(retry ? 'Your last save isn’t on the site yet. If it was more than a few minutes ago, press Save again.'
        : live ? 'Nothing changed yet.' : 'This is a preview. Saving here won’t change your live site.');
};

const missingWords = () => {
    const extract = state.extracts.find(({ words }) => !words.trim());
    if (!extract) return false;
    const input = document.querySelector(`[data-focus="words-${extract.key}"]`);
    input.setAttribute('aria-invalid', 'true');
    input.scrollIntoView({ block: 'center' });
    input.focus({ preventScroll: true });
    say('Type the words in this part first. They are read out to people who can’t see the drawing.');
    return true;
};

const PROBLEMS = {
    400: 'The site did not accept these choices, so nothing was saved.',
    404: 'The site did not accept your key, so nothing was saved.',
    409: 'These were changed in another window since you opened this one. Reload to see the newest, which loses the changes you made here.'
};

const save = async () => {
    if (saving || missingWords()) return;
    const sent = text();
    const steps = past.length;
    saving = true;
    refreshBar();
    say('Saving.');
    let badKey = false;
    try {
        const response = await fetch(PICKS, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-api-key': await getKey() },
            body: JSON.stringify({ ...state, basedOn })
        });
        if (!response.ok) {
            badKey = response.status === 404;
            throw new Error(PROBLEMS[response.status] || 'The site had a problem. Try again in a minute.');
        }
        const answer = await response.json();
        basedOn = answer.picks.saved;
        loaded = sent;
        past = past.slice(steps);
        retry = answer.live && !answer.rebuilding;
        saving = false;
        refreshBar();
        raiseSun(1);
        burst();
        say(retry ? 'Saved, but the site didn’t start rebuilding. Press Save to try again.'
            : answer.live ? 'Saved. Your site will show it in a few minutes.' : 'Saved for this preview only.');
    } catch (e) {
        saving = false;
        refreshBar();
        play($('save-bar'), 'is-shaken');
        say(e instanceof TypeError ? 'Could not reach the site. Your choices are still here, so try again.' : e.message);
    }
    if (badKey) {
        $('key-form').hidden = false;
        $('key').scrollIntoView({ block: 'center' });
        $('key').focus({ preventScroll: true });
    }
    // A button loses the keyboard's place when it is switched off, so give it somewhere to be.
    if (document.activeElement === document.body) $($('save').disabled ? 'heading' : 'save').focus({ preventScroll: true });
};

// browser.js reloads the page when the part of its address after the # changes, so these scroll by hand
document.querySelectorAll('.jumps a').forEach((link) => link.addEventListener('click', (event) => {
    event.preventDefault();
    const title = $(link.hash.slice(1));
    title.focus({ preventScroll: true });
    title.scrollIntoView({ behavior: calm.matches ? 'instant' : 'smooth' });
}));

$('save').addEventListener('click', save);
$('undo').addEventListener('click', undo);
window.addEventListener('beforeunload', (event) => { if (state && text() !== loaded) event.preventDefault(); });

$('key-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    const key = $('key').value.trim();
    $('key-save').disabled = true;
    $('key-status').textContent = 'Checking the key.';
    try {
        if (await keyWorks(key)) {
            await saveKey(key);
            $('key-form').hidden = true;
            if (state) say('Key saved. Press Save again.');
            else await start();
            $('heading').focus();
        } else {
            $('key-status').textContent = 'The site did not accept that key, so it was not saved.';
        }
    } catch (e) {
        $('key-status').textContent = 'Could not reach the site. Check your connection.';
    }
    $('key-save').disabled = false;
});

start();

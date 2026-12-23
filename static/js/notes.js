// Opens a whole sketch note over the page, tips the cards towards the pointer and, on the
// Notes page, turns the links to each event into filters.
import { calm, keep, kept, make, returnToPlace } from './site.js';

const dialog = make(`<dialog class="note-dialog" aria-labelledby="note-dialog-title">
    <header><div><h2 id="note-dialog-title"></h2><p></p></div><button type="button" class="button">Close</button></header>
    <div class="note-dialog-body" tabindex="0" role="group" aria-label="The drawing"><img alt=""></div>
    <a class="read-words">Read the words</a>
</dialog>`);
document.body.append(dialog);
const picture = dialog.querySelector('img');
const body = dialog.querySelector('.note-dialog-body');
const DRAWN = 330; // the width, in pixels, that the positions in data-box were measured at

function open(link) {
    const { full, size, box, title, by } = link.dataset;
    dialog.querySelector('h2').textContent = title;
    dialog.querySelector('p').textContent = by;
    dialog.querySelector('.read-words').href = link.href;
    picture.removeAttribute('src'); // or the last note would show until this one arrives
    picture.alt = `Sketch note: ${title}`;
    const [width, height] = (size || '').split(',');
    picture.style.aspectRatio = width ? `${width} / ${height}` : '';
    picture.src = full;
    dialog.showModal();
    history.pushState({ ...history.state, note: true }, ''); // so that Back closes the note
    body.scrollTop = 0;
    if (!box) return;
    // Start on the extract, then pull back to show the note around it.
    const [left, top, right, bottom] = box.split(',').map(Number);
    const scale = picture.clientWidth / DRAWN;
    const x = ((left + right) / 2) * scale;
    const y = ((top + bottom) / 2) * scale;
    body.scrollTop = y - body.clientHeight / 2;
    if (calm()) return;
    picture.style.transformOrigin = `${x}px ${y}px`;
    picture.decode().catch(() => {}).then(() => picture.animate(
        [{ transform: `scale(${Math.min(2.2, (DRAWN / (right - left)) * 1.5)})` }, { transform: 'none' }],
        { duration: 1100, delay: 250, fill: 'backwards', easing: 'cubic-bezier(.4,0,.1,1)' },
    ));
}

document.addEventListener('click', (event) => {
    const link = event.target.closest('a[data-full]');
    if (!link || !dialog.showModal || event.metaKey || event.ctrlKey || event.shiftKey || event.button) return;
    event.preventDefault();
    open(link);
});
dialog.addEventListener('click', (event) => { if (event.target === dialog || event.target.closest('header button')) dialog.close(); });

dialog.addEventListener('close', () => { if (history.state?.note) history.back(); });
addEventListener('popstate', () => { if (dialog.open && !history.state?.note) dialog.close(); });
dialog.querySelector('.read-words').addEventListener('click', (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    location.replace(event.currentTarget.href); // the note's page takes the place of the open note
});

let tipped = null;
document.addEventListener('pointermove', (event) => {
    const card = event.target.closest('.note-card');
    if (tipped && tipped !== card) { tipped.style.removeProperty('--swing'); tipped.style.removeProperty('--tip'); }
    tipped = card;
    if (!card || calm() || event.pointerType === 'touch') return;
    const box = card.getBoundingClientRect();
    card.style.setProperty('--swing', `${((event.clientX - box.left) / box.width - .5) * 9}deg`);
    card.style.setProperty('--tip', `${(.5 - (event.clientY - box.top) / box.height) * 9}deg`);
}, { passive: true });

const filters = document.querySelector('.event-links');
if (filters) {
    const bands = [...document.querySelectorAll('.band')];
    const themeOf = (band) => (band ? [...band.classList].find((name) => name.startsWith('theme-')).slice(6) : 'sky');
    const paint = (wave, theme) => { wave.className = `wave next-${theme}`; };
    const opening = document.querySelector('.opening .wave');
    const list = filters.querySelector('ul');
    const button = (label, key) => {
        const item = make('<li><button type="button"></button></li>');
        item.firstChild.textContent = label;
        item.firstChild.dataset.event = key;
        return item;
    };
    list.replaceChildren(button('All', ''), ...[...list.querySelectorAll('a')].map((link) => button(link.textContent, link.hash.slice(1))));
    const group = make('<div role="group" aria-label="Show notes from"></div>');
    group.className = filters.className;
    group.append(...filters.childNodes);
    filters.replaceWith(group);

    const show = (key) => {
        keep({ event: key });
        list.querySelectorAll('button').forEach((other) => other.setAttribute('aria-pressed', String(other.dataset.event === key)));
        const shown = bands.filter((band) => { band.hidden = Boolean(key) && band.id !== key; return !band.hidden; });
        // Each curve is filled with the band that comes next, so filtering never leaves a seam.
        paint(opening, themeOf(shown[0]));
        shown.forEach((band, i) => paint(band.querySelector('.wave'), themeOf(shown[i + 1])));
        document.dispatchEvent(new Event('timeline'));
    };
    list.addEventListener('click', (event) => { const pressed = event.target.closest('button'); if (pressed) show(pressed.dataset.event); });
    show(kept.event || '');
    if (kept.event) returnToPlace();
    else if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
}

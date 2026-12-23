// Tips the note cards towards the pointer and, on the Notes page, turns the links to each event into filters.
import { calm, keep, kept, make, returnToPlace } from './site.js';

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

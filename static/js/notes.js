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

    const footer = document.querySelector('.footer');
    const wrapper = document.querySelector('.bands');
    const waveOf = (band) => (band ? band.querySelector('.wave') : opening);
    let settle = () => {};
    let current;
    let resized = false;
    addEventListener('resize', () => { resized = true; });

    // Moves the page from the bands it was showing to the ones it shows now. The event that was picked rolls up over the
    // others with a curved edge, or slides down to let them back in. Only whole bands move, which Safari can keep up with.
    const roll = (before, shown) => {
        const screen = innerHeight + opening.offsetHeight;
        const topOf = (node) => node.getBoundingClientRect().top;
        const start = topOf(wrapper);
        const stays = shown.find((band) => before.bands.has(band));
        const items = [...shown, footer].map((node) => ({ node, now: topOf(node) }));
        let move = null; // each band moves with the one above it
        items.forEach((item, i) => {
            const was = item.node === footer ? before.footer : before.bands.get(item.node) ?? (stays || i ? null : screen);
            if (!move && was !== null) {
                const from = Math.min(was, screen) - item.now;
                if (Math.abs(from) > 1 && Math.min(was, item.now) < screen) {
                    move = [from, Math.min(0, screen - item.now)];
                    item.leads = true;
                }
            }
            item.move = move;
        });
        const edges = items.map(({ leads }, i) => leads && topOf(waveOf(shown[i - 1])));
        const arriving = shown.filter((band) => !before.bands.has(band))
            .flatMap((band) => [band, ...band.querySelectorAll('.entry')])
            .filter((node) => topOf(node) < innerHeight);

        // Everything is measured by now. From here on it only changes.
        // What arrives is already drawn. Drawing it on the way in as well is too much for Safari to do smoothly.
        arriving.forEach((node) => node.classList.add('is-seen'));
        const undo = [];
        resized = false;
        const moves = [];
        const glide = (node, [from, to]) => moves.push(node.animate(
            [{ transform: `translateY(${from}px)` }, { transform: `translateY(${to}px)` }], { duration: 560, easing: 'cubic-bezier(.3, .1, .15, 1)', fill: 'both' },
        ));
        const wrapped = items.map(({ leads, move: way }, i) => {
            if (!leads) return null;
            // The curved edge is a copy of the curve above it, which keeps its old colours until this one gets there.
            const wave = waveOf(shown[i - 1]);
            // One that ends up off the screen keeps the shape it had, so that it doesn't change shape as it sets off.
            const old = before.edges.get(shown[i]);
            const edge = (way[1] || edges[i] > innerHeight ? old || wave : wave).cloneNode(true);
            edge.className = `${wave.className} is-edge`;
            edge.style.top = `${edges[i] - start}px`;
            const colours = wave.className;
            if (way[0] > 0) wave.className = before.waves.get(wave);
            undo.push(() => { edge.remove(); wave.className = colours; });
            return [edge, way];
        }).filter(Boolean);
        // The bands that are leaving stay where they were, underneath, until they are covered.
        before.bands.forEach((was, band) => {
            if (shown.includes(band) || was > innerHeight || was + before.heights.get(band) < 0) return;
            band.hidden = false;
            band.inert = true;
            band.style.top = `${was - start}px`;
            undo.push(() => { band.hidden = true; band.inert = false; band.style.top = ''; });
        });
        wrapped.forEach(([edge, way]) => { wrapper.append(edge); glide(edge, way); });
        items.forEach(({ node, move: way }) => { if (way) glide(node, way); });
        document.documentElement.classList.add('is-filtering');
        settle = () => {
            settle = () => {};
            moves.forEach((one) => one.cancel());
            undo.forEach((one) => one());
            document.documentElement.classList.remove('is-filtering');
            // The timeline measured itself while things were out of place.
            if (resized) document.dispatchEvent(new Event('timeline'));
        };
        const mine = settle;
        Promise.all(moves.map((one) => one.finished)).then(() => { if (settle === mine) settle(); }, () => {});
    };

    const show = (key, animated) => {
        if (animated && current === key) return;
        current = key;
        const old = bands.filter((band) => !band.hidden && !band.inert);
        const before = animated && !calm() && {
            // Where things are on screen now, even part way through a move.
            bands: new Map(old.map((band) => [band, band.getBoundingClientRect().top])),
            heights: new Map(old.map((band) => [band, band.offsetHeight])),
            edges: new Map(old.map((band, i) => [band, waveOf(old[i - 1])])),
            footer: footer.getBoundingClientRect().top,
        };
        settle();
        if (before) before.waves = new Map([opening, ...bands.map(waveOf)].map((wave) => [wave, wave.className]));
        keep({ event: key });
        list.querySelectorAll('button').forEach((other) => other.setAttribute('aria-pressed', String(other.dataset.event === key)));
        const shown = bands.filter((band) => { band.hidden = Boolean(key) && band.id !== key; return !band.hidden; });
        // Each curve is filled with the band that comes next, so filtering never leaves a seam.
        paint(opening, themeOf(shown[0]));
        shown.forEach((band, i) => paint(band.querySelector('.wave'), themeOf(shown[i + 1])));
        document.dispatchEvent(new Event('timeline'));
        if (before) roll(before, shown);
    };
    list.addEventListener('click', (event) => { const pressed = event.target.closest('button'); if (pressed) show(pressed.dataset.event, true); });
    show(kept.event || '');
    if (kept.event) returnToPlace();
    else if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
}

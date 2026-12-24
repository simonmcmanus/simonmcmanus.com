// Scenery for some years, from dandelion seeds to a sky full of stars. Each piece is placed by a
// fixed list of random numbers, then hidden if its drift would cross any words or pictures.
const seed = (w) => `<svg viewBox="0 0 48 72" width="${w}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M24 64C22 52 25 42 24 28M24 28 6 16M24 28 13 8M24 28V4M24 28 35 8M24 28 42 16"></path><path d="M4 14l4 3M11 6l4 3M22 3h4M37 6l-4 3M44 14l-4 3"></path><ellipse cx="24" cy="66" rx="2.6" ry="5" fill="currentColor"></ellipse></svg>`;
const bird = (w) => `<svg viewBox="0 0 40 16" width="${w}" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M2 5c7-5 14-2 18 6 4-8 11-11 18-6"></path></svg>`;
const flock = () => `<span class="flock">${[[0, 18, 40], [46, 0, 30], [58, 34, 26], [98, 14, 22]].map(([x, y, w], q) => `<u style="left: ${x}px; top: ${y}px; --q: ${q}">${bird(w)}</u>`).join('')}</span>`;
const cloud = (w) => `<svg viewBox="0 0 240 70" width="${w}" fill="currentColor"><path d="M14 66C-4 64 0 42 22 44 24 24 52 20 64 34 76 4 122 0 134 30 150 16 178 22 180 42c18-10 40-2 42 10 16 0 16 14 2 14Z"></path></svg>`;
const balloon = (w) => `<svg viewBox="0 0 80 112" width="${w}"><path fill="#ffb08a" d="M40 3C14 3 4 22 5 38c1 18 20 30 27 44h16c7-14 26-26 27-44C76 22 66 3 40 3Z"></path><path fill="#ffd9a0" d="M40 3c-13 4-17 20-16 36 1 17 8 30 11 43h10c3-13 10-26 11-43C57 23 53 7 40 3Z"></path><path fill="none" stroke="#ffd9a0" stroke-width="2" d="M33 82l2 13M47 82l-2 13"></path><rect x="32" y="95" width="16" height="13" rx="3" fill="#f6dcea"></rect></svg>`;
const light = () => '<b></b>';

function scatter(start, count, sizes) {
    let state = start * 7919;
    const random = () => { state = (state * 48271) % 2147483647; return state / 2147483647; };
    return Array.from({ length: count }, (_, i) => [2 + random() * 93, ((i + .1 + random() * .8) * 96) / count + 1, sizes[i % sizes.length]]);
}

// kind, drawing, how many to show, where, and how far each may drift: left, up, right, down
const YEARS = {
    2027: ['seed', seed, 16, scatter(4, 40, [40, 34, 44, 30]), [6, 6, 60, 52]],
    2026: ['seed', seed, 18, scatter(3, 46, [44, 34, 38, 30]), [6, 6, 60, 52]],
    2025: ['bird', flock, 5, scatter(5, 26, [130]), [152, 32, 6, 6]],
    2022: ['cloud', cloud, 4, [[70, 6, 220], [60, 60, 170], [40, 78, 150], [84, 40, 190], [30, 64, 170], [52, 84, 150], [76, 74, 160], [20, 88, 150]], [4, 4, 132, 4]],
    2021: ['balloon', balloon, 3, [[84, 10, 96], [70, 46, 54], [93, 60, 38], [60, 62, 46], [46, 70, 40], [80, 66, 40], [66, 72, 46]], [40, 62, 4, 4]],
    2019: ['firefly', light, 13, scatter(9, 44, [7, 10, 6, 9, 11]), [22, 48, 38, 22]],
    2016: ['star', light, 16, scatter(6, 44, [3, 4, 3, 5]), [5, 5, 5, 5]],
    2007: ['star', light, 42, scatter(7, 110, [2, 3, 4, 2, 3]), [5, 5, 5, 5]],
};
const WORDS = '.entry-text, .month, .band-note, .band-title, .extract, .band-art, .entry-picture, .note-tiles, .saved-list, .button';

export function addScenery(band) {
    const [kind, draw, , places] = YEARS[band.dataset.scenery];
    const box = document.createElement('div');
    box.className = `scenery scenery-${kind}`;
    box.setAttribute('aria-hidden', 'true');
    box.innerHTML = places.map(([x, y, w], i) => `<i style="left: ${x.toFixed(1)}%; top: ${y.toFixed(1)}%; --q: ${i % 14}; --w: ${w}px"><u>${draw(w)}</u></i>`).join('') + (kind === 'star' ? '<span class="shooting-star"></span>' : '');
    band.querySelector('.band-top').prepend(box);
    clearWords(band);
}

export function clearWords(...bands) {
    const hide = [];
    bands.forEach((band) => {
        const box = band.querySelector('.scenery');
        if (!box) return;
        const [, , count, , [left, up, right, down]] = YEARS[band.dataset.scenery];
        const own = box.getBoundingClientRect();
        const wide = own.width > 820;
        const pieces = [...box.querySelectorAll(':scope > i')];
        pieces.forEach((piece) => { piece.hidden = false; });
        const taken = [...band.querySelectorAll(WORDS)].map((node) => {
            const b = node.getBoundingClientRect();
            // The year stays on screen while its band scrolls, so keep its whole column clear.
            const column = wide && node.closest('.band-head');
            return [b.left - own.left - 8, column ? 0 : b.top - own.top - 6, b.right - own.left + 8, column ? 1e5 : b.bottom - own.top + 6];
        });
        let room = wide ? count : Math.ceil(count * .6);
        pieces.forEach((piece) => {
            const b = piece.getBoundingClientRect();
            const x = b.left - own.left, y = b.top - own.top, x2 = b.right - own.left, y2 = b.bottom - own.top;
            const crosses = !room || y - up < 0 || y2 + down > own.height || taken.some(([l, t, r, d]) => x - left < r && x2 + right > l && y - up < d && y2 + down > t);
            if (crosses) hide.push(piece); else room--;
        });
    });
    hide.forEach((piece) => { piece.hidden = true; });
}

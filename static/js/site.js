// Extras for every page. The pages are complete without this file: it adds the menu that slides
// back in, moving hills and the hand-over between pages.
const root = document.documentElement;
const wantsLess = matchMedia('(prefers-reduced-motion: reduce)');

// True when the device asks for less movement.
export const calm = () => wantsLess.matches;

// Tells the other scripts to start or stop.
const changed = () => document.dispatchEvent(new Event('movement'));
wantsLess.addEventListener('change', changed);

// Remembers where the reader was in this page's history entry, so going back returns to the same view.
export const keep = (changes) => history.replaceState({ ...history.state, ...changes }, '');
export const kept = history.state || {};
addEventListener('pagehide', () => keep({ scroll: scrollY }));
export const returnToPlace = () => { if (kept.scroll) scrollTo({ top: kept.scroll, behavior: 'instant' }); };

export function make(markup) {
    const holder = document.createElement('template');
    holder.innerHTML = markup.trim();
    return holder.content.firstElementChild;
}

const hero = document.querySelector('.hero, .page-lost .topbar');

// The menu that slides in when scrolling back up. Built on the first scroll, as many visits never need it.
function addQuickMenu() {
    const topbar = document.querySelector('.topbar');
    const menu = make('<div class="quick-menu"></div>');
    const copy = topbar.cloneNode(true);
    copy.querySelector('nav').setAttribute('aria-label', 'Quick menu');
    menu.append(copy);
    menu.inert = true;
    document.body.append(menu);
    let last = scrollY;
    addEventListener('scroll', () => {
        const past = scrollY > hero.offsetHeight;
        if (past && Math.abs(scrollY - last) < 6) return;
        const on = past && scrollY < last;
        menu.classList.toggle('is-on', on);
        menu.inert = !on;
        last = scrollY;
    }, { passive: true });
}

// Keeps the sky right on a page that is left open. layout.html decides what it should be.
function followTheClock() {
    let settled = 0;
    const look = () => {
        const sky = window.skyNow();
        if (document.hidden || root.dataset.sky === sky) return;
        // The opening has had its turn: left on, a new sky would set it off again.
        root.classList.remove('is-opening');
        root.classList.add('is-turning', 'has-arrived');
        root.dataset.sky = sky;
        dispatchEvent(new Event('scroll')); // timeline.js looks at the sky as well
        clearTimeout(settled);
        settled = setTimeout(() => root.classList.remove('is-turning'), 4500);
    };
    setInterval(look, 60000);
    document.addEventListener('visibilitychange', look);
    addEventListener('pageshow', look);
}

// Depth: the further a hill is, the more it lags behind the scroll, and each drifts sideways at its own pace.
function moveHills() {
    const hills = [...document.querySelectorAll('.hero > .hills svg')].reverse();
    if (!hills.length || !hero.matches('.hero')) return;
    const art = hero.querySelector('.portrait, .portrait-with-rays, .fan, :scope > .hero-doodle');
    const dusk = make('<div class="hero-dusk" aria-hidden="true"></div>');
    hero.prepend(dusk);
    const LAG = [0, .08, .15, .21];
    const DRIFT = [0, -.06, .09, -.13];
    let waiting = 0;
    let moved = false;
    const draw = () => {
        waiting = 0;
        const y = calm() ? 0 : Math.max(0, Math.min(scrollY, hero.offsetHeight));
        if (!y && !moved) return;
        moved = y > 0;
        hills.forEach((hill, i) => { if (i) hill.style.transform = y ? `translate(${(y * DRIFT[i] * innerWidth / 1440).toFixed(1)}px, ${(y * LAG[i]).toFixed(1)}px) scaleX(var(--spare))` : ''; });
        // On narrow screens the portrait is beside the title, so moving it would take it under the words.
        const still = innerWidth <= 920 && art?.matches('.portrait, .portrait-with-rays');
        if (art) art.style.translate = y && !still ? `0 ${(y * (art.matches('.fan') ? .5 : .35)).toFixed(1)}px` : '';
        dusk.style.opacity = Math.min(.3, y / 1500).toFixed(3);
    };
    const kick = () => { waiting = waiting || requestAnimationFrame(draw); };
    addEventListener('scroll', kick, { passive: true });
    document.addEventListener('movement', kick);
    kick();
}

// The header's hills as strips with a wavy underside, laid exactly over the real ones, so that each can fold away by itself.
// The undersides hang a little below the header, in the colour of what is there, so nothing shows until they move.
// Each comes with a curtain in its colour, from the same underside up to the top of the header, to hang behind the layer that
// goes before it.
// The underside of each line of hills, nearest first. Each stays hidden behind the next hill until the layers move, and swings
// its own way, so that they hang like cloth and not like bars.
const HEMS = [
    'V284C1240 314 1000 304 760 278S560 262 440 262S140 298 0 286Z',
    'V250C1300 250 1200 290 1040 288S760 250 620 252S380 254 250 250S70 276 0 274Z',
    'V226C1370 226 1330 278 1180 276S960 214 800 214S520 254 400 252S130 226 0 232Z',
    'V262C1330 262 1290 186 1130 188S860 262 700 260S430 184 270 188S80 250 0 256Z',
];
function makeRibbons() {
    const hills = [...hero.querySelectorAll(':scope > .hills svg')];
    return hills.flatMap((hill, i) => {
        const { left, top, width, height } = hill.getBoundingClientRect();
        const hem = HEMS[hills.length - 1 - i];
        const rise = (top - hero.getBoundingClientRect().top) * 260 / height; // from the top of the header to the hill, in the drawing's units
        const draw = (name, above, path) => {
            const ribbon = make(`<div class="ribbon" aria-hidden="true"><svg viewBox="0 ${-above} 1440 ${310 + above}" preserveAspectRatio="none"><path fill="${getComputedStyle(hill).fill}" d="${path}"/></svg></div>`);
            const unit = height / 260;
            Object.assign(ribbon.style, { left: `${left}px`, top: `${top + scrollY - above * unit}px`, width: `${width}px`, height: `${(310 + above) * unit}px`, viewTransitionName: `${name}-${i + 1}` });
            return ribbon;
        };
        return [draw('curtain', rise, `M0 ${-rise}H1440${hem}`), draw('hill', 0, hill.firstElementChild.getAttribute('d').replace(/V420.*/, hem))];
    });
}

// Leaving for another page of the site. Opening a sketch note: its card grows into the full drawing. The rest is in site.scss.
function handOver() {
    let card = null;
    let ribbons = [];
    document.addEventListener('click', ({ target }) => {
        const link = target.closest('a[href*="/notes/"]');
        card = link?.querySelector('.note-card, img');
    });
    const opened = (address) => card && address && /^\/notes\/.+/.test(new URL(address).pathname);
    addEventListener('pageswap', ({ viewTransition, activation }) => {
        // The page being left holds still, so the browser can give its time to the move.
        root.classList.add('is-leaving');
        root.classList.toggle('has-menu', scrollY < 50);
        if (!viewTransition) return;
        const lifted = opened(activation?.entry?.url);
        if (lifted) card.style.viewTransitionName = 'paper';
        const inView = hero.matches('.hero') && hero.getBoundingClientRect().bottom > 60;
        root.classList.toggle('has-header', inView);
        ribbons = inView ? makeRibbons() : [];
        document.body.append(...ribbons);
        // What the next page needs to know, as it runs the move.
        // The layers go no further than out of sight behind the menu, so that they are seen to slow down.
        const hidden = scrollY < 50 ? Math.max(0, document.querySelector(':not(.quick-menu) > .topbar').getBoundingClientRect().bottom - 26) : 0;
        const lowest = Math.max(0, ...ribbons.map((ribbon) => ribbon.getBoundingClientRect().bottom - hidden));
        const quick = Boolean(document.querySelector('.quick-menu.is-on'));
        try { sessionStorage.setItem('sm-move', JSON.stringify({ lifted, lowest, quick })); } catch { /* it opens like any other page */ }
    });
    addEventListener('pageshow', () => {
        root.classList.remove('is-leaving');
        ribbons.forEach((ribbon) => ribbon.remove());
        if (card) card.style.viewTransitionName = '';
    });
}

// Fetches the next page before it is asked for, so the browser has it in its cache by the time of the click. (Safari has no
// dependable built-in way to do this.) The menu's pages come once this one is quiet, any other page when its link is pointed at.
function fetchAhead() {
    if (navigator.connection?.saveData) return;
    const fetched = new Set([location.pathname]);
    const get = async (link) => {
        if (!link || link.origin !== location.origin || !/^\/(.*\/)?$/.test(link.pathname) || fetched.has(link.pathname)) return;
        fetched.add(link.pathname);
        try {
            const page = new DOMParser().parseFromString(await (await fetch(link.pathname, { priority: 'low' })).text(), 'text/html');
            page.querySelectorAll('link[rel="stylesheet"]').forEach((sheet) => fetch(sheet.getAttribute('href'), { priority: 'low' }).catch(() => {}));
            page.querySelectorAll('.hero img, .paper img').forEach(({ src, srcset, sizes }) => Object.assign(new Image(), { sizes, srcset, src }));
        } catch { /* offline: the click will say so */ }
    };
    const point = ({ target }) => get(target.closest?.('a[href]'));
    ['pointerover', 'focusin', 'touchstart'].forEach((type) => addEventListener(type, point, { passive: true }));
    setTimeout(async () => { for (const link of document.querySelectorAll('.topbar a')) await get(link); }, 1200);
}

// A device that can't keep up skips the entrances: things are simply there, while the sun, the icons and the scenery carry on.
// It is judged by how it scrolls, never by what it says it is, and only when both signs agree: frames arrive late, and the
// work in them is why, twice in a row. A phone saving its battery draws half as many frames without struggling, and a fast one can be
// working hard without missing any.
const LATE = 20; // milliseconds between frames, which is 17 at 60 a second
const HARD = 11; // milliseconds of work in a frame. Good phones take 3 to 6, and a budget phone 10 to 16.
function easeOff() {
    const ease = () => root.classList.add('is-easy');
    try { if (sessionStorage.getItem('sm-easy')) { ease(); return; } } catch { /* it is judged again on each page */ }
    const { port1, port2 } = new MessageChannel();
    const finish = new AbortController();
    const middle = (list) => list.sort((a, b) => a - b)[list.length >> 1];
    let gaps = [];
    let work = [];
    let began = 0;
    let waiting = false;
    let strikes = 0;
    // The message arrives once the browser has finished the frame.
    port1.onmessage = () => {
        waiting = false;
        work.push(performance.now() - began);
        if (work.length < 20) return;
        strikes = middle(gaps) > LATE && middle(work) > HARD ? strikes + 1 : 0;
        gaps = [];
        work = [];
        if (strikes < 2) return; // once can be a page still settling in
        finish.abort();
        ease();
        try { sessionStorage.setItem('sm-easy', '1'); } catch { /* as above */ }
    };
    addEventListener('scroll', () => {
        if (waiting || calm()) return;
        waiting = true;
        requestAnimationFrame(() => {
            const now = performance.now();
            if (now - began < 100) gaps.push(now - began); // longer is a pause, or separate turns of a wheel
            began = now;
            port2.postMessage('');
        });
    }, { passive: true, signal: finish.signal });
}

function swingSigns() {
    const footer = document.querySelector('.footer');
    new IntersectionObserver(([entry], watcher) => {
        if (!entry.isIntersecting) return;
        footer.classList.add('is-seen');
        setTimeout(() => footer.classList.add('has-swung'), 1600);
        watcher.disconnect();
    }, { threshold: .3 }).observe(footer);
}

// Paper has no scrolling to bring things into view, so everything is shown before printing.
let wasLive = false;
addEventListener('beforeprint', () => { wasLive = root.classList.contains('is-live'); root.classList.remove('is-live'); });
addEventListener('afterprint', () => root.classList.toggle('is-live', wasLive));

async function start() {
    handOver(); // first, for anyone who clicks before the page has finished arriving
    // While the page is sliding in, leave the processor to it.
    if (!kept.scroll) await window.arrival;
    new IntersectionObserver(([entry]) => hero.classList.toggle('is-away', !entry.isIntersecting)).observe(hero);
    easeOff();
    addEventListener('scroll', addQuickMenu, { once: true, passive: true });
    moveHills();
    followTheClock();
    fetchAhead();
    swingSigns();

    // Pages without a timeline can go live straight away. timeline.js decides for the others.
    if (!document.querySelector('.timeline')) {
        const live = () => root.classList.toggle('is-live', !calm());
        document.addEventListener('movement', live);
        live();
    }

    // The page's own scripts, in order. They import this file, so it must never wait at its top level: Safari then
    // runs them before this one is ready, and they stop with an error.
    for (const { href } of document.querySelectorAll('link[rel="modulepreload"]')) await import(href).catch(console.error);
}
start();

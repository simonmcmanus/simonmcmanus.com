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
function makeRibbons() {
    return [...hero.querySelectorAll(':scope > .hills svg')].reverse().map((hill, i, { length }) => {
        const { left, top, width, height } = hill.getBoundingClientRect();
        const edge = hill.firstElementChild.getAttribute('d').replace(/V420.*/, i ? 'V246C1160 268 940 236 660 250S230 262 0 246Z' : 'V284C1240 314 1000 304 760 278S560 262 440 262S140 298 0 286Z');
        const ribbon = make(`<div class="ribbon" aria-hidden="true"><svg viewBox="0 0 1440 310" preserveAspectRatio="none"><path fill="${getComputedStyle(hill).fill}" d="${edge}"/></svg></div>`);
        Object.assign(ribbon.style, { left: `${left}px`, top: `${top + scrollY}px`, width: `${width}px`, height: `${height * 310 / 260}px`, viewTransitionName: `hill-${length - i}` });
        return ribbon;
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

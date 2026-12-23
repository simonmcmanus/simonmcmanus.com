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
    const colours = getComputedStyle(hero);
    menu.style.setProperty('--hero', colours.backgroundColor);
    menu.style.setProperty('--hero-ink', colours.color);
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
        if (art) art.style.translate = y ? `0 ${(y * (art.matches('.fan') ? .5 : .35)).toFixed(1)}px` : '';
        dusk.style.opacity = Math.min(.3, y / 1500).toFixed(3);
    };
    const kick = () => { waiting = waiting || requestAnimationFrame(draw); };
    addEventListener('scroll', kick, { passive: true });
    document.addEventListener('movement', kick);
    kick();
}

// Opening a sketch note: its card grows into the full drawing. The rest of the move is in site.scss.
function handOver() {
    let card = null;
    document.addEventListener('click', ({ target }) => {
        const link = target.closest('a[href*="/notes/"]');
        card = link?.querySelector('.note-card, img');
    });
    addEventListener('pageswap', ({ viewTransition, activation }) => {
        if (viewTransition && card && /^\/notes\/.+/.test(new URL(activation.entry.url).pathname)) card.style.viewTransitionName = 'paper';
    });
    // The page being left holds still, so the browser can give its time to the move.
    addEventListener('pageswap', () => root.classList.add('is-leaving'));
    addEventListener('pageshow', () => root.classList.remove('is-leaving'));
    addEventListener('pageshow', () => { if (card) card.style.viewTransitionName = ''; });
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
    // While the page is sliding in, leave the processor to it.
    if (!kept.scroll) await window.arrival;
    new IntersectionObserver(([entry]) => hero.classList.toggle('is-away', !entry.isIntersecting)).observe(hero);
    addEventListener('scroll', addQuickMenu, { once: true, passive: true });
    moveHills();
    handOver();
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

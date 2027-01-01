// The sun that travels down the dotted line as you scroll, setting off the icons it meets.
import { calm, make } from './site.js';
import { SPARKS, TRICKS } from './tricks.js';
import { addScenery, clearWords } from './scenery.js';

const root = document.documentElement;
const all = (selector) => [...document.querySelectorAll(selector)];
const timeline = document.querySelector('.timeline');
const bands = all('.band');
const waves = all('.timeline .wave');
const arts = all('.band-art[data-icon]');
const indexLinks = all('.post-index a');
const listItems = all('.page-post .entries :is(.post-opening, .post-body, .post-ending) li');
const subheadings = all('.page-post .entries :is(.post-opening, .post-body, .post-ending) > h3');
// Use actual SVG paths, as on the numbered headings, rather than clipping a CSS pseudo-element.
const subheadingInk = subheadings.map((heading) => {
    const ink = make('<svg class="subheading-ink" viewBox="0 0 112 10" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path d="M2 7 Q12 3 24 6"/><path class="subheading-drawn" d="M2 5.5 Q26 1 53 4.5 T110 3"/></svg>');
    heading.append(ink);
    heading.classList.add('has-subheading-ink');
    const path = ink.querySelector('.subheading-drawn');
    const length = path.getTotalLength();
    path.style.strokeDasharray = `${length} ${length}`;
    return { path, length, doodle: heading.querySelector('.post-subtitle-doodle') };
});
const NARROW = 820;

const line = document.querySelector('.line');
const dots = line.querySelector('.line-dots > div');
const done = make('<div class="line-done"><i></i></div>');
const front = make(`<div class="line is-front" style="top: 0" aria-hidden="true"><div class="sun"><b class="sun-glow"></b><span class="sun-face">
    <img class="sun-picture" alt="" src="/icons/doodles/sun.webp" width="76" height="76"><img class="moon-picture" alt="" src="/icons/doodles/moon.webp" width="76" height="76"></span></div></div>`);
const sun = front.querySelector('.sun');
const glow = front.querySelector('.sun-glow');
const face = front.querySelector('.sun-face');
const NIGHT = ['night', 'midnight', 'dusk', 'navy', 'indigo', 'orchid'];
const isNight = (band) => NIGHT.some((theme) => band?.classList.contains(`theme-${theme}`));

let entries = [];
let places = null; // where everything is, measured once and again when the page changes size
let at = null; // where the sun is
let before = null;
let artsBelow = null;
let finished = false;
let frame = 0;

// ---- Tricks

function trick(img, name, duration, delay = 0) {
    if (!img || !TRICKS[name]) return;
    img.currentTrick?.cancel();
    const steps = TRICKS[name];
    const ends = steps[steps.length - 1][1] < 1 ? [{ transform: 'none' }] : [];
    img.currentTrick = img.animate([{ transform: 'none' }, ...steps.map(([transform, offset]) => ({ transform, offset })), ...ends], { duration, delay, easing: 'cubic-bezier(.35,.1,.3,1)' });
}

function playIcon(entry) {
    const icon = entry.querySelector('.entry-icon');
    if (!icon) return;
    const name = icon.dataset.icon;
    if (entry.takesTurns === undefined) {
        entry.takesTurns = entries.slice(0, entries.indexOf(entry)).filter((other) => other.querySelector('.entry-icon')?.dataset.icon === name).length % 2;
    }
    trick(icon.querySelector('img, b'), entry.takesTurns && TRICKS[`${name}2`] ? `${name}2` : name, 1150);
    let sparks = icon.querySelector('.sparks');
    if (!sparks) {
        sparks = make(`<svg class="sparks" viewBox="0 0 120 120">${(SPARKS[name] || SPARKS.link).map((d) => `<path pathLength="1" d="${d}"></path>`).join('')}</svg>`);
        icon.prepend(sparks);
    }
    const scribble = name === 'note';
    sparks.querySelectorAll('path').forEach((path, i) => path.animate(
        [{ opacity: 1, strokeDashoffset: 1 }, { opacity: 1, strokeDashoffset: 0, offset: .55 }, { opacity: 0, strokeDashoffset: -1 }],
        { duration: scribble ? 1100 : 700, delay: scribble ? 150 : 90 + (i % 2) * 110, easing: 'ease-out' },
    ));
}

// A list in a post gets drawn bullets, and each one hops and throws sparks the first time the sun draws level with it.
listItems.forEach((item) => {
    const list = item.parentElement;
    const number = list.matches('ol') ? (list.start || 1) + [...list.children].indexOf(item) : '';
    item.prepend(make(`<span class="bullet" aria-hidden="true"><b>${number}</b></span>`));
});

function meetItem(item, turn) {
    const bullet = item.querySelector('.bullet');
    const sparks = make(`<svg class="sparks" viewBox="0 0 120 120">${SPARKS.link.map((d) => `<path pathLength="1" d="${d}"></path>`).join('')}</svg>`);
    bullet.prepend(sparks);
    const delay = turn * 90;
    trick(bullet.querySelector('b'), 'bullet', 700, delay);
    sparks.querySelectorAll('path').forEach((path) => path.animate(
        [{ opacity: 1, strokeDashoffset: 1 }, { opacity: 1, strokeDashoffset: 0, offset: .55 }, { opacity: 0, strokeDashoffset: -1 }],
        { duration: 600, delay: delay + 120, easing: 'ease-out' },
    ));
    setTimeout(() => sparks.remove(), delay + 800);
}

// The drawings beside each year are big, so they use the smaller moves.
const playArt = (art) => trick(art.querySelector('img'), TRICKS[`${art.dataset.icon}Big`] ? `${art.dataset.icon}Big` : art.dataset.icon, 1500);

function meet(entry) {
    playIcon(entry);
    sun.querySelectorAll('img').forEach((img) => img.animate([{ scale: 1 }, { scale: '1.28 .82', offset: .2 }, { scale: '.9 1.16', offset: .45 }, { scale: 1 }], { duration: 620, easing: 'ease-out' }));
}

// Pointing at an icon plays its trick again.
let pointedAt = null;
document.addEventListener('pointerover', (event) => {
    const icon = event.target.closest('.entry-icon, [data-icon]');
    if (icon && icon !== pointedAt && !calm()) {
        if (icon.matches('.entry-icon')) playIcon(icon.closest('.entry'));
        else if (icon.matches('.band-art')) playArt(icon);
        else trick(icon.matches('img') ? icon : icon.querySelector('img'), icon.dataset.icon, 1500);
    }
    pointedAt = icon;
});

// ---- Showing things as they come on screen

const seen = new IntersectionObserver((changes) => changes.forEach(({ target, isIntersecting }) => {
    if (isIntersecting) target.classList.add('is-seen');
}), { rootMargin: '0px 0px -5% 0px' });

// A band's drawings only move while it is on screen, and start just before, so that nobody sees them jump into place.
const awake = new IntersectionObserver((changes) => changes.forEach(({ target, isIntersecting }) => target.classList.toggle('is-on', isIntersecting)), { rootMargin: '10% 0px' });

// Sketch notes more than a screen away are skipped until they come near, keeping their exact height. Safari goes over every
// one of them on each step of a scroll otherwise, and Home has dozens.
const extracts = all('.extracts');
const far = new IntersectionObserver((changes) => changes.forEach(({ target, isIntersecting, boundingClientRect }) => {
    if (!isIntersecting) target.style.setProperty('--tall', `${boundingClientRect.height}px`);
    target.classList.toggle('is-far', !isIntersecting);
}), { rootMargin: '100% 0px' });

document.addEventListener('focusin', ({ target }) => {
    for (let node = target.closest('.entry, .band'); node; node = node.parentElement.closest('.entry, .band')) node.classList.add('is-seen');
});

// Scenery is only built for a band that is about to be seen.
const nearby = new IntersectionObserver((changes) => changes.forEach(({ target, isIntersecting }) => {
    if (!isIntersecting) return;
    nearby.unobserve(target);
    addScenery(target);
}), { rootMargin: '60% 0px' });

// ---- Measuring

// All the reading happens before any writing, so the browser only lays the page out once.
function measure() {
    far.disconnect();
    extracts.forEach((group) => group.classList.remove('is-far'));
    entries = all('.entry').filter((entry) => entry.offsetHeight && !entry.closest('[inert]') && entry.querySelector('.entry-icon'));
    const top = timeline.getBoundingClientRect().top;
    const from = (node) => node.getBoundingClientRect().top - top;
    const visible = bands.filter((band) => band.offsetHeight && !band.inert);
    const icons = entries.map((entry) => {
        const box = entry.querySelector('.entry-icon');
        // offsetHeight, because an icon that is still small has a small bounding box
        const b = box.getBoundingClientRect();
        return b.top + b.height / 2 - top;
    });
    const items = listItems.map((item) => {
        // The middle of its first line, where the bullet goes.
        return from(item) + 16;
    });
    const subheads = subheadings.map((heading) => from(heading) + 16);
    const iconRadius = (entries[0] ? entries[0].querySelector('.entry-icon').offsetWidth : 54) * .56;
    const sunRadius = sun.offsetWidth / 2;
    const start = line.offsetTop;
    places = {
        icons, items, subheads, iconRadius, sunRadius, start, visible,
        bands: visible.map(from),
        waves: waves.map(from),
        // The sun comes to rest just past the last icon, list item or subheading.
        end: Math.max(0, ...icons, ...items, ...subheads) + sunRadius + iconRadius + 16,
        narrow: innerWidth <= NARROW,
        year: document.querySelector('.garden-picture img'),
    };
    let colours = '';
    // The line changes ink where a pale one would not show.
    const inks = visible.map((band) => getComputedStyle(band).getPropertyValue('--line-ink').trim());
    if (inks.some(Boolean)) {
        const pale = getComputedStyle(timeline).getPropertyValue('--line').trim();
        const half = waves[waves.length - 1].offsetHeight / 2;
        const stops = [`${pale} 0`];
        let was = pale;
        visible.forEach((band, i) => {
            const now = inks[i] || pale;
            const y = places.bands[i] - start - half;
            if (now !== was) stops.push(`${was} ${y}px`, `${now} ${y}px`);
            was = now;
        });
        colours = `linear-gradient(${stops.join(',')})`;
    }
    // What is already on screen stays as it is. Only what comes later arrives with a flourish.
    const fold = innerHeight - top;
    const already = root.classList.contains('is-live') ? [] : [...entries.filter((entry, i) => icons[i] < fold), ...visible.filter((band, i) => places.bands[i] < fold)];

    already.forEach((node) => node.classList.add('is-seen'));
    done.style.height = `${places.end - start}px`;
    if (colours) line.style.setProperty('--line-colours', colours);
    entries.forEach((entry) => seen.observe(entry));
    extracts.forEach((group) => far.observe(group));
    visible.forEach((band) => { seen.observe(band); awake.observe(band); });
}

// ---- Every frame of a scroll

const styles = new WeakMap();
function set(node, name, value) {
    const known = styles.get(node) || styles.set(node, {}).get(node);
    if (known[name] === value) return;
    known[name] = value;
    node.style[name] = value;
}

// Shows part of a long line by sliding it one way and its contents the other. Browsers can do that without drawing
// the line again, which clipping it would need.
function reveal(node, y) {
    set(node, 'transform', `translateY(${y.toFixed(1)}px)`);
    set(node.firstElementChild, 'transform', `translateY(${(-y).toFixed(1)}px)`);
}

function draw() {
    frame = 0;
    if (!places || !root.classList.contains('is-live')) return;
    // Read every position first, then change styles, so the browser lays the page out once.
    const top = timeline.getBoundingClientRect().top;
    const artBoxes = arts.map((art) => art.getBoundingClientRect());
    const gardenTop = places.year ? places.year.parentElement.getBoundingClientRect().top : 0;
    const { icons, items, subheads, iconRadius, sunRadius, start, end } = places;

    const wanted = innerHeight * .64 - top;
    const target = Math.min(end, Math.max(start, wanted));
    if (at === null) at = target;
    at += (target - at) * .15;
    if (Math.abs(target - at) < .6) at = target;

    reveal(done, at - end);
    reveal(dots, at - start);
    set(sun, 'transform', `translateY(${at.toFixed(1)}px)`);

    const touching = sunRadius + iconRadius;
    let gap = Infinity;
    entries.forEach((entry, i) => {
        const y = icons[i];
        gap = Math.min(gap, Math.abs(at - y));
        if (Math.min(wanted, at) >= y - touching + 12) entry.classList.add('is-reached');
        const near = Math.abs(at - y) < 62;
        if (near !== Boolean(entry.isNear)) { entry.isNear = near; entry.classList.toggle('is-near', near); }
        if (before === null || Math.abs(before - y) < touching - 10) return;
        if (Math.abs(at - y) < touching - 10 || (before < y) !== (at < y)) meet(entry);
    });
    let turn = 0;
    items.forEach((y, i) => {
        if (at < y || listItems[i].isReached) return;
        listItems[i].isReached = true;
        listItems[i].classList.add('is-reached');
        // Not for the ones that were already above the sun when the page opened, or are off the screen.
        if (before !== null && top + y > 0) meetItem(listItems[i], turn++);
    });
    // Draw and erase the pen stroke in step with the sun, rather than playing it only once.
    subheads.forEach((y, i) => {
        const ink = subheadingInk[i];
        const remaining = Math.max(0, Math.min(1, (y + 60 - at) / 170));
        set(ink.path, 'strokeDashoffset', (ink.length * remaining).toFixed(2));
        if (ink.doodle) subheadings[i].classList.toggle('is-doodle-near', Math.abs(at - y) < 100);
    });
    before = at;

    // The sun tucks itself away as it reaches an icon, so the two drawings only ever touch.
    const size = Math.max(0, Math.min(1, (gap - iconRadius) / sunRadius));
    set(face, 'transform', `scale(${size.toFixed(3)})`);
    set(glow, 'transform', `scale(${(1.3 - .3 * size).toFixed(3)})`);

    // The big icons go off as the sun draws level with them, and the last one as it arrives.
    const level = top + at;
    const below = artBoxes.map((box, i) => {
        const under = box.top + box.height / 2 > level;
        const art = arts[i];
        if (artsBelow && artsBelow[i] !== under && box.bottom > 0 && box.top < innerHeight && !(performance.now() - art.playedAt < 4000)) {
            art.playedAt = performance.now();
            playArt(art);
        }
        return under;
    });
    artsBelow = below;
    if (at >= end - 2 && !finished && arts.length) { finished = true; setTimeout(playArt, 700, arts[arts.length - 1]); }
    if (at < end - 300) finished = false;

    let current = 0;
    places.bands.forEach((y, i) => {
        if (at >= y) current = i;
        if (wanted >= y + 40) places.visible[i].classList.add('is-reached');
    });
    // At the top of the page it belongs to the header's sky.
    const inSky = at <= start + 110 && document.documentElement.dataset.sky === 'night';
    sun.classList.toggle('is-moon', inSky || isNight(places.visible[current]));

    // Each curve swells as it rises, pinned where it meets the line. On phones the curves keep still:
    // the swell is tiny there and costs the most to draw.
    if (!places.narrow) {
        waves.forEach((wave, i) => {
            const y = (top + places.waves[i]) / innerHeight;
            if (y > -.6 && y < 1.3) [...wave.children].forEach((half) => set(half, 'transform', `scaleY(${Math.max(.25, Math.min(1.08, 1.3 - y)).toFixed(2)})`));
        });
    }
    if (places.year) set(places.year, 'transform', `scale(${(1 + .14 * Math.max(0, Math.min(1, gardenTop / innerHeight))).toFixed(3)})`);

    if (indexLinks.length) {
        const now = icons.reduce((best, y, i) => (at >= y - 60 ? i : best), -1);
        indexLinks.forEach((link, i) => link.classList.toggle('is-now', i === now));
    }
    if (at !== target) kick();
}
const kick = () => { frame = frame || requestAnimationFrame(draw); };

// ---- Starting and stopping

function start() {
    if (calm()) {
        root.classList.remove('is-live');
        front.remove();
        done.remove();
        [...waves.flatMap((wave) => [...wave.children]), dots, dots.firstElementChild].forEach((node) => set(node, 'transform', ''));
        return;
    }
    if (!front.isConnected) { line.append(done); line.after(front); }
    bands.filter((band) => band.dataset.scenery && !band.querySelector('.scenery')).forEach((band) => nearby.observe(band));
    measure();
    root.classList.add('is-live');
    // Whatever waits further down goes to its starting place at once, not with a move of its own.
    document.getAnimations?.().forEach((animation) => { if (window.CSSTransition && animation instanceof CSSTransition) animation.finish(); });
    kick();
}

let height = timeline.offsetHeight;
const refit = () => { if (!calm()) { before = null; height = timeline.offsetHeight; measure(); clearWords(...places.visible); kick(); } };
addEventListener('scroll', kick, { passive: true });
document.addEventListener('movement', start);
document.addEventListener('timeline', refit); // another script changed what the timeline holds
start();
new ResizeObserver(() => { if (timeline.offsetHeight !== height) refit(); }).observe(timeline);
// Phones change the height of the window whenever their address bar folds away, in the middle of a scroll. Nothing on the
// page moves when they do, so it is only measured again for a new width.
let width = innerWidth;
addEventListener('resize', () => {
    if (innerWidth === width) { kick(); return; }
    width = innerWidth;
    refit();
});

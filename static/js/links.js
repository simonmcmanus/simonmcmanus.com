// Adds "show more" in place and "Pull one out". Both read the year pages, which work on their own.
import { calm, keep, kept, make, returnToPlace } from './site.js';

const STEP = 12;
const pages = new Map();
const shown = { ...kept.shown }; // how many links each year has open, for coming back to the page
const returning = [];

// Every link saved in a year, as [month, card], from that year's page.
function yearPage(address) {
    if (!pages.has(address)) {
        pages.set(address, fetch(address).then((response) => {
            if (!response.ok) throw new Error(response.status);
            return response.text();
        }).then((html) => {
            const page = new DOMParser().parseFromString(html, 'text/html');
            return [...page.querySelectorAll('.entry')].flatMap((entry) => [...entry.querySelectorAll('.saved')].map((card) => [entry.querySelector('.month').textContent, card]));
        }));
        pages.get(address).catch(() => pages.delete(address));
    }
    return pages.get(address);
}

document.querySelectorAll('.more-links a').forEach((link) => {
    const band = link.closest('.band');
    const list = band.querySelector('.entries');
    const year = band.id.slice(1);
    const total = Number(link.textContent.match(/\d+/)[0]);
    const button = make('<button type="button" class="button"></button>');
    const label = (left) => { button.textContent = left > STEP ? `Show ${STEP} more from ${year}` : `Show the other ${left} from ${year}`; };
    label(total - list.querySelectorAll('.saved').length);
    link.before(button, ' ');
    const more = async (step, focus) => {
        button.disabled = true;
        const saved = await yearPage(link.href).catch(() => null);
        button.disabled = false;
        if (!saved) { if (focus) location.href = link.href; return; }
        const from = list.querySelectorAll('.saved').length;
        const added = saved.slice(from, from + step).map(([month, original], i) => {
            const card = document.importNode(original, true);
            card.style.setProperty('--i', i % 4);
            let entry = list.lastElementChild;
            if (entry.querySelector('.month').textContent !== month) {
                entry = entry.cloneNode(true);
                entry.classList.remove('is-seen', 'is-reached', 'is-near');
                entry.querySelector('.month').textContent = month;
                entry.querySelector('.saved-list').replaceChildren();
                entry.querySelector('.sparks')?.remove();
                list.append(entry);
            }
            entry.querySelector('.saved-list').append(card);
            return card;
        });
        if (focus) added[0]?.querySelector('.saved-link').focus({ preventScroll: true });
        shown[year] = from + added.length;
        keep({ shown });
        const left = saved.length - from - added.length;
        if (left > 0) label(left); else button.parentElement.remove();
        document.dispatchEvent(new Event('timeline'));
    };
    button.addEventListener('click', () => more(STEP, true));
    if (kept.shown?.[year]) returning.push(more(kept.shown[year] - list.querySelectorAll('.saved').length));
});
if (returning.length) Promise.all(returning).then(() => requestAnimationFrame(returnToPlace));

// ---- Pull one out

const pulled = document.querySelector('.pulled');
const stacks = [...document.querySelectorAll('.stacks a')].map((stack) => ({ year: stack.hash.slice(2), total: Number(stack.querySelector('b').textContent) }));
const holder = make('<div role="status"></div>');
holder.style.display = 'contents';
const button = make('<button type="button" class="pull-button"><img alt="" src="/icons/doodles/bookmarks.webp" width="230" height="360" loading="lazy"><span>Pull one out</span></button>');
pulled.append(holder, button);

function anyYear() {
    let pick = Math.random() * stacks.reduce((sum, { total }) => sum + total, 0);
    return stacks.find(({ total }) => (pick -= total) < 0) || stacks[0];
}
const DROPPED = { transform: 'translateY(210px) rotate(16deg) scale(.45)', opacity: 0 };
const RESTING = { transform: 'rotate(-3deg)', opacity: 1 };

async function pull() {
    const { year } = anyYear();
    const saved = await yearPage(`/links/${year}/`).catch(() => null);
    if (!saved) { location.href = `/links/${year}/`; return; }
    const short = saved.filter(([, card]) => card.querySelector('.saved-summary') && card.textContent.length < 330);
    const [month, original] = (short.length ? short : saved)[Math.floor(Math.random() * (short.length || saved.length))];
    const card = document.importNode(original, true);
    card.removeAttribute('style');
    card.querySelector('.saved-tags')?.remove();
    card.prepend(make(`<p class="saved-from">Saved in ${month}</p>`));
    const old = holder.firstElementChild;
    if (calm()) { holder.replaceChildren(card); return; }
    if (old) await old.animate([RESTING, DROPPED], { duration: 260, easing: 'cubic-bezier(.6,0,.9,.4)', fill: 'forwards' }).finished;
    holder.replaceChildren(card);
    card.animate([DROPPED, { transform: 'translateY(-26px) rotate(-7deg) scale(1.04)', opacity: 1, offset: .6 }, RESTING], { duration: 620, easing: 'cubic-bezier(.2,.8,.3,1)' });
}
button.addEventListener('click', async () => {
    if (button.ariaBusy === 'true') return;
    button.ariaBusy = 'true';
    await pull();
    button.ariaBusy = 'false';
});

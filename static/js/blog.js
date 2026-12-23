// Adds a search box that narrows the list of posts as you type.
import { keep, kept, make, returnToPlace } from './site.js';

const box = make(`<div><label>Find a post<input type="search" placeholder="Try facebook or sizlate" autocomplete="off"></label><p role="status"></p></div>`);
document.querySelector('.post-search').append(box);
const input = box.querySelector('input');
const status = box.querySelector('p');
const years = [...document.querySelectorAll('.entry')].map((entry) => ({
    entry, more: entry.querySelector('details'), posts: [...entry.querySelectorAll('.post-list li')],
}));

function search() {
    const wanted = input.value.trim().toLowerCase();
    let found = 0;
    years.forEach(({ entry, more, posts }) => {
        let here = 0;
        posts.forEach((post) => {
            post.hidden = !post.querySelector('a').textContent.toLowerCase().includes(wanted);
            if (!post.hidden) here++;
        });
        entry.hidden = !here;
        if (more) {
            more.open = Boolean(wanted) || more.wasOpen;
            more.hidden = !more.querySelector('li:not([hidden])');
        }
        found += here;
    });
    status.textContent = !wanted ? '' : found ? `${found} post${found === 1 ? '' : 's'} with “${input.value.trim()}” in the title` : 'No post titles match that. Try a shorter word.';
    keep({ search: input.value });
    document.dispatchEvent(new Event('timeline'));
}
input.addEventListener('input', search);
years.forEach(({ more }) => more?.querySelector('summary').addEventListener('click', () => { more.wasOpen = true; }));

if (kept.search) {
    input.value = kept.search;
    search();
    returnToPlace();
}

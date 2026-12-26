// Plays a video in place of its cover. Without this, the cover is a link to the video.
import { make } from './site.js';

document.querySelectorAll('.recording').forEach((link) => link.addEventListener('click', (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    const player = link.dataset.youtube
        ? make(`<iframe src="https://www.youtube-nocookie.com/embed/${link.dataset.youtube}?autoplay=1" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`)
        : make('<video controls autoplay playsinline></video>');
    player.title = link.dataset.title || link.querySelector('h2').textContent;
    if (!link.dataset.youtube) player.src = link.href;
    if (link.dataset.captions) player.append(make(`<track kind="captions" srclang="en" label="English" src="${link.dataset.captions}">`));
    link.querySelector('.cover').replaceChildren(player);
    const holder = make(`<div class="${link.className} is-playing"></div>`);
    holder.style.cssText = link.style.cssText;
    link.replaceWith(holder);
    holder.append(...link.children);
    player.focus();
}));

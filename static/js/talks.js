// Plays a talk in place of its cover. Without this, the cover is a link to the video.
import { make } from './site.js';

document.querySelectorAll('.recording').forEach((link) => link.addEventListener('click', (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    const title = link.querySelector('h2');
    const player = link.dataset.youtube
        ? make(`<iframe src="https://www.youtube-nocookie.com/embed/${link.dataset.youtube}?autoplay=1" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`)
        : make('<video controls autoplay playsinline></video>');
    player.title = title.textContent;
    if (!link.dataset.youtube) player.src = link.href;
    const cover = link.querySelector('.cover');
    cover.replaceChildren(player);
    const holder = make('<div class="recording"></div>');
    link.replaceWith(holder);
    holder.append(cover, title);
    player.focus();
}));

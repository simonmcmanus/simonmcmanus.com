// Plays each app screen on the home page while it is in view, from the start. Without this they are pictures.
import { make } from './site.js';

const still = matchMedia('(prefers-reduced-motion: reduce)');

const watch = new IntersectionObserver((seen) => seen.forEach(({ target, intersectionRatio }) => {
    const film = target.querySelector('video');
    if (intersectionRatio < .7 || still.matches) {
        film?.remove();
        target.classList.remove('is-playing');
        return;
    }
    if (film) return;
    const next = make('<video muted loop autoplay playsinline aria-hidden="true"></video>');
    next.muted = true;
    next.poster = target.querySelector('img').src;
    next.src = target.dataset.film;
    target.append(next);
    target.classList.add('is-playing');
}), { threshold: [0, .7] });

document.querySelectorAll('.entry-shot[data-film]').forEach((shot) => watch.observe(shot));

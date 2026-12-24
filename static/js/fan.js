// Brings the fanned screens to life: pressing one pops it out as a phone and plays it.
// Without this, each screen is a link to its film.
import { make } from './site.js';

const still = matchMedia('(prefers-reduced-motion: reduce)');

document.querySelectorAll('.screen-fan').forEach((fan) => {
    const screens = [...fan.querySelectorAll('.screen')];
    const close = make('<button type="button" class="screen-fan-close" hidden>Put it back</button>');
    fan.append(close);
    let out = null;

    const stop = (screen) => screen.querySelector('video')?.remove();
    const play = (screen) => {
        if (screen.querySelector('video')) return;
        const film = make('<video muted loop playsinline aria-hidden="true"></video>');
        film.muted = true;
        film.poster = screen.dataset.poster;
        film.src = screen.href;
        // Anyone who has asked for less movement starts it themselves.
        if (still.matches) film.controls = true;
        else film.autoplay = true;
        screen.append(film);
    };
    const putBack = () => {
        if (!out) return;
        out.classList.remove('is-out');
        out.removeAttribute('aria-expanded');
        stop(out);
        out = null;
        fan.classList.remove('has-one-out');
        close.hidden = true;
    };
    const popOut = (screen) => {
        putBack();
        out = screen;
        // As wide as lets the whole screen be seen, but never too small to read.
        const tall = Math.min(innerHeight * .86, 900);
        const wide = Math.min(fan.clientWidth, Math.max(250, Math.min(360, tall * 390 / 844)));
        fan.style.setProperty('--out', `${wide}px`);
        screen.classList.add('is-out');
        screen.setAttribute('aria-expanded', 'true');
        fan.classList.add('has-one-out');
        close.hidden = false;
        play(screen);
        setTimeout(() => fan.scrollIntoView({ block: 'nearest', behavior: still.matches ? 'auto' : 'smooth' }), still.matches ? 0 : 480);
    };

    screens.forEach((screen) => {
        screen.setAttribute('role', 'button');
        screen.addEventListener('click', (event) => {
            if (event.metaKey || event.ctrlKey || event.shiftKey) return;
            event.preventDefault();
            if (out !== screen) popOut(screen);
            else if (!event.target.closest('video[controls]')) putBack();
        });
        screen.addEventListener('keydown', (event) => { if (event.key === ' ') { event.preventDefault(); screen.click(); } });
    });
    close.addEventListener('click', () => { const was = out; putBack(); was?.focus(); });
    addEventListener('keydown', (event) => { if (event.key === 'Escape') putBack(); });
});

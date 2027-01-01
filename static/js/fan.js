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


// Route the two feedback paths round the diagram, from preview to coordinator and
// from specialist reviewers directly to implementers, without crossing the forward arrows.
document.querySelectorAll('.workflow-diagram').forEach((diagram) => {
    const routes = [
        ['.workflow-feedback-coordinator', '.workflow-preview', '.workflow-coordinator', false],
        ['.workflow-feedback-specialist', '.workflow-team', '.workflow-workers', true],
    ].flatMap(([selector, from, to, right]) => {
        const loop = diagram.querySelector(selector);
        const source = diagram.querySelector(from);
        const destination = diagram.querySelector(to);
        return loop && source && destination ? [{ loop, source, destination, right }] : [];
    });
    if (!routes.length) return;
    const redraw = () => {
        const box = diagram.getBoundingClientRect();
        if (!box.width) return;
        const rail = 7;
        const labelInset = box.width < 400 ? 17 : 20;
        routes.forEach(({ loop, source, destination, right }) => {
            const from = source.getBoundingClientRect();
            const to = destination.getBoundingClientRect();
            const x = (inset) => right ? box.width - inset : inset;
            const inset = (rect) => right ? box.right - rect.right : rect.left - box.left;
            const sx = inset(from) + 7;
            const sy = from.top - box.top + from.height / 2;
            const ex = inset(to) + 9;
            const ey = to.top - box.top + to.height / 2;
            if (sy <= ey) return;
            loop.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`);
            loop.querySelector('.workflow-feedback-line').setAttribute('d', `M${x(sx)} ${sy} Q${x(rail)} ${sy} ${x(rail)} ${sy - 18} L${x(rail)} ${ey + 18} Q${x(rail)} ${ey} ${x(ex - 9)} ${ey} L${x(ex)} ${ey}`);
            loop.querySelector('.workflow-feedback-arrow').setAttribute('d', `M${x(ex - 9)} ${ey - 6} L${x(ex)} ${ey} L${x(ex - 9)} ${ey + 6}`);
            loop.querySelector('text').setAttribute('transform', `translate(${x(labelInset)} ${(sy + ey) / 2}) rotate(-90)`);
        });
    };
    redraw();
    const resize = new ResizeObserver(redraw);
    [diagram, ...routes.flatMap(({ source, destination }) => [source, destination])].forEach((node) => resize.observe(node));
});

// Solid arrows are drawn by scrolling, rather than continuously pulsing.
// Leave a faint guide visible and preserve the original solid line without JS.
document.querySelectorAll('.workflow-diagram').forEach((diagram) => {
    const motion = matchMedia('(prefers-reduced-motion: no-preference)');
    const forwardArrows = [...diagram.querySelectorAll('svg.workflow-arrow, svg.workflow-lead-fork, svg.workflow-fork')].flatMap((arrow) => {
        const source = arrow.querySelector('path');
        if (!source) return [];
        const trace = source.cloneNode(false);
        source.classList.add('workflow-arrow-base');
        trace.classList.add('workflow-drawn-arrow');
        trace.setAttribute('pathLength', '100');
        arrow.appendChild(trace);
        return [{ arrow, trace }];
    });
    let frame = 0;
    const draw = () => {
        frame = 0;
        diagram.classList.toggle('has-scroll-ink', motion.matches);
        if (!motion.matches) return;
        const height = innerHeight;
        const progress = forwardArrows.map(({ arrow }) => {
            const bounds = arrow.getBoundingClientRect();
            if (!bounds.height) return 1;
            const centre = bounds.top + bounds.height / 2;
            const p = Math.max(0, Math.min(1, (height * .88 - centre) / (height * .38)));
            return p * p * (3 - 2 * p);
        });
        forwardArrows.forEach(({ trace }, i) => {
            trace.style.strokeDashoffset = String((100 * (1 - progress[i])).toFixed(2));
        });
    };
    const queue = () => { if (!frame) frame = requestAnimationFrame(draw); };
    addEventListener('scroll', queue, { passive: true });
    addEventListener('resize', queue);
    motion.addEventListener?.('change', queue);
    if ('ResizeObserver' in window) new ResizeObserver(queue).observe(diagram);
    draw();
    // Only the dashed feedback loops continue to flow while visible.
    if (!('IntersectionObserver' in window)) return;
    const visibility = new IntersectionObserver((entries) => {
        entries.forEach(({ target, isIntersecting }) => target.classList.toggle('is-flowing', isIntersecting));
    });
    diagram.querySelectorAll('svg.workflow-feedback-loop').forEach((arrow) => visibility.observe(arrow));
});

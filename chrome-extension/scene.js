// The sky, hills and sun at the top of the popup and the settings page.
// All of it is decoration: the form works the same if none of this runs.
const root = document.documentElement;
const sun = document.querySelector('.sun');

// Plays a one-off CSS animation, from the start each time.
export const play = (element, name) => {
    element.classList.remove(name);
    void element.offsetWidth;
    element.classList.add(name);
};

// After dark the moon comes out, as it does at the end of the timeline on the site.
const hour = new Date().getHours();
if (hour >= 18 || hour < 6) {
    root.classList.add('is-night');
    sun.src = 'art/moon.webp';
}

// The sun leans towards the pointer and the far hill drifts away from it.
document.addEventListener('pointermove', ({ clientX }) => {
    root.style.setProperty('--lean', (clientX / window.innerWidth * 2 - 1).toFixed(3));
});

sun.addEventListener('click', () => play(sun, 'is-tickled'));

// 0 leaves the sun half behind the hill, 1 brings it clear of it.
export const raiseSun = (amount) => root.style.setProperty('--rise', amount);

// Throws out sun rays in the colours the sun is drawn in.
export const burst = () => {
    const rays = Array.from({ length: 14 }, (_, index) => {
        const ray = document.createElement('i');
        ray.style.setProperty('--angle', `${index * 360 / 14}deg`);
        ray.style.setProperty('--far', `${100 + index % 3 * 34}px`);
        return ray;
    });
    const box = document.createElement('div');
    box.className = 'burst';
    box.setAttribute('aria-hidden', 'true');
    box.append(...rays);
    document.querySelector('.hero').append(box);
};

// A wobbly pen line round a box, like the frames round the notes on the site. It is drawn at
// the box's real size, so the wobble stays the same however tall the box gets. "pass" picks
// a different wobble, and "loose" is how far the pen strays.
const penLine = (width, height, pass, loose) => {
    let step = pass * 7;
    const stray = () => Math.sin(++step * 2.4 + pass) * loose;
    const corner = Math.min(13, height / 3);
    const side = (fromX, fromY, toX, toY) => {
        const pieces = Math.max(1, Math.round(Math.hypot(toX - fromX, toY - fromY) / 75));
        return Array.from({ length: pieces + 1 }, (_, index) => [
            fromX + (toX - fromX) * index / pieces + (fromX === toX ? stray() : 0),
            fromY + (toY - fromY) * index / pieces + (fromY === toY ? stray() : 0)
        ]);
    };
    const points = [
        ...side(corner, 0, width - corner * 1.3, 0),
        ...side(width, corner * 1.1, width, height - corner * .8),
        ...side(width - corner, height, corner * 1.2, height),
        ...side(0, height - corner, 0, corner * .8)
    ];
    // The pen runs on past where it started, as a hand would.
    points.push([corner * .7, loose * 1.2], [corner * 2.6, -loose * .9]);

    const at = (index) => points[Math.max(0, Math.min(points.length - 1, index))];
    const round = (number) => number.toFixed(1);
    return points.slice(1).reduce((line, [x, y], index) => {
        const [startX, startY] = at(index);
        const [beforeX, beforeY] = at(index - 1);
        const [afterX, afterY] = at(index + 2);
        return `${line}C${[
            startX + (x - beforeX) / 6, startY + (y - beforeY) / 6,
            x - (afterX - startX) / 6, y - (afterY - startY) / 6,
            x, y
        ].map(round).join(' ')}`;
    }, `M${points[0].map(round).join(' ')}`);
};

const svg = (name) => document.createElementNS('http://www.w3.org/2000/svg', name);

const frame = (box, pass) => {
    const isCard = box.classList.contains('card');
    const picture = svg('svg');
    picture.setAttribute('class', 'pen');
    picture.setAttribute('aria-hidden', 'true');
    const lines = [pass, pass + 1].map((_, index) => {
        const line = svg('path');
        line.setAttribute('class', index ? 'pen-b' : 'pen-a');
        line.setAttribute('pathLength', 1);
        return line;
    });
    picture.append(...lines);
    if (isCard) box.prepend(picture);
    else box.after(picture);

    new ResizeObserver(() => {
        const { offsetWidth: width, offsetHeight: height } = box;
        if (!width) return;
        Object.assign(picture.style, {
            left: isCard ? 0 : `${box.offsetLeft}px`,
            top: isCard ? 0 : `${box.offsetTop}px`,
            width: `${width}px`,
            height: `${height}px`
        });
        lines.forEach((line, index) => line.setAttribute('d', penLine(width, height, pass + index, isCard ? 1.9 : .9)));
    }).observe(box);
};

document.querySelectorAll('.card, .card input, .card textarea').forEach((box, index) => frame(box, index + 1));
root.classList.add('is-inked');

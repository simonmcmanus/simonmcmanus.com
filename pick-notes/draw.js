// Drawing boxes on a whole note. Boxes are [left, top, right, bottom] on a note 330 wide, whatever size it is shown at.
export const SCALE = 330;
const SMALLEST = [30, 15];
const HANDLES = ['nw', 'ne', 'sw', 'se'];

const clamp = (value, low, high) => Math.min(Math.max(value, low), high);
const same = (a, b) => a.every((side, index) => side === b[index]);

// The strongest colour of the pen inside a box, for the frame round it on the home page.
export const inkIn = (image, [left, top, right, bottom]) => {
    const zoom = image.naturalWidth / SCALE;
    const canvas = document.createElement('canvas');
    canvas.width = 160;
    canvas.height = Math.max(1, Math.round(160 * (bottom - top) / (right - left)));
    const context = canvas.getContext('2d');
    context.drawImage(image, left * zoom, top * zoom, (right - left) * zoom, (bottom - top) * zoom, 0, 0, canvas.width, canvas.height);
    const { data } = context.getImageData(0, 0, canvas.width, canvas.height);

    const groups = new Map();
    for (let i = 0; i < data.length; i += 4) {
        const [r, g, b] = data.subarray(i, i + 3);
        const high = Math.max(r, g, b);
        const spread = high - Math.min(r, g, b);
        // Only pen strokes with some colour, dark enough to show on white
        if (spread < 70 || r * .3 + g * .59 + b * .11 > 165) continue;
        const turn = high === r ? ((g - b) / spread + 6) % 6 : high === g ? (b - r) / spread + 2 : (r - g) / spread + 4;
        const name = Math.floor(turn * 2);
        const group = groups.get(name) || [0, 0, 0, 0];
        [r, g, b, 1].forEach((value, index) => { group[index] += value; });
        groups.set(name, group);
    }
    const [r, g, b, count] = [...groups.values()].sort((x, y) => y[3] - x[3])[0] || [0, 0, 0, 0];
    if (count < canvas.width * canvas.height * .004) return '#1d1d28';
    return `#${[r, g, b].map((sum) => Math.round(sum / count).toString(16).padStart(2, '0')).join('')}`;
};

// Shows boxes on "note", which holds the picture. "on" is told about each change once it is finished:
// add(box), change(key, box), remove(key) and choose(key).
export const drawOn = (note, image, on) => {
    const tall = () => SCALE * image.naturalHeight / image.naturalWidth;

    const place = (element, [left, top, right, bottom]) => Object.assign(element.style, {
        left: `${left / SCALE * 100}%`,
        top: `${top / tall() * 100}%`,
        width: `${(right - left) / SCALE * 100}%`,
        height: `${(bottom - top) / tall() * 100}%`
    });

    const point = ({ clientX, clientY }) => {
        const { left, top, width } = note.getBoundingClientRect();
        return [clamp((clientX - left) / width * SCALE, 0, SCALE), clamp((clientY - top) / width * SCALE, 0, tall())];
    };

    const moved = ([left, top, right, bottom], x, y) => {
        const across = clamp(x, -left, SCALE - right);
        const down = clamp(y, -top, tall() - bottom);
        return [left + across, top + down, right + across, bottom + down];
    };

    const resized = ([left, top, right, bottom], handle, x, y) => {
        const west = handle.includes('w');
        const north = handle.includes('n');
        return [
            west ? clamp(left + x, 0, right - SMALLEST[0]) : left,
            north ? clamp(top + y, 0, bottom - SMALLEST[1]) : top,
            west ? right : clamp(right + x, left + SMALLEST[0], SCALE),
            north ? bottom : clamp(bottom + y, top + SMALLEST[1], tall())
        ];
    };

    // Follows the pointer until it lets go. "work" turns how far it has gone into a box.
    const follow = (event, element, work, finish) => {
        event.preventDefault();
        const from = point(event);
        let box;
        const move = (next) => {
            const [x, y] = point(next);
            if (!box && Math.hypot(x - from[0], y - from[1]) < 3) return;
            box = work(x - from[0], y - from[1], from);
            place(element, box);
        };
        const stop = (next) => {
            element.removeEventListener('pointermove', move);
            element.removeEventListener('pointerup', stop);
            element.removeEventListener('pointercancel', stop);
            finish(next.type === 'pointercancel' ? undefined : box);
        };
        element.setPointerCapture(event.pointerId);
        element.addEventListener('pointermove', move);
        element.addEventListener('pointerup', stop);
        element.addEventListener('pointercancel', stop);
    };

    // A finger scrolls the note, so on a touch screen boxes start from the "Add a box" button instead.
    note.addEventListener('pointerdown', (event) => {
        if (event.target !== image || event.button || event.pointerType === 'touch') return;
        const rubber = document.createElement('div');
        rubber.className = 'box is-new';
        note.append(rubber);
        follow(event, rubber, (x, y, [startX, startY]) => [
            Math.min(startX, startX + x), Math.min(startY, startY + y), Math.max(startX, startX + x), Math.max(startY, startY + y)
        ], (box) => {
            rubber.remove();
            if (box && box[2] - box[0] >= SMALLEST[0] && box[3] - box[1] >= SMALLEST[1]) on.add(box.map(Math.round));
            else on.choose();
        });
    });

    const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

    // Leaves the boxes themselves alone, as one of them may be in the middle of a drag.
    const mark = (chosen) => note.querySelectorAll('.box').forEach((box) => box.classList.toggle('is-chosen', box.dataset.key === chosen));

    const show = (extracts, chosen) => {
        note.querySelectorAll('.box').forEach((box) => box.remove());
        extracts.forEach(({ key, box, words, ink }) => {
            const element = document.createElement('div');
            element.className = 'box';
            element.tabIndex = 0;
            element.dataset.key = key;
            element.setAttribute('role', 'group');
            element.setAttribute('aria-roledescription', 'box');
            element.setAttribute('aria-label', `${words || 'No words yet'}. Arrow keys move it, Shift and arrow keys resize it, Delete removes it.`);
            element.style.setProperty('--pen', ink);
            place(element, box);
            const finish = (next) => {
                const rounded = next && next.map(Math.round);
                if (rounded && !same(rounded, box)) on.change(key, rounded);
                else {
                    place(element, box);
                    on.choose(key);
                }
            };
            element.addEventListener('pointerdown', (event) => {
                // A finger may be scrolling past, so it only drags a box that has been tapped first.
                if (event.button || (event.pointerType === 'touch' && !element.classList.contains('is-chosen'))) return;
                const handle = event.target.dataset.handle;
                follow(event, element, (x, y) => (handle ? resized(box, handle, x, y) : moved(box, x, y)), finish);
            });
            ['focus', 'click'].forEach((name) => element.addEventListener(name, () => on.choose(key)));
            element.addEventListener('keydown', (event) => {
                if (event.key === 'Delete' || event.key === 'Backspace') {
                    event.preventDefault();
                    on.remove(key);
                    return;
                }
                const [x, y] = ARROWS[event.key] || [];
                if (x === undefined || event.metaKey || event.ctrlKey || event.altKey) return;
                event.preventDefault();
                finish(event.shiftKey ? resized(box, 'se', x * 4, y * 4) : moved(box, x * 4, y * 4));
            });
            element.append(...HANDLES.map((handle) => {
                const corner = document.createElement('i');
                corner.dataset.handle = handle;
                return corner;
            }));
            note.append(element);
        });
        mark(chosen);
    };

    // A box in the middle of what is on screen, to drag into place
    const middle = (scroller) => {
        const { top, height } = scroller.getBoundingClientRect();
        const [, y] = point({ clientX: 0, clientY: top + height / 2 });
        const start = clamp(y - 60, 0, Math.max(0, tall() - 120));
        return [45, start, 285, Math.min(start + 120, tall())].map(Math.round);
    };

    return { mark, middle, show };
};

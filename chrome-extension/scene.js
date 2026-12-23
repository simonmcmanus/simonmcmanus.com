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

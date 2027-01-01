// Moving round the site from the menu, in Chrome's engine and Safari's. Scripts have stopped working after a page change before,
// and only in Safari. This checks that each page arrives and comes to life, not how the move looks.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { installed, launch, openTab } from './browser.js';
import { open } from './site.js';

const PAGES = ['/notes/', '/posts/', '/links/', '/talks/', '/about/', '/'];
const BROWSERS = {
    Chrome: ['chromium', { viewport: { width: 1440, height: 900 } }],
    Safari: ['webkit', { viewport: { width: 1440, height: 900 } }],
    'Safari on a phone': ['webkit', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }],
};

let site;
before(async () => { site = await open(); });
after(() => site?.close());

// The move is over, the page's own scripts have run and its title can be read.
const arrived = async (page, path) => {
    await page.waitForURL(site.url + path);
    await page.waitForFunction(() => {
        const { classList } = document.documentElement;
        return classList.contains('is-live') && !classList.contains('is-arriving') && !classList.contains('is-leaving');
    });
    await page.locator('h1').first().waitFor();
};

for (const [name, [engine, options]] of Object.entries(BROWSERS)) {
    // Claude's cloud sessions have no Safari engine. GitHub always has one, so there it must run.
    const skip = !process.env.CI && !installed(engine) && 'this computer does not have its engine';
    test(`the menu works in ${name}`, { skip }, async (t) => {
        const browser = await launch(engine);
        t.after(() => browser.close());
        const { page, problems } = await openTab(browser, site, options);
        await page.goto(site.url);
        await arrived(page, '/');
        for (const path of PAGES) {
            await page.click(`.topbar nav a[href="${path}"]`);
            await arrived(page, path);
        }
        await page.goBack();
        await arrived(page, PAGES.at(-2));
        assert.deepEqual(problems, []);
    });
}

// A dark-mode extension can recolour decorative SVG fills as foreground ink,
// even though the ridge is the top of the dark green opening panel. Check the
// actual painted pixels, not merely the computed value of the CSS variable.
for (const engine of ['chromium', 'webkit']) {
    const skip = !process.env.CI && !installed(engine) && 'this computer does not have its engine';
    test(`the home ridge joins the opening on a narrow ${engine} screen`, { skip }, async (t) => {
        const browser = await launch(engine);
        t.after(() => browser.close());
        const { page, close } = await openTab(browser, site, {
            viewport: { width: 390, height: 844 },
            isMobile: true,
            hasTouch: true,
            deviceScaleFactor: 1,
            colorScheme: 'dark',
            reducedMotion: 'reduce',
        });
        t.after(close);
        await page.goto(site.url + '/?sky=night');
        const opening = page.locator('.opening');
        await opening.waitFor();
        // The ridge must be the actual opening panel, independent of support
        // for image masks and of how a browser chooses to colour SVG paths.
        const shape = await opening.evaluate(el => ({
            svgDisplay: getComputedStyle(document.querySelector('.ridge')).display,
            clip: getComputedStyle(el).clipPath,
            ridgeHeight: parseFloat(getComputedStyle(el.querySelector('.band-top')).paddingTop),
        }));
        assert.equal(shape.svgDisplay, 'none');
        assert.match(shape.clip, /^polygon\(/);
        assert.ok(shape.ridgeHeight > 0);
        const { default: sharp } = await import('sharp');
        const pixels = async () => {
            const { y } = await opening.boundingBox();
            const height = Math.floor(shape.ridgeHeight);
            const clip = { x: 0, y: Math.floor(y), width: 390, height: height + 8 };
            const { data, info } = await sharp(await page.screenshot({ clip })).removeAlpha().raw().toBuffer({ resolveWithObject: true });
            const at = (x, row) => Array.from(data.subarray((row * info.width + x) * 3, (row * info.width + x) * 3 + 3));
            // All wave paths are filled at these points just above and below
            // the old seam, but not yet at the title text.
            return [6, 8, 120, 200, 300, 375].map((x) => [at(x, height - 1), at(x, height + 4)]);
        };
        const before = await pixels();
        await page.addStyleTag({ content: '.ridge svg, .ridge svg path { fill: rgb(213, 241, 237) !important; }' });
        const after = await pixels();
        assert.deepEqual(after, before, 'changing SVG ink must not change the decorative ridge');
        assert.ok(after.every(([ridge, opening]) => ridge.every((v, i) => v === opening[i])), 'ridge matches its panel on both sides');
    });
}

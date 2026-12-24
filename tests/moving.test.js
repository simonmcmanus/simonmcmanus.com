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
